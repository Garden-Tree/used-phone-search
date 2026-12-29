/**
 * 掛け合いショート（12/28〜・100本の標準）。実写を全画面に敷き、話している人だけを出す。
 *   npx tsx --tsconfig .claude/tsconfig.longform.json shorts/talk-short.tsx <フォルダ> [stills]
 * <フォルダ>/data.json → short.mp4（stills は台詞ごとの見本 contact.png）。読みの確認: python longform/transcribe-check.py <フォルダ>
 * AI っぽくしない決まり（12/28 ユーザー「AI臭がすごい」・ideas/2026-12-28-shorts.md の18）:
 *   グラデーションの背景・角丸のカード・札（◯台目）・左の色線・切り抜き写真の中央置きは使わない。写真は実写をそのまま全画面で。
 *   同じ配置を2回続けない。台詞の長さと速さをそろえない（1行ごとに speed・into・gap を少し変える。声のスタイルは基本ノーマルで、変えるのはオチの1か所だけ）。効果音は毎回つけない
 * 12/29 追加演出（どれも省略可・1本あたり2〜3か所の勝負カットだけ使う）:
 *   Data: progress（黒帯下辺6pxの極細進捗バー）・loop（末尾0.08s・短フェードで無限ループ）
 *   Line: shot 7要素 [photo, cx0, cy0, z0, z1, cx1, cy1]（パン）・shotEase（"linear"|"snap"|"whip"）
 *         split（上下2画面の下半分 Shot）・flip（"dark"|"mono"|"peek" 背景演出）
 *         bigFx（"slam"|"pop"|"shake"）・bigColor（強調色・省略時 #FFE600）
 *         strike（赤取り消し線を引く big 行番号）・strikeAt（引き始める秒・省略時 0.25）
 *         count（[開始, 終了, 接尾辞, 接頭辞?] big 内の "{count}" を置換・無ければ末尾行）
 *         rem（黒帯右端の残り数。例 "1/3"・"あと2台"・"ラスト"）
 * 文字は安全な帯（上 280・下 480・右 190）の中だけ
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { engineAvailable, synthesize, visemesOf } from "./voice";
import { forVoice, type Who } from "../longform/script";

type Shot =
  | [string, number, number, number, number]
  | [string, number, number, number, number, number, number]; // [photo, cx0, cy0, z0, z1, cx1?, cy1?]

type Line = {
  who: Who; text: string; /** 字幕（改行は \n・声に合わせて切り替える所は |。1行7字くらいまで＝100px 前後の大きさ） */ sub: string;
  /** VOICEVOX のスタイル（ずんだもんだけ。ツンツン・なみだめ・ヘロヘロ・ヒソヒソ） */ style?: string;
  expr?: string; speed?: number; /** 抑揚 */ into?: number; /** 次までの間（秒） */ gap?: number;
  /** [写真, 中心x0, 中心y0, 始めの倍率, 終わりの倍率, 中心x1?, 中心y1?]（中心は 0〜1） */ shot: Shot;
  /** カメラの動き（linear＝等速 / snap＝0.28sで一気に寄る・引く / whip＝0.16sで素早く振る） */
  shotEase?: "linear" | "snap" | "whip";
  /** 上下2画面（中盤02）: 下半分のショット。指定すると y=860 で2分割 */
  split?: Shot;
  /** 背景の色・ぼかし演出（dark＝暗転 / mono＝白黒反転 / peek＝ぼかしチラ見せ） */
  flip?: "dark" | "mono" | "peek";
  big?: string[];
  /** big の動き（slam＝1.38x→1.0xドンと縮む / pop＝弾む / shake＝横揺れ） */
  bigFx?: "slam" | "pop" | "shake";
  /** big の強調行の色（省略時 #FFE600。NG/衝撃は #FF3B30 等） */
  bigColor?: string;
  /** big の指定行（0始まり）に赤の取り消し線を引く（テロップ09） */
  strike?: number;
  /** 取り消し線を引き始める秒（台詞頭から・省略時 0.25） */
  strikeAt?: number;
  /** 数字カウントアップ（テロップ03）: [開始, 終了, 接尾辞, 接頭辞?]。big 内の "{count}" を置換（無ければ末尾行） */
  count?: [number, number, string, string?];
  /** 黒帯右端に出す残り数（中盤03。例 "1/3"・"あと2台"・"ラスト"） */
  rem?: string;
  note?: string; /** 顔の大きさ（1.5 で寄り） */ face?: number;
  /** 写真の上の手書きの丸 [中心x, 中心y, 半径x, 半径y]（写真に対する 0〜1） */ circle?: [number, number, number, number];
  /** BGM を止める */ mute?: boolean; se?: string;
};
type Data = {
  title: string;
  /** 上に出し続ける題（小さめの1行） */ head?: string;
  /** 黒帯下辺に極細6pxの進捗バーを出す（中盤10・省略時 false） */ progress?: boolean;
  /** 無限ループ用（台本12・末尾余白を0.08sに詰め、BGMフェードも短くする。省略時 false） */ loop?: boolean;
  photos: Record<string, string>;
  lines: Line[];
};

const W = 1080, H = 1920, FPS = 30, TAIL = 0.9, L = 60, CW = W - 60 - 190;
const SPLIT_Y = 860, BIG_W = W, BIG_H = 440;
const COUNT_SEC = 0.45, COUNT_STEPS = 12;
const STRIKE_SEC = 0.18, STRIKE_STEPS = 6;
const easeOut = (x: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);

const [dir, mode] = process.argv.slice(2);
if (!dir) throw new Error("使い方: talk-short.tsx <フォルダ> [stills]");
const d: Data = JSON.parse(readFileSync(join(dir, "data.json"), "utf8"));
const em = (s: string) => [...s].reduce((a, c) => a + (c === " " ? 0.35 : /[\x20-\x7e]/.test(c) ? 0.66 : 1), 0);
const fit = (s: string, w: number, max: number) => Math.min(max, Math.floor(w / Math.max(0.1, em(s))));

async function font(family: string, weight: number, text: string) {
  const q = encodeURIComponent([...new Set([...text])].join(""));
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}&text=${q}`)).text();
  const m = css.match(/src: url\((.+?)\)/);
  if (!m) throw new Error(`フォントを取れません: ${family}`);
  return { name: family, data: await (await fetch(m[1])).arrayBuffer(), weight: 400 as const, style: "normal" as const };
}
const Out = ({ t, size, color = "#fff", edge = "#111", fam = "M PLUS Rounded 1c", w = Math.max(6, Math.round(size / 9)) }: { t: string; size: number; color?: string; edge?: string; fam?: string; w?: number }) => {
  const b = { display: "flex", fontFamily: fam, fontSize: size, lineHeight: 1.18, whiteSpace: "nowrap" } as const;
  return (
    <div style={{ display: "flex", position: "relative" }}>
      {Array.from({ length: 20 }, (_, i) => <div key={i} style={{ ...b, position: "absolute", left: Math.round(Math.cos((i / 10) * Math.PI) * w), top: Math.round(Math.sin((i / 10) * Math.PI) * w), color: edge }}>{t}</div>)}
      <div style={{ ...b, position: "relative", color }}>{t}</div>
    </div>
  );
};

/** big テキスト配列を作る（count があれば指定ステップの値へ置換） */
function bigLinesAt(l: Line, countStep: number): string[] {
  const raw = l.big ?? [];
  if (!l.count) return raw;
  const [from, to, suffix, prefix = ""] = l.count;
  const val = Math.round(from + (to - from) * easeOut(countStep / COUNT_STEPS));
  const formatted = `${prefix}${val.toLocaleString("ja-JP")}${suffix}`;
  if (raw.some((s) => s.includes("{count}"))) return raw.map((s) => s.replace("{count}", formatted));
  return [...raw, formatted];
}

async function main() {
  const online = await engineAvailable();
  let t = 0;
  const lines = [] as (Line & { at: number; dur: number; end: number; file: string; vis: [number, string][] })[];
  for (const l of d.lines) {
    const speaker = l.who === "つむぎ" ? "春日部つむぎ/ノーマル" : `ずんだもん/${l.style ?? "ノーマル"}`;
    const c = await synthesize(forVoice(l.text), { speaker, speedScale: l.speed ?? 1.35, intonationScale: l.into ?? 1.1, pauseLengthScale: 0.35 }, online);
    if (!c) throw new Error(`声を作れません（VOICEVOX を起動）: ${l.text}`);
    const end = t + c.dur + (l.gap ?? 0.08);
    lines.push({ ...l, at: t, dur: c.dur, end, file: c.file, vis: (await visemesOf(c.file)) ?? [] });
    console.log(`${t.toFixed(2)}s ${l.who} ${c.dur.toFixed(2)}秒 ${l.text}  ${c.kana ?? ""}`);
    t = end;
  }
  const tail = d.loop ? 0.08 : TAIL;
  const total = t + tail;
  console.log(`合計 ${total.toFixed(1)} 秒`);
  if (total > 59) throw new Error("60秒未満に");
  mkdirSync(join(dir, "voice-draft"), { recursive: true });
  writeFileSync(join(dir, "voice-draft/list.txt"), lines.map((l) => `file '${l.file.replace(/\\/g, "/")}'`).join("\n"));

  const all = d.lines.map((l) =>
    l.sub +
    (l.big ?? []).join("") +
    (l.note ?? "") +
    (l.rem ?? "") +
    (l.count ? `0123456789,.-−${l.count[2]}${l.count[3] ?? ""}` : "")
  ).join("") + (d.head ?? "") + "0";
  const fonts = [await font("M PLUS Rounded 1c", 900, all), await font("Dela Gothic One", 400, all)];

  // 題を改行（\n）で分けると、2行の大きい帯になる
  const head2 = d.head?.includes("\n") ? d.head.split("\n") : null;
  const headH = head2 ? 252 : 104;

  // 字幕・黒帯（残り数 rem 含む）・note の静止レイヤー（ページごと）
  const texts = await Promise.all(lines.map((l) => Promise.all(l.sub.split("|").map(async (page) => {
    const sub = page ? page.split("\n") : [];
    const n: ReactElement = (
      <div style={{ display: "flex", position: "relative", width: W, height: H }}>
        {head2 ? (
          <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 0, width: W, top: 272, height: headH, background: "#000", alignItems: "center", justifyContent: "center" }}>
            {head2.map((x, k) => <div key={k} style={{ display: "flex", fontFamily: "M PLUS Rounded 1c", fontSize: fit(x, k && l.rem ? 620 : 1000, 100), lineHeight: 1.12, color: k ? "#FFE600" : "#fff", whiteSpace: "nowrap" }}>{x}</div>)}
            {l.rem ? <div style={{ display: "flex", position: "absolute", right: 40, bottom: 26, fontFamily: "Dela Gothic One", fontSize: fit(l.rem, 200, 60), color: "#fff", whiteSpace: "nowrap" }}>{l.rem}</div> : null}
          </div>
        ) : d.head || l.rem ? (
          <div style={{ display: "flex", position: "absolute", left: 0, width: W, top: 272, height: 104, background: "#000", alignItems: "center", justifyContent: l.rem ? "space-between" : "center", paddingLeft: l.rem ? 40 : 0, paddingRight: l.rem ? 40 : 0 }}>
            <div style={{ display: "flex", fontFamily: "M PLUS Rounded 1c", fontSize: d.head ? fit(d.head, l.rem ? 720 : 940, 66) : 66, color: "#fff", whiteSpace: "nowrap" }}>{d.head ?? ""}</div>
            {l.rem ? <div style={{ display: "flex", fontFamily: "Dela Gothic One", fontSize: fit(l.rem, 240, 56), color: "#FFE600", whiteSpace: "nowrap" }}>{l.rem}</div> : null}
          </div>
        ) : null}
        {l.note ? <div style={{ display: "flex", position: "absolute", left: L, top: 590, flexDirection: "column" }}>{l.note.split("\n").map((x, k) => <Out key={k} t={x} size={fit(x, CW - 20, 46)} w={5} />)}</div> : null}
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: L, top: sub.length > 1 ? 1070 : 1180, width: CW, alignItems: l.who === "つむぎ" ? "flex-end" : "flex-start" }}>
          {sub.map((s, k) => <Out key={k} t={s} size={Math.min(...sub.map((x) => fit(x, CW - 20, 102)))} color={l.who === "つむぎ" ? "#FFF3B0" : "#E4FFC7"} />)}
        </div>
      </div>
    );
    return Buffer.from(await new ImageResponse(n, { width: W, height: H, fonts }).arrayBuffer());
  }))));

  // 大きい文字レイヤー（count / strike / bigFx 用に分離して事前レンダリング）
  const bigLayers = await Promise.all(lines.map(async (l, i) => {
    const hasBig = (l.big?.length ?? 0) > 0 || !!l.count;
    if (!hasBig) return null;
    const only = !l.sub;
    const top = only ? 720 : d.head ? 286 + headH : 285;
    const accent = l.bigColor ?? "#FFE600";
    const rot = i % 2 ? 2 : -3;
    const renderBig = async (countStep: number, strikeStep: number) => {
      const items = bigLinesAt(l, countStep);
      const sp = strikeStep / STRIKE_STEPS;
      const n: ReactElement = (
        <div style={{ display: "flex", width: BIG_W, height: BIG_H, alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `rotate(${rot}deg)` }}>
            {items.map((s, k) => {
              const col = only ? (l.bigColor ?? "#fff") : k === items.length - 1 && items.length > 1 ? accent : "#fff";
              const sz = fit(s, 900, only ? 170 : 124);
              const doStrike = l.strike === k && sp > 0;
              return (
                <div key={k} style={{ display: "flex", position: "relative", alignItems: "center" }}>
                  <Out t={s} size={sz} fam="Dela Gothic One" color={col} edge="#111" />
                  {doStrike ? (
                    <div style={{ display: "flex", position: "absolute", left: -12, right: -12, top: Math.round(sz * 0.56), height: 14, alignItems: "center" }}>
                      <div style={{ display: "flex", width: `${Math.round(easeOut(sp) * 100)}%`, height: 14, background: "#FF2424", borderRadius: 6, boxShadow: "0 3px 6px rgba(0,0,0,0.65)" }} />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      );
      return Buffer.from(await new ImageResponse(n, { width: BIG_W, height: BIG_H, fonts }).arrayBuffer());
    };
    const countPngs = l.count ? await Promise.all(Array.from({ length: COUNT_STEPS + 1 }, (_, cs) => renderBig(cs, 0))) : null;
    const strikePngs = l.strike !== undefined ? await Promise.all(Array.from({ length: STRIKE_STEPS + 1 }, (_, ss) => renderBig(l.count ? COUNT_STEPS : 0, ss))) : null;
    const staticPng = !countPngs && !strikePngs ? await renderBig(0, 0) : null;
    return { top, countPngs, strikePngs, staticPng };
  }));

  // 字幕を切り替える秒: 読みの長さの目安で割り、0.35 秒以内に声の切れ目があればそこへ寄せる
  const yomi = (x: string) => [...x.replace(/iPhone/g, "ああああ").replace(/iOS/g, "ああああああ")].reduce((a, c) => a + (/[0-9]/.test(c) ? 2 : /[一-龠]/.test(c) ? 1.9 : /[ぁ-んァ-ヶA-Za-z]/.test(c) ? 1 : 0), 0);
  const cuts = lines.map((l) => {
    const ps = l.sub.split("|").map(yomi), sum = ps.reduce((a, b) => a + b, 0) || 1;
    const pauses = l.vis.filter(([s, v], k) => v === "_" && k > 0 && (l.vis[k + 1]?.[0] ?? l.dur) - s > 0.1).map(([s]) => s);
    let acc = 0;
    return ps.map((p) => { const at = (acc / sum) * l.dur; acc += p; if (!at) return 0; const near = pauses.find((x) => Math.abs(x - at) < 0.35); return near !== undefined ? near + 0.05 : at; });
  });

  // 写真（カメラで撮った向きに直し、丸と色・ぼかし演出は事前適用）
  const bases = new Map<string, { data: Buffer; w: number; h: number }>();
  const basePhoto = async (photoKey: string, circle?: [number, number, number, number], flip?: Line["flip"]) => {
    const key = `${photoKey}|${circle ? circle.join(",") : ""}|${flip ?? ""}`;
    if (!bases.has(key)) {
      let b = await sharp(d.photos[photoKey]).rotate().resize({ width: 2160 }).removeAlpha().toBuffer();
      const m = await sharp(b).metadata();
      if (circle) {
        const [cx, cy, rx, ry] = [circle[0] * m.width!, circle[1] * m.height!, circle[2] * m.width! * 0.72, circle[3] * m.height!];
        const pt = (a: number, k: number) => `${(cx + Math.cos(a) * rx * k).toFixed(0)} ${(cy + Math.sin(a) * ry * k).toFixed(0)}`;
        const ps = Array.from({ length: 60 }, (_, i) => pt(-2.4 + (i / 59) * 6.9, 0.96 + (i / 59) * 0.12 + Math.sin(i * 0.35) * 0.025));
        b = await sharp(b).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${m.width}" height="${m.height}"><path d="M${ps.join("L")}" fill="none" stroke="#E60012" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/></svg>`) }]).toBuffer();
      }
      let img = sharp(b).toColourspace("srgb");
      if (flip === "dark") img = img.linear(0.42, 0);
      else if (flip === "mono") img = img.modulate({ saturation: 0 }).linear(0.75, 0);
      else if (flip === "peek") img = img.blur(18);
      const r = await img.removeAlpha().raw().toBuffer({ resolveWithObject: true });
      bases.set(key, { data: r.data, w: r.info.width, h: r.info.height });
    }
    return bases.get(key)!;
  };
  for (const l of lines) {
    await basePhoto(l.shot[0], l.circle, l.flip);
    if (l.split) await basePhoto(l.split[0], undefined, l.flip);
  }

  const cropShot = async (b: { data: Buffer; w: number; h: number }, shot: Shot, ease: Line["shotEase"], u: number, lineDur: number, tm: number, outW: number, outH: number) => {
    const [, cx0, cy0, z0, z1, cx1 = cx0, cy1 = cy0] = shot;
    const e = ease === "snap" ? easeOut(u / 0.28) : ease === "whip" ? easeOut(u / 0.16) : Math.min(1, u / Math.max(0.01, lineDur));
    const z = z0 + (z1 - z0) * e;
    const cx = cx0 + (cx1 - cx0) * e;
    const cy = cy0 + (cy1 - cy0) * e;
    const cover = Math.min(b.w / outW, b.h / outH);
    const cw = Math.min(b.w, Math.round((outW * cover) / z));
    const ch = Math.min(b.h, Math.round((outH * cover) / z));
    const sx = (Math.sin(tm * 1.7) * 0.004 + Math.sin(tm * 2.9 + 1) * 0.0025) * cw;
    const sy = (Math.sin(tm * 1.3 + 2) * 0.003 + Math.sin(tm * 3.3) * 0.0015) * ch;
    const left = Math.max(0, Math.min(b.w - cw, Math.round(cx * b.w - cw / 2 + sx)));
    const top = Math.max(0, Math.min(b.h - ch, Math.round(cy * b.h - ch / 2 + sy)));
    return sharp(b.data, { raw: { width: b.w, height: b.h, channels: 3 } }).extract({ left, top, width: cw, height: ch }).resize(outW, outH, { fit: "fill" }).raw().toBuffer();
  };

  const CH: Record<Who, string> = { ずんだもん: "zundamon", つむぎ: "tsumugi" };
  const chCache = new Map<string, { b: Buffer; w: number }>();
  const chara = async (l: Line, v: string, top: number, h: number) => {
    const open = v !== "_";
    let n = l.expr ? `${CH[l.who]}-${l.expr}${open ? "-talk" : ""}` : open ? `${CH[l.who]}-m-${v}` : CH[l.who];
    if (!existsSync(`longform/assets/chara/${n}.png`)) n = CH[l.who];
    const key = `${n}${h}`;
    if (!chCache.has(key)) {
      const r = await sharp(`longform/assets/chara/${n}.png`).resize({ height: h }).toBuffer({ resolveWithObject: true });
      chCache.set(key, { b: await sharp(r.data).extract({ left: 0, top: 0, width: r.info.width, height: Math.min(h, H - top + 30) }).png().toBuffer(), w: r.info.width });
    }
    return chCache.get(key)!;
  };

  const frame = async (tm: number) => {
    let i = lines.length - 1;
    while (i > 0 && lines[i].at > tm) i--;
    const l = lines[i], u = tm - l.at, lineDur = l.end - l.at;
    // 背景: 1画面 or 上下2画面（split）
    let bg: Buffer;
    if (l.split) {
      const topB = await basePhoto(l.shot[0], l.circle, l.flip);
      const botB = await basePhoto(l.split[0], undefined, l.flip);
      const [topBuf, botBuf] = await Promise.all([
        cropShot(topB, l.shot, l.shotEase, u, lineDur, tm, W, SPLIT_Y),
        cropShot(botB, l.split, l.shotEase, u, lineDur, tm, W, H - SPLIT_Y),
      ]);
      bg = Buffer.concat([topBuf, botBuf]);
      bg.fill(0x11, (SPLIT_Y - 4) * W * 3, (SPLIT_Y + 4) * W * 3);
    } else {
      const b = await basePhoto(l.shot[0], l.circle, l.flip);
      bg = await cropShot(b, l.shot, l.shotEase, u, lineDur, tm, W, H);
    }

    // 話している人だけ
    let v = "_";
    if (u < l.dur) for (const [s, x] of l.vis) { if (s > u) break; v = "aiueo".includes(x) ? x : "_"; }
    const f = l.face ?? (l.who === "つむぎ" ? 1.5 : 1), h = Math.round(780 * f), ct = 1320 + (l.sub ? 0 : 80);
    const c = await chara(l, v, ct, h);
    const enter = i > 0 && lines[i - 1].who !== l.who ? Math.max(0, 1 - u / 0.12) ** 2 : 0;
    const hop = u < l.dur ? -Math.abs(Math.sin(u * (l.speed ?? 1.35) * 5)) * 10 : 0;
    const x = l.who === "ずんだもん" ? (l.face ? 120 : 20) : 950 - c.w;

    const overlays: sharp.OverlayOptions[] = [
      { input: c.b, left: x, top: Math.round(ct + enter * 260 + hop) },
      { input: texts[i][Math.max(0, cuts[i].filter((xv) => xv <= u).length - 1)], left: 0, top: 0 },
    ];

    // 大きい文字（count / strike / bigFx）
    const bl = bigLayers[i];
    if (bl) {
      const strikeAt = l.strikeAt ?? 0.25;
      let bigBuf: Buffer;
      if (bl.strikePngs && (!bl.countPngs || u >= strikeAt)) {
        const ss = Math.max(0, Math.min(STRIKE_STEPS, Math.floor(((u - strikeAt) / STRIKE_SEC) * STRIKE_STEPS)));
        bigBuf = bl.strikePngs[ss];
      } else if (bl.countPngs) {
        const cs = Math.max(0, Math.min(COUNT_STEPS, Math.floor((u / COUNT_SEC) * COUNT_STEPS)));
        bigBuf = bl.countPngs[cs];
      } else {
        bigBuf = bl.staticPng!;
      }
      if (l.bigFx === "slam" && u < 0.16) {
        const sc = 1 + 0.38 * (1 - easeOut(u / 0.16));
        const sw = Math.round(BIG_W * sc), sh = Math.round(BIG_H * sc);
        const scaled = await sharp(bigBuf).resize(sw, sh).extract({ left: Math.round((sw - BIG_W) / 2), top: Math.round((sh - BIG_H) / 2), width: BIG_W, height: BIG_H }).png().toBuffer();
        overlays.push({ input: scaled, left: 0, top: bl.top });
      } else if (l.bigFx === "pop" && u < 0.18) {
        const sc = u < 0.10 ? 0.78 + 0.30 * easeOut(u / 0.10) : 1.08 - 0.08 * easeOut((u - 0.10) / 0.08);
        const sw = Math.round(BIG_W * sc), sh = Math.round(BIG_H * sc);
        if (sc >= 1) {
          const scaled = await sharp(bigBuf).resize(sw, sh).extract({ left: Math.round((sw - BIG_W) / 2), top: Math.round((sh - BIG_H) / 2), width: BIG_W, height: BIG_H }).png().toBuffer();
          overlays.push({ input: scaled, left: 0, top: bl.top });
        } else {
          const scaled = await sharp(bigBuf).resize(sw, sh).png().toBuffer();
          overlays.push({ input: scaled, left: Math.round((BIG_W - sw) / 2), top: bl.top + Math.round((BIG_H - sh) / 2) });
        }
      } else if (l.bigFx === "shake" && u < 0.30) {
        const dx = Math.max(-60, Math.min(60, Math.round(Math.sin(u * 65) * 22 * (1 - u / 0.30))));
        if (dx !== 0) {
          const cropped = await sharp(bigBuf).extract({ left: Math.max(0, -dx), top: 0, width: BIG_W - Math.abs(dx), height: BIG_H }).png().toBuffer();
          overlays.push({ input: cropped, left: Math.max(0, dx), top: bl.top });
        } else {
          overlays.push({ input: bigBuf, left: 0, top: bl.top });
        }
      } else {
        overlays.push({ input: bigBuf, left: 0, top: bl.top });
      }
    }

    // 黒帯下辺の極細進捗バー（progress: true）
    if (d.progress) {
      const pw = Math.max(1, Math.min(W, Math.round((tm / Math.max(0.01, total)) * W)));
      overlays.push({ input: { create: { width: pw, height: 6, channels: 4, background: { r: 255, g: 230, b: 0, alpha: 1 } } }, left: 0, top: d.head ? 266 + headH : 272 });
    }

    return sharp(bg, { raw: { width: W, height: H, channels: 3 } }).composite(overlays).removeAlpha();
  };

  if (mode === "stills") {
    const times = lines.flatMap((l, i) => cuts[i].map((c) => Math.min(total - 0.05, l.at + c + (l.strike !== undefined ? (l.strikeAt ?? 0.25) + STRIKE_SEC + 0.05 : l.count ? COUNT_SEC + 0.05 : 0.15))));
    const cells = await Promise.all(times.map(async (tt) => sharp(await (await frame(tt)).png().toBuffer()).resize(300, 533).png().toBuffer()));
    await sharp({ create: { width: Math.min(7, cells.length) * 300, height: Math.ceil(cells.length / 7) * 533, channels: 3, background: "#888" } }).composite(cells.map((c, i) => ({ input: c, left: (i % 7) * 300, top: Math.floor(i / 7) * 533 }))).png().toFile(join(dir, "contact.png"));
    return;
  }

  // 音: 声・指定した所だけの効果音・BGM（mute の台詞の間は止める）
  const A = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo";
  const ses = lines.filter((l) => l.se);
  const inputs = [...lines.flatMap((l) => ["-i", l.file]), ...ses.flatMap((l) => ["-i", `shorts/assets/se/${l.se}.mp3`]), "-stream_loop", "-1", "-i", "shorts/assets/bgm.mp3"];
  const f = lines.map((l, i) => `[${i}:a]${A},acompressor=threshold=0.1:ratio=3:attack=5:release=120:makeup=2,adelay=${Math.round(l.at * 1000)}:all=1[v${i}]`);
  ses.forEach((l, i) => f.push(`[${lines.length + i}:a]${A},volume=0.4,adelay=${Math.round(l.at * 1000)}:all=1[s${i}]`));
  const off = lines.filter((l) => l.mute).map((l) => `between(t,${(l.at - 0.1).toFixed(2)},${l.end.toFixed(2)})`).join("+") || "0";
  const fadeOut = d.loop ? 0.25 : 2.5;
  const fadeStart = Math.max(0, total - fadeOut);
  f.push(`[${lines.length + ses.length}:a]${A},atrim=0:${total},volume='if(${off},0,0.06)':eval=frame,afade=t=out:st=${fadeStart.toFixed(2)}:d=${fadeOut}[b]`);
  f.push(`${lines.map((_, i) => `[v${i}]`).join("")}${ses.map((_, i) => `[s${i}]`).join("")}[b]amix=inputs=${lines.length + ses.length + 1}:duration=longest:normalize=0,atrim=0:${total},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]`);
  const wav = join(dir, "mix.wav");
  if (spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", f.join(";"), "-map", "[a]", wav], { stdio: "inherit" }).status) throw new Error("音の合成に失敗");
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-r", String(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-b:v", "1850k", "-maxrate", "3500k", "-bufsize", "5000k", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", join(dir, "short.mp4")], { stdio: ["pipe", "inherit", "inherit"] });
  const N = Math.round(total * FPS), B = 12;
  for (let k = 0; k < N; k += B) {
    const bs = await Promise.all(Array.from({ length: Math.min(B, N - k) }, async (_, j) => (await frame((k + j) / FPS)).raw().toBuffer()));
    for (const b of bs) if (!ff.stdin.write(b)) await new Promise((ok) => ff.stdin.once("drain", ok));
  }
  ff.stdin.end();
  if (await new Promise((ok) => ff.on("close", ok))) throw new Error("書き出しに失敗");
  console.log(join(dir, "short.mp4"));
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
