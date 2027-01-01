/**
 * 高速ランキングショート描画（Shorts規約準拠・全画面実写＋下配置ずんだもん＋カットごと演出）。
 *   $env:NODE_PATH="$PWD\node_modules"; npx tsx --tsconfig .claude/tsconfig.longform.json shorts/rapid-short.tsx <フォルダ> [stills]
 *
 * ルール準拠（ideas/2026-12-28-shorts.md §18 / ideas/2026-12-29-video-ideas.md / talk-short.tsx）:
 *   - 白パネル・角丸カードなし。実写スマホ写真を全画面に敷き、snap / whip / linear で毎カット動かす
 *   - 黒帯タイトル（y=272..524, 1行目白・2行目黄）＋右下 rem（1/15…ラスト）＋下辺6px進捗バー（rank 指定時は rem を出さず、機種名の前に順位）
 *   - 機種名・相場・残り年数＋巨大判定（bigFx: slam / pop / shake / slam-shake）を写真の上に直接配置
 *   - ずんだもんは右寄りの下（右のボタン 190px を空ける）に口パク＋ホップ＋終盤 face ズームアップ
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { engineAvailable, synthesize, visemesOf } from "./voice";
import { forVoice } from "../longform/script";

export type Shot =
  | [string, number, number, number, number]
  | [string, number, number, number, number, number, number];

export type RapidItem = {
  model: string;
  meta?: string;
  rank?: string;
  verdict: string;
  say?: string;
  value: string;
  shot: Shot;
  shotEase?: "linear" | "snap" | "whip";
  flip?: "dark";
  flash?: boolean;
  bigFx?: "slam" | "pop" | "shake" | "slam-shake";
  verdictColor?: string;
  rem?: string;
  expr?: "normal" | "shock" | "surprised";
  face?: number;
  speed?: number;
  into?: number;
  pitch?: number;
  gap?: number;
  tailCut?: number;
  se?: string;
};

export type RapidData = {
  title: string;
  head: [string, string];
  photos: Record<string, string>;
  progress?: boolean;
  loop?: boolean;
  bgm?: string;
  bgmVol?: number;
  items: RapidItem[];
};

const W = 1080;
const H = 1920;
const FPS = 30;
const HEAD_Y = 272;
const HEAD_H = 252; // 272..524（talk-short.tsx と完全同一）
const VERDICT_W = W;
const VERDICT_H = 340;
const VERDICT_TOP = 1085;
const FONT_FAM = "CorpLogoV3";

const easeOut = (x: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);

const [dir, mode] = process.argv.slice(2);
if (!dir) throw new Error("使い方: rapid-short.tsx <フォルダ> [stills]");
const d: RapidData = JSON.parse(readFileSync(join(dir, "data.json"), "utf8"));

const em = (s: string) =>
  [...s].reduce((a, c) => a + (c === " " ? 0.35 : /[\x20-\x7e]/.test(c) ? 0.62 : 1), 0);
const fit = (s: string, w: number, max: number) => Math.min(max, Math.floor(w / Math.max(0.1, em(s))));

function loadCorpFont() {
  const p = join(process.cwd(), "longform/assets/fonts/Corporate-Logo-Bold-ver3.otf");
  const buf = readFileSync(p);
  return {
    name: FONT_FAM,
    data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    weight: 400 as const,
    style: "normal" as const,
  };
}

function probeDuration(file: string): number {
  const res = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file],
    { encoding: "utf8" }
  );
  const v = Number((res.stdout || "").trim());
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function trimSilence(
  src: string,
  out: string,
  fallbackDur: number,
  tailCut = 0
): { file: string; dur: number; rawDur: number } {
  // 先頭 -52dB / 末尾 -42dB の無音だけを切り、語尾は自然に残す（tailCut > 0 指定時のみ早切り）
  const tmpTrim = out.replace(/\.wav$/i, ".base.wav");
  const res = spawnSync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-i",
    src,
    "-af",
    "silenceremove=start_periods=1:start_threshold=-52dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse",
    tmpTrim,
  ]);
  let baseFile = src;
  let td = fallbackDur;
  if (res.status === 0 && existsSync(tmpTrim)) {
    const probed = probeDuration(tmpTrim);
    if (probed >= Math.max(0.26, fallbackDur * 0.55)) {
      baseFile = tmpTrim;
      td = probed;
    }
  }
  const cutDur = tailCut > 0 ? Math.max(0.26, Math.min(td, td - tailCut), td * 0.72) : td;
  const fadeDur = tailCut > 0 ? 0.025 : 0.01;
  const fadeSt = Math.max(0, cutDur - fadeDur);
  const af =
    tailCut > 0 && cutDur < td - 0.005
      ? `atrim=0:${cutDur.toFixed(3)},afade=t=out:st=${fadeSt.toFixed(3)}:d=${fadeDur}`
      : `afade=t=out:st=${fadeSt.toFixed(3)}:d=${fadeDur}`;
  const res2 = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", baseFile, "-af", af, out]);
  if (res2.status === 0 && existsSync(out)) {
    const finalDur = probeDuration(out);
    if (finalDur >= 0.2) return { file: out, dur: finalDur, rawDur: fallbackDur };
  }
  return { file: baseFile, dur: td, rawDur: fallbackDur };
}

const Out = ({
  t,
  size,
  color = "#FFFFFF",
  edge = "#000000",
  w = Math.max(8, Math.round(size / 9.5)),
}: {
  t: string;
  size: number;
  color?: string;
  edge?: string;
  w?: number;
}) => {
  const b = {
    display: "flex",
    fontFamily: FONT_FAM,
    fontWeight: 400,
    fontSize: size,
    lineHeight: 1.08,
    whiteSpace: "nowrap",
  } as const;
  return (
    <div style={{ display: "flex", position: "relative" }}>
      {Array.from({ length: 20 }, (_, i) => {
        const ang = (i / 10) * Math.PI;
        return (
          <div
            key={i}
            style={{
              ...b,
              position: "absolute",
              left: Math.round(Math.cos(ang) * w),
              top: Math.round(Math.sin(ang) * w),
              color: edge,
            }}
          >
            {t}
          </div>
        );
      })}
      <div style={{ ...b, position: "relative", color }}>{t}</div>
    </div>
  );
};

async function main() {
  const online = await engineAvailable();
  if (!online) throw new Error("VOICEVOX が起動していません（127.0.0.1:50021）");

  const trimDir = join(dir, "voice-trim");
  mkdirSync(trimDir, { recursive: true });

  const items: (RapidItem & {
    idx: number;
    at: number;
    dur: number;
    end: number;
    file: string;
    vis: [number, string][];
  })[] = [];

  let t = 0;
  for (let idx = 0; idx < d.items.length; idx++) {
    const it = d.items[idx];
    const spoken = it.say ?? it.verdict;
    const raw = await synthesize(
      forVoice(spoken),
      {
        speaker: "ずんだもん/ノーマル",
        speedScale: it.speed ?? 1.35,
        intonationScale: it.into ?? 1.2,
        pitchScale: it.pitch ?? 0,
        pauseLengthScale: 0.2,
      },
      online
    );
    if (!raw) throw new Error(`音声生成に失敗: ${spoken}`);
    const defaultTailCut = 0;
    const trimmed = trimSilence(
      raw.file,
      join(trimDir, `item-${String(idx + 1).padStart(2, "0")}.wav`),
      raw.dur,
      it.tailCut ?? defaultTailCut
    );
    const vis = (await visemesOf(trimmed.file)) ?? [];
    const end = t + trimmed.dur + (it.gap ?? 0.2);
    items.push({ ...it, idx, at: t, dur: trimmed.dur, end, file: trimmed.file, vis });
    console.log(
      `${String(idx + 1).padStart(2, "0")} ${t.toFixed(2)}s (raw ${trimmed.rawDur.toFixed(2)}→${trimmed.dur.toFixed(2)}s, gap ${(it.gap ?? 0.2).toFixed(2)}s) ${it.model}「${it.verdict}」 ${it.value}  kana=${raw.kana ?? ""}`
    );
    t = end;
  }

  const tail = d.loop ? 0.08 : 0.4;
  const total = t + tail;
  console.log(`合計 ${total.toFixed(2)} 秒（${items.length} 機種）`);
  if (total > 59) throw new Error("60秒未満にしてください");

  const fonts = [loadCorpFont()];

  // 1) 実写背景キャッシュ（f-*.jpg → raw RGB。flip: dark 対応）
  const bases = new Map<string, { data: Buffer; w: number; h: number }>();
  const basePhoto = async (photoKey: string, flip?: RapidItem["flip"]) => {
    const key = `${photoKey}|${flip ?? ""}`;
    if (!bases.has(key)) {
      let img = sharp(d.photos[photoKey]).rotate().resize({ width: 1620 }).toColourspace("srgb");
      if (flip === "dark") img = img.linear(0.45, 0);
      const r = await img.removeAlpha().raw().toBuffer({ resolveWithObject: true });
      bases.set(key, { data: r.data, w: r.info.width, h: r.info.height });
    }
    return bases.get(key)!;
  };
  for (const it of items) await basePhoto(it.shot[0], it.flip);

  const cropShot = async (
    b: { data: Buffer; w: number; h: number },
    shot: Shot,
    ease: RapidItem["shotEase"],
    u: number,
    lineDur: number,
    tm: number
  ) => {
    const [, cx0, cy0, z0, z1, cx1 = cx0, cy1 = cy0] = shot;
    const e =
      ease === "snap"
        ? easeOut(u / 0.22)
        : ease === "whip"
        ? easeOut(u / 0.16)
        : Math.min(1, u / Math.max(0.01, lineDur));
    const z = z0 + (z1 - z0) * e;
    const cx = cx0 + (cx1 - cx0) * e;
    const cy = cy0 + (cy1 - cy0) * e;
    const cover = Math.min(b.w / W, b.h / H);
    const cw = Math.min(b.w, Math.round((W * cover) / z));
    const ch = Math.min(b.h, Math.round((H * cover) / z));
    const sx = (Math.sin(tm * 1.9) * 0.005 + Math.sin(tm * 3.1 + 1) * 0.003) * cw;
    const sy = (Math.sin(tm * 1.5 + 2) * 0.004 + Math.sin(tm * 3.5) * 0.002) * ch;
    const left = Math.max(0, Math.min(b.w - cw, Math.round(cx * b.w - cw / 2 + sx)));
    const top = Math.max(0, Math.min(b.h - ch, Math.round(cy * b.h - ch / 2 + sy)));
    return sharp(b.data, { raw: { width: b.w, height: b.h, channels: 3 } })
      .extract({ left, top, width: cw, height: ch })
      .resize(W, H, { fit: "fill" })
      .raw()
      .toBuffer();
  };

  // 2) 上帯タイトル（rem 含む）＋ 機種名・相場情報（上側）レイヤー
  const staticPngs: Buffer[] = [];
  const verdictPngs: Buffer[] = [];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const remText = it.rem ?? (it.rank ? "" : `${i + 1}/${items.length}`);
    // 右のボタン（190px）を避けて中央揃え＝幅 700 まで
    const mSize = fit(it.rank ? `${it.rank} ${it.model}` : it.model, 700, it.meta ? 88 : 136);
    const metaSize = fit(it.meta ?? "", 700, 60);

    const staticEl: ReactElement = (
      <div style={{ display: "flex", position: "relative", width: W, height: H }}>
        {/* 黒帯タイトル（y=272..524, 1行目白・2行目黄・右上 rem） */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            position: "absolute",
            left: 0,
            top: HEAD_Y,
            width: W,
            height: HEAD_H,
            background: "#000000",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              fontFamily: FONT_FAM,
              fontWeight: 400,
              fontSize: fit(d.head[0], 720, 96),
              lineHeight: 1.12,
              color: "#FFFFFF",
              whiteSpace: "nowrap",
            }}
          >
            {d.head[0]}
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: FONT_FAM,
              fontWeight: 400,
              fontSize: fit(d.head[1], 1000, 86),
              lineHeight: 1.12,
              color: "#FFE600",
              whiteSpace: "nowrap",
            }}
          >
            {d.head[1]}
          </div>
          <div
            style={{
              display: "flex",
              position: "absolute",
              right: 32,
              top: 28,
              fontFamily: FONT_FAM,
              fontWeight: 400,
              fontSize: fit(remText, 190, 52),
              color: "#FFFFFF",
              whiteSpace: "nowrap",
            }}
          >
            {remText}
          </div>
        </div>

        {/* 順位・機種名＋相場・残り年数（y=890・中央揃え） */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            position: "absolute",
            left: 0,
            top: it.meta ? 890 : 955,
            width: W,
            alignItems: "center",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", gap: 24 }}>
            {it.rank ? <Out t={it.rank} size={mSize} color="#FFE600" edge="#000000" w={Math.round(mSize / 9)} /> : null}
          <Out t={it.model} size={mSize} color="#FFFFFF" edge="#000000" w={Math.max(8, Math.round(mSize / 9))} />
          </div>
          {it.meta ? <Out t={it.meta} size={metaSize} color="#FFF3B0" edge="#000000" w={Math.max(6, Math.round(metaSize / 8.5))} /> : null}
        </div>
      </div>
    );
    staticPngs.push(Buffer.from(await new ImageResponse(staticEl, { width: W, height: H, fonts }).arrayBuffer()));

    // 巨大判定＋年単価（VERDICT_W x VERDICT_H）
    const vSize = fit(it.verdict, 690, it.meta ? 150 : 180);
    const valSize = fit(it.value, 690, 96);
    const vEl: ReactElement = (
      <div
        style={{
          display: "flex",
          width: VERDICT_W,
          height: VERDICT_H,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 850,
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          <Out
            t={it.verdict}
            size={vSize}
            color={it.verdictColor ?? "#FFFFFF"}
            edge="#000000"
            w={Math.max(13, Math.round(vSize / 9.5))}
          />
          <Out t={it.value} size={valSize} color="#FFFFFF" edge="#000000" w={Math.max(9, Math.round(valSize / 9.5))} />
        </div>
      </div>
    );
    verdictPngs.push(
      Buffer.from(await new ImageResponse(vEl, { width: VERDICT_W, height: VERDICT_H, fonts }).arrayBuffer())
    );
  }

  // 3) ずんだもん立ち絵（右下の端・口パク母音対応）
  const chCache = new Map<string, { b: Buffer; w: number }>();
  const chara = async (expr: RapidItem["expr"], v: string, top: number, h: number) => {
    const open = v !== "_";
    let n =
      expr === "shock"
        ? `zundamon-shock${open ? "-talk" : ""}`
        : expr === "surprised"
        ? `zundamon-surprised${open ? "-talk" : ""}`
        : open
        ? `zundamon-m-${v}`
        : "zundamon";
    if (!existsSync(`longform/assets/chara/${n}.png`)) n = "zundamon";
    const key = `${n}|${h}|${top}`;
    if (!chCache.has(key)) {
      const r = await sharp(`longform/assets/chara/${n}.png`).resize({ height: h }).toBuffer({ resolveWithObject: true });
      const chH = Math.min(r.info.height, Math.max(1, H - top + 30));
      const cropped = await sharp(r.data).extract({ left: 0, top: 0, width: r.info.width, height: chH }).png().toBuffer();
      chCache.set(key, { b: cropped, w: r.info.width });
    }
    return chCache.get(key)!;
  };

  // フラッシュ用の薄い白 PNG
  const makeFlash = async (alpha: number) =>
    sharp({ create: { width: W, height: H, channels: 4, background: { r: 255, g: 255, b: 255, alpha } } }).png().toBuffer();

  const frame = async (tm: number) => {
    let i = items.length - 1;
    while (i > 0 && items[i].at > tm) i--;
    const it = items[i];
    const u = tm - it.at;
    const lineDur = it.end - it.at;

    const b = await basePhoto(it.shot[0], it.flip);
    const bg = await cropShot(b, it.shot, it.shotEase, u, lineDur, tm);

    // ずんだもん（右下の端＋母音口パク＋ホップ＋face ズームアップ）
    let v = "_";
    if (u < it.dur) {
      if (it.vis.length > 0) {
        for (const [s, x] of it.vis) {
          if (s > u) break;
          v = "aiueo".includes(x) ? x : "_";
        }
      } else {
        v = Math.floor(u / 0.11) % 2 === 0 ? "a" : "_";
      }
    }
    const f = it.face ?? 1.0;
    const chH = Math.round(740 * f);
    const ct = 1405;
    const c = await chara(it.expr, v, ct, chH);
    const enter = Math.max(0, 1 - u / 0.10) ** 2;
    const hop = u < it.dur ? -Math.abs(Math.sin(u * 16)) * 14 : 0;
    const cx = Math.max(0, W - 190 - c.w); // 右寄り。右 190px はアプリのボタンが重なるので空ける
    const charaTop = Math.min(H - 1, Math.max(HEAD_Y + HEAD_H, Math.round(ct + enter * 130 + hop)));
    const charaMetaH = Math.max(1, H - charaTop);
    const charaImg =
      (await sharp(c.b).metadata()).height! > charaMetaH
        ? await sharp(c.b).extract({ left: 0, top: 0, width: c.w, height: charaMetaH }).png().toBuffer()
        : c.b;

    const overlays: sharp.OverlayOptions[] = [
      { input: charaImg, left: cx, top: charaTop },
      { input: staticPngs[i], left: 0, top: 0 },
    ];

    // 巨大判定アニメーション（slam / pop / shake / slam-shake）
    const fx = it.bigFx ?? "pop";
    const vBuf = verdictPngs[i];
    if (fx === "slam" && u < 0.15) {
      const sc = 1 + 0.42 * (1 - easeOut(u / 0.15));
      const sw = Math.round(VERDICT_W * sc);
      const sh = Math.round(VERDICT_H * sc);
      const scaled = await sharp(vBuf)
        .resize(sw, sh)
        .extract({ left: Math.round((sw - VERDICT_W) / 2), top: Math.round((sh - VERDICT_H) / 2), width: VERDICT_W, height: VERDICT_H })
        .png()
        .toBuffer();
      overlays.push({ input: scaled, left: 0, top: VERDICT_TOP });
    } else if (fx === "pop" && u < 0.17) {
      const sc = u < 0.10 ? 0.74 + 0.36 * easeOut(u / 0.10) : 1.10 - 0.10 * easeOut((u - 0.10) / 0.07);
      const sw = Math.round(VERDICT_W * sc);
      const sh = Math.round(VERDICT_H * sc);
      if (sc >= 1) {
        const scaled = await sharp(vBuf)
          .resize(sw, sh)
          .extract({ left: Math.round((sw - VERDICT_W) / 2), top: Math.round((sh - VERDICT_H) / 2), width: VERDICT_W, height: VERDICT_H })
          .png()
          .toBuffer();
        overlays.push({ input: scaled, left: 0, top: VERDICT_TOP });
      } else {
        const scaled = await sharp(vBuf).resize(sw, sh).png().toBuffer();
        overlays.push({
          input: scaled,
          left: Math.round((VERDICT_W - sw) / 2),
          top: VERDICT_TOP + Math.round((VERDICT_H - sh) / 2),
        });
      }
    } else if (fx === "shake" && u < 0.28) {
      const dx = Math.max(-55, Math.min(55, Math.round(Math.sin(u * 70) * 26 * (1 - u / 0.28))));
      if (dx !== 0) {
        const cropped = await sharp(vBuf)
          .extract({ left: Math.max(0, -dx), top: 0, width: VERDICT_W - Math.abs(dx), height: VERDICT_H })
          .png()
          .toBuffer();
        overlays.push({ input: cropped, left: Math.max(0, dx), top: VERDICT_TOP });
      } else {
        overlays.push({ input: vBuf, left: 0, top: VERDICT_TOP });
      }
    } else if (fx === "slam-shake" && u < 0.38) {
      if (u < 0.12) {
        const sc = 1 + 0.48 * (1 - easeOut(u / 0.12));
        const sw = Math.round(VERDICT_W * sc);
        const sh = Math.round(VERDICT_H * sc);
        const scaled = await sharp(vBuf)
          .resize(sw, sh)
          .extract({ left: Math.round((sw - VERDICT_W) / 2), top: Math.round((sh - VERDICT_H) / 2), width: VERDICT_W, height: VERDICT_H })
          .png()
          .toBuffer();
        overlays.push({ input: scaled, left: 0, top: VERDICT_TOP });
      } else {
        const uu = u - 0.12;
        const dx = Math.max(-55, Math.min(55, Math.round(Math.sin(uu * 75) * 28 * (1 - uu / 0.26))));
        if (dx !== 0) {
          const cropped = await sharp(vBuf)
            .extract({ left: Math.max(0, -dx), top: 0, width: VERDICT_W - Math.abs(dx), height: VERDICT_H })
            .png()
            .toBuffer();
          overlays.push({ input: cropped, left: Math.max(0, dx), top: VERDICT_TOP });
        } else {
          overlays.push({ input: vBuf, left: 0, top: VERDICT_TOP });
        }
      }
    } else {
      overlays.push({ input: vBuf, left: 0, top: VERDICT_TOP });
    }

    // 段階切り替わり時の軽い白フラッシュ（flicker 回避のため最大 alpha 0.18）
    if (it.flash && u < 0.10) {
      const a = 0.18 * (1 - u / 0.10);
      overlays.push({ input: await makeFlash(a), left: 0, top: 0 });
    }

    // 黒帯下辺の極細6px進捗バー（progress: true）
    if (d.progress) {
      const pw = Math.max(1, Math.min(W, Math.round((tm / Math.max(0.01, total)) * W)));
      overlays.push({
        input: { create: { width: pw, height: 6, channels: 4, background: { r: 255, g: 230, b: 0, alpha: 1 } } },
        left: 0,
        top: HEAD_Y + HEAD_H - 6,
      });
    }

    const outPng = await sharp(bg, { raw: { width: W, height: H, channels: 3 } })
      .composite(overlays)
      .removeAlpha()
      .png()
      .toBuffer();
    return sharp(outPng);
  };

  if (mode === "stills") {
    const cellW = items.length > 20 ? 270 : 300;
    const cellH = items.length > 20 ? 480 : 533;
    const cols = items.length > 20 ? 8 : 5;
    const rows = Math.ceil(items.length / cols);
    const cells = await Promise.all(
      items.map(async (it) => {
        const tt = Math.min(total - 0.03, it.at + Math.min(it.dur * 0.45, 0.25));
        return (await frame(tt)).resize(cellW, cellH).png().toBuffer();
      })
    );
    await sharp({
      create: { width: cols * cellW, height: rows * cellH, channels: 3, background: "#222" },
    })
      .composite(cells.map((c, idx) => ({ input: c, left: (idx % cols) * cellW, top: Math.floor(idx / cols) * cellH })))
      .png()
      .toFile(join(dir, "contact.png"));

    if (items.length > 16) {
      for (let part = 0; part < Math.ceil(items.length / 16); part++) {
        const slice = items.slice(part * 16, (part + 1) * 16);
        const hiCells = await Promise.all(
          slice.map(async (it) => {
            const tt = Math.min(total - 0.03, it.at + Math.min(it.dur * 0.45, 0.25));
            return (await frame(tt)).resize(300, 533).png().toBuffer();
          })
        );
        const pc = 4;
        const pr = Math.ceil(slice.length / pc);
        await sharp({
          create: { width: pc * 300, height: pr * 533, channels: 3, background: "#222" },
        })
          .composite(hiCells.map((c, idx) => ({ input: c, left: (idx % pc) * 300, top: Math.floor(idx / pc) * 533 })))
          .png()
          .toFile(join(dir, `contact-${part + 1}.png`));
      }
    }

    const stillIdxs = items.length >= 30 ? [0, 17, 26, items.length - 1] : [0, 11, 13, items.length - 1];
    for (const k of stillIdxs.filter((x) => x < items.length)) {
      const it = items[k];
      const tt = Math.min(total - 0.03, it.at + Math.min(it.dur * 0.45, 0.25));
      await (await frame(tt)).png().toFile(join(dir, `still-${String(k + 1).padStart(2, "0")}.png`));
    }
    console.log(items.length > 16 ? "saved contact.png, contact-*.png & still-*.png" : "saved contact.png & still-*.png");
    return;
  }

  // 音合成（声＋SE＋BGM・-14 LUFS）
  const A = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo";
  const ses = items.filter((it) => it.se);
  const bgmFile = d.bgm ?? "shorts/assets/bgm.mp3";
  const bgmVol = d.bgmVol ?? 0.08;
  const inputs = [
    ...items.flatMap((it) => ["-i", it.file]),
    ...ses.flatMap((it) => ["-i", `shorts/assets/se/${it.se}.mp3`]),
    "-stream_loop",
    "-1",
    "-i",
    bgmFile,
  ];
  const f = items.map(
    (it, i) =>
      `[${i}:a]${A},acompressor=threshold=0.1:ratio=3:attack=5:release=100:makeup=2.2,adelay=${Math.round(it.at * 1000)}:all=1[v${i}]`
  );
  ses.forEach((it, i) => {
    const vol = it.se === "dodon" ? 0.5 : it.se === "whoosh" ? 0.25 : 0.28;
    f.push(`[${items.length + i}:a]${A},volume=${vol},adelay=${Math.round(it.at * 1000)}:all=1[s${i}]`);
  });
  const fadeOut = d.loop ? 0.16 : 1.0;
  const fadeStart = Math.max(0, total - fadeOut);
  f.push(
    `[${items.length + ses.length}:a]${A},atrim=0:${total.toFixed(3)},volume=${bgmVol},afade=t=out:st=${fadeStart.toFixed(3)}:d=${fadeOut}[b]`
  );
  f.push(
    `${items.map((_, i) => `[v${i}]`).join("")}${ses.map((_, i) => `[s${i}]`).join("")}[b]amix=inputs=${
      items.length + ses.length + 1
    }:duration=longest:normalize=0,atrim=0:${total.toFixed(3)},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]`
  );
  const wav = join(dir, "mix.wav");
  if (spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", f.join(";"), "-map", "[a]", wav], { stdio: "inherit" }).status) {
    throw new Error("音声合成に失敗");
  }

  const outMp4 = join(dir, "short.mp4");
  const ff = spawn(
    "ffmpeg",
    [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgb24",
      "-s",
      `${W}x${H}`,
      "-r",
      String(FPS),
      "-i",
      "-",
      "-i",
      wav,
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-preset",
      "medium",
      "-b:v",
      "2800k",
      "-maxrate",
      "5000k",
      "-bufsize",
      "6000k",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-shortest",
      "-movflags",
      "+faststart",
      outMp4,
    ],
    { stdio: ["pipe", "inherit", "inherit"] }
  );

  const N = Math.round(total * FPS);
  const B = 8;
  for (let k = 0; k < N; k += B) {
    const bs = await Promise.all(
      Array.from({ length: Math.min(B, N - k) }, async (_, j) => (await frame((k + j) / FPS)).raw().toBuffer())
    );
    for (const b of bs) {
      if (!ff.stdin.write(b)) await new Promise((ok) => ff.stdin.once("drain", ok));
    }
  }
  ff.stdin.end();
  if (await new Promise((ok) => ff.on("close", ok))) throw new Error("動画書き出しに失敗");
  console.log(`saved ${outMp4} (${N} frames, ${total.toFixed(2)}s)`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
