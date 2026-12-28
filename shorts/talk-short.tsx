/**
 * 掛け合いショート（12/28〜・100本の標準）。実写を全画面に敷き、話している人だけを出す。
 *   npx tsx --tsconfig .claude/tsconfig.longform.json shorts/talk-short.tsx <フォルダ> [stills]
 * <フォルダ>/data.json → short.mp4（stills は台詞ごとの見本 contact.png）。読みの確認: python longform/transcribe-check.py <フォルダ>
 * AI っぽくしない決まり（12/28 ユーザー「AI臭がすごい」・ideas/2026-12-28-shorts.md の18）:
 *   グラデーションの背景・角丸のカード・札（◯台目）・左の色線・切り抜き写真の中央置きは使わない。写真は実写をそのまま全画面で。
 *   同じ配置を2回続けない。台詞の長さと速さをそろえない（1行ごとに speed・into・gap を少し変える。声のスタイルは基本ノーマルで、変えるのはオチの1か所だけ）。効果音は毎回つけない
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

type Line = {
  who: Who; text: string; /** 字幕（改行は \n・声に合わせて切り替える所は |。1行7字くらいまで＝100px 前後の大きさ） */ sub: string;
  /** VOICEVOX のスタイル（ずんだもんだけ。ツンツン・なみだめ・ヘロヘロ・ヒソヒソ） */ style?: string;
  expr?: string; speed?: number; /** 抑揚 */ into?: number; /** 次までの間（秒） */ gap?: number;
  /** [写真, 中心x, 中心y, 始めの倍率, 終わりの倍率]（中心は 0〜1） */ shot: [string, number, number, number, number];
  big?: string[]; note?: string; /** 顔の大きさ（1.5 で寄り） */ face?: number;
  /** 写真の上の手書きの丸 [中心x, 中心y, 半径x, 半径y]（写真に対する 0〜1） */ circle?: [number, number, number, number];
  /** BGM を止める */ mute?: boolean; se?: string;
};
type Data = { title: string; /** 上に出し続ける題（小さめの1行） */ head?: string; photos: Record<string, string>; lines: Line[] };

const W = 1080, H = 1920, FPS = 30, TAIL = 0.9, L = 60, CW = W - 60 - 190;
const [dir, mode] = process.argv.slice(2);
if (!dir) throw new Error("使い方: talk-short.tsx <フォルダ> [stills]");
const d: Data = JSON.parse(readFileSync(join(dir, "data.json"), "utf8"));
const em = (s: string) => [...s].reduce((a, c) => a + (c === " " ? 0.35 : /[\x20-\x7e]/.test(c) ? 0.66 : 1), 0);
const fit = (s: string, w: number, max: number) => Math.min(max, Math.floor(w / em(s)));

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
  const total = t + TAIL;
  console.log(`合計 ${total.toFixed(1)} 秒`);
  if (total > 59) throw new Error("60秒未満に");
  mkdirSync(join(dir, "voice-draft"), { recursive: true });
  writeFileSync(join(dir, "voice-draft/list.txt"), lines.map((l) => `file '${l.file.replace(/\\/g, "/")}'`).join("\n"));

  const all = d.lines.map((l) => l.sub + (l.big ?? []).join("") + (l.note ?? "")).join("") + (d.head ?? "") + "0";
  const fonts = [await font("M PLUS Rounded 1c", 900, all), await font("Dela Gothic One", 400, all)];
  // 字幕と大きい文字（台詞ごとに1枚）
  const texts = await Promise.all(lines.map((l, i) => Promise.all(l.sub.split("|").map(async (page) => {
    const sub = page ? page.split("\n") : [];
    const big = l.big ?? [];
    const only = !l.sub; // 大きい文字だけの台詞は画面の真ん中に
    const n: ReactElement = (
      <div style={{ display: "flex", position: "relative", width: W, height: H }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "absolute", left: 0, width: W, top: only ? 760 : d.head ? 410 : 300, transform: `rotate(${i % 2 ? 2 : -3}deg)` }}>
          {big.map((s, k) => <Out key={k} t={s} size={fit(s, 900, only ? 170 : 124)} fam="Dela Gothic One" color={only ? "#fff" : k === big.length - 1 && big.length > 1 ? "#FFE600" : "#fff"} edge="#111" />)}
        </div>
        {d.head ? <div style={{ display: "flex", position: "absolute", left: 0, width: W, top: 272, height: 104, background: "#000", alignItems: "center", justifyContent: "center", fontFamily: "M PLUS Rounded 1c", fontSize: fit(d.head, 940, 66), color: "#fff", whiteSpace: "nowrap" }}>{d.head}</div> : null}
        {l.note ? <div style={{ display: "flex", position: "absolute", left: L, top: 590, flexDirection: "column" }}>{l.note.split("\n").map((x, k) => <Out key={k} t={x} size={fit(x, CW - 20, 46)} w={5} />)}</div> : null}
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: L, top: sub.length > 1 ? 1070 : 1180, width: CW, alignItems: l.who === "つむぎ" ? "flex-end" : "flex-start" }}>
          {sub.map((s, k) => <Out key={k} t={s} size={Math.min(...sub.map((x) => fit(x, CW - 20, 102)))} color={l.who === "つむぎ" ? "#FFF3B0" : "#E4FFC7"} />)}
        </div>
      </div>
    );
    return Buffer.from(await new ImageResponse(n, { width: W, height: H, fonts }).arrayBuffer());
  }))));
  // 字幕を切り替える秒: 読みの長さの目安で割り、0.35 秒以内に声の切れ目があればそこへ寄せる
  const yomi = (x: string) => [...x.replace(/iPhone/g, "ああああ").replace(/iOS/g, "ああああああ")].reduce((a, c) => a + (/[0-9]/.test(c) ? 2 : /[一-龠]/.test(c) ? 1.9 : /[ぁ-んァ-ヶA-Za-z]/.test(c) ? 1 : 0), 0);
  const cuts = lines.map((l) => {
    const ps = l.sub.split("|").map(yomi), sum = ps.reduce((a, b) => a + b, 0) || 1;
    const pauses = l.vis.filter(([s, v], k) => v === "_" && k > 0 && (l.vis[k + 1]?.[0] ?? l.dur) - s > 0.1).map(([s], _k) => s);
    let acc = 0;
    return ps.map((p) => { const at = (acc / sum) * l.dur; acc += p; if (!at) return 0; const near = pauses.find((x) => Math.abs(x - at) < 0.35); return near !== undefined ? near + 0.05 : at; });
  });

  // 写真（カメラで撮った向きに直し、丸は写真に直接描く）
  const bases = new Map<string, { data: Buffer; w: number; h: number }>();
  const base = async (l: Line) => {
    const key = l.shot[0] + (l.circle ? "o" : "");
    if (!bases.has(key)) {
      let b = await sharp(d.photos[l.shot[0]]).rotate().resize({ width: 2160 }).removeAlpha().toBuffer();
      const m = await sharp(b).metadata();
      if (l.circle) {
        const [cx, cy, rx, ry] = [l.circle[0] * m.width!, l.circle[1] * m.height!, l.circle[2] * m.width! * 0.72, l.circle[3] * m.height!];
        const pt = (a: number, k: number) => `${(cx + Math.cos(a) * rx * k).toFixed(0)} ${(cy + Math.sin(a) * ry * k).toFixed(0)}`;
        const ps = Array.from({ length: 60 }, (_, i) => pt(-2.4 + (i / 59) * 6.9, 0.96 + (i / 59) * 0.12 + Math.sin(i * 0.35) * 0.025));
        b = await sharp(b).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${m.width}" height="${m.height}"><path d="M${ps.join("L")}" fill="none" stroke="#E60012" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/></svg>`) }]).toBuffer();
      }
      const r = await sharp(b).toColourspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true });
      bases.set(key, { data: r.data, w: r.info.width, h: r.info.height });
    }
    return bases.get(key)!;
  };
  for (const l of lines) await base(l);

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
    const l = lines[i], u = tm - l.at, p = Math.min(1, u / (l.end - l.at));
    // 実写: ゆっくり寄る＋手持ちの揺れ
    const b = await base(l), [, cx, cy, z0, z1] = l.shot;
    const cover = Math.min(b.w / W, b.h / H), z = z0 + (z1 - z0) * p;
    const cw = Math.min(b.w, Math.round((W * cover) / z)), ch = Math.min(b.h, Math.round((H * cover) / z));
    const sx = (Math.sin(tm * 1.7) * 0.004 + Math.sin(tm * 2.9 + 1) * 0.0025) * cw, sy = (Math.sin(tm * 1.3 + 2) * 0.003 + Math.sin(tm * 3.3) * 0.0015) * ch;
    const left = Math.max(0, Math.min(b.w - cw, Math.round(cx * b.w - cw / 2 + sx))), top = Math.max(0, Math.min(b.h - ch, Math.round(cy * b.h - ch / 2 + sy)));
    const bg = await sharp(b.data, { raw: { width: b.w, height: b.h, channels: 3 } }).extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill" }).raw().toBuffer();
    // 話している人だけ
    let v = "_";
    if (u < l.dur) for (const [s, x] of l.vis) { if (s > u) break; v = "aiueo".includes(x) ? x : "_"; }
    const f = l.face ?? (l.who === "つむぎ" ? 1.5 : 1), h = Math.round(780 * f), ct = 1320 + (l.sub ? 0 : 80);
    const c = await chara(l, v, ct, h);
    const enter = i > 0 && lines[i - 1].who !== l.who ? Math.max(0, 1 - u / 0.12) ** 2 : 0;
    const hop = u < l.dur ? -Math.abs(Math.sin(u * (l.speed ?? 1.35) * 5)) * 10 : 0;
    const x = l.who === "ずんだもん" ? (l.face ? 120 : 20) : 950 - c.w;
    return sharp(bg, { raw: { width: W, height: H, channels: 3 } }).composite([
      { input: c.b, left: x, top: Math.round(ct + enter * 260 + hop) }, { input: texts[i][cuts[i].filter((x) => x <= u).length - 1], left: 0, top: 0 },
    ]).removeAlpha();
  };

  if (mode === "stills") {
    const cells = await Promise.all(lines.flatMap((l, i) => cuts[i].map((c) => l.at + c + 0.15)).map(async (tt) => sharp(await (await frame(tt)).png().toBuffer()).resize(300, 533).png().toBuffer()));
    await sharp({ create: { width: 2100, height: Math.ceil(cells.length / 7) * 533, channels: 3, background: "#888" } }).composite(cells.map((c, i) => ({ input: c, left: (i % 7) * 300, top: Math.floor(i / 7) * 533 }))).png().toFile(join(dir, "contact.png"));
    return;
  }

  // 音: 声・指定した所だけの効果音・BGM（mute の台詞の間は止める）
  const A = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo";
  const ses = lines.filter((l) => l.se);
  const inputs = [...lines.flatMap((l) => ["-i", l.file]), ...ses.flatMap((l) => ["-i", `shorts/assets/se/${l.se}.mp3`]), "-stream_loop", "-1", "-i", "shorts/assets/bgm.mp3"];
  const f = lines.map((l, i) => `[${i}:a]${A},acompressor=threshold=0.1:ratio=3:attack=5:release=120:makeup=2,adelay=${Math.round(l.at * 1000)}:all=1[v${i}]`);
  ses.forEach((l, i) => f.push(`[${lines.length + i}:a]${A},volume=0.4,adelay=${Math.round(l.at * 1000)}:all=1[s${i}]`));
  const off = lines.filter((l) => l.mute).map((l) => `between(t,${(l.at - 0.1).toFixed(2)},${l.end.toFixed(2)})`).join("+") || "0";
  f.push(`[${lines.length + ses.length}:a]${A},atrim=0:${total},volume='if(${off},0,0.06)':eval=frame,afade=t=out:st=${(total - 2.5).toFixed(2)}:d=2.5[b]`);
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
