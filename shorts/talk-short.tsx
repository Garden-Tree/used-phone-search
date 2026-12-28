/**
 * 掛け合いショート（12/28〜・100本の標準。28秒の秒割りは ideas/2026-12-28-shorts.md の16）
 *   npx tsx --tsconfig .claude/tsconfig.longform.json shorts/talk-short.tsx <フォルダ> [voice|stills]
 * <フォルダ>/data.json（lines＝台詞・cards＝画面・photos＝longform/assets/commons の切り抜き）→ short.mp4
 *   voice: 声と秒だけ（読みの確認用に voice-draft/list.txt も書く → python longform/transcribe-check.py <フォルダ>）/ stills: 台詞ごとの見本 contact.png
 * 文字は安全な帯（上 280・下 480・右 190）の中だけ。顔も帯の中、体は下へはみ出してよい
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { notoSansJp } from "@/lib/ogFont";
import { engineAvailable, synthesize, visemesOf } from "./voice";
import { SPEAKERS, forVoice, type Who } from "../longform/script";

type Row = [string, string, 0 | 1];
type Card =
  | { type: "hook"; lines: string[]; phones: string[]; hide: number }
  | { type: "phone"; no: number; name: string; phone: string; label: string; big: string; small: string }
  | { type: "versus" | "price"; no: number; head: string; rows: Row[]; note: string }
  | { type: "end"; lines: string[]; note: string };
type Data = { title: string; speed: number; note: string; lines: { who: Who; expr?: string; card: string; text: string; sub: string; gap?: number }[]; cards: Record<string, Card>; photos: Record<string, string> };

const W = 1080, H = 1920, FPS = 30, GAP = 0.12, TAIL = 0.5;
const L = 60, CW = W - 60 - 190; // 文字の帯（x60〜890）
const RED = "#FF3B30", YEL = "#FFE100", GRN = "#4ADE80";
const [dir, mode] = process.argv.slice(2);
if (!dir) throw new Error("使い方: talk-short.tsx <フォルダ> [voice|stills]");
const d: Data = JSON.parse(readFileSync(join(dir, "data.json"), "utf8"));
const em = (s: string) => [...s].reduce((a, c) => a + (c === " " ? 0.3 : /[\x20-\x7e]/.test(c) ? 0.6 : 1), 0);
const fit = (s: string, w: number, max: number) => Math.min(max, Math.floor(w / em(s)));

const Out = ({ t, size, color = "#fff", edge = "#000" }: { t: string; size: number; color?: string; edge?: string }) => {
  const w = Math.max(5, Math.round(size / 13));
  const b = { display: "flex", fontSize: size, fontWeight: 900, lineHeight: 1.16, whiteSpace: "nowrap" } as const;
  return (
    <div style={{ display: "flex", position: "relative" }}>
      {Array.from({ length: 16 }, (_, i) => <div key={i} style={{ ...b, position: "absolute", left: Math.round(Math.cos((i / 8) * Math.PI) * w), top: Math.round(Math.sin((i / 8) * Math.PI) * w), color: edge }}>{t}</div>)}
      <div style={{ ...b, position: "relative", color }}>{t}</div>
    </div>
  );
};
const No = ({ n }: { n: number }) => <div style={{ display: "flex", background: RED, color: "#fff", fontSize: 60, fontWeight: 900, padding: "2px 28px 8px", borderRadius: 12 }}>{`${n}台目`}</div>;

async function photo(key: string, h: number, dark = false) {
  let s = sharp(await sharp(join("longform/assets/commons", d.photos[key])).trim().png().toBuffer()).resize({ height: h });
  if (dark) s = s.linear([0, 0, 0, 1], [70, 80, 110, 0]);
  const { data, info } = await s.png().toBuffer({ resolveWithObject: true });
  return { src: `data:image/png;base64,${data.toString("base64")}`, w: info.width, h: info.height };
}

/** 画面（1080x920・上から y260 に置く） */
const CARD_Y = 260, CARD_H = 900;
async function card(c: Card): Promise<ReactElement> {
  const box = { display: "flex", position: "relative", width: W, height: CARD_H, fontFamily: "Noto Sans JP" } as const;
  if (c.type === "hook") {
    const ph = await Promise.all(c.phones.map((p, i) => photo(p, 370, i === c.hide)));
    return (
      <div style={box}>
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: L, top: 26 }}>
          {c.lines.map((t, i) => <Out key={i} t={t} size={fit(t, CW - 20, i === 1 ? 160 : 120)} color={i === 1 ? YEL : "#fff"} edge={i === 1 ? "#B00010" : "#000"} />)}
        </div>
        {ph.map((p, i) => (
          <div key={i} style={{ display: "flex", position: "absolute", left: L + i * 285, top: 520, width: 260, height: 370, alignItems: "center", justifyContent: "center" }}>
            <img src={p.src} width={p.w} height={p.h} />
            {i === c.hide ? <div style={{ display: "flex", position: "absolute", left: 55, top: 95 }}><Out t="？" size={150} color={YEL} /></div>
              : <svg width="220" height="220" viewBox="0 0 220 220" style={{ position: "absolute", left: 20, top: 75 }}><path d="M30 30L190 190M190 30L30 190" stroke="#fff" strokeWidth="50" strokeLinecap="round" /><path d="M30 30L190 190M190 30L30 190" stroke={RED} strokeWidth="34" strokeLinecap="round" /></svg>}
          </div>
        ))}
      </div>
    );
  }
  if (c.type === "phone") {
    const p = await photo(c.phone, 640);
    const right = L + p.w + 40, rw = 890 - right;
    return (
      <div style={box}>
        <div style={{ display: "flex", position: "absolute", left: L, top: 26, alignItems: "center" }}><No n={c.no} /></div>
        <div style={{ display: "flex", position: "absolute", left: L, top: 116 }}><Out t={c.name} size={fit(c.name, CW - 20, 140)} color={YEL} /></div>
        <img src={p.src} width={p.w} height={p.h} style={{ position: "absolute", left: c.big ? L : (890 + L - p.w) / 2, top: 290 }} />
        {c.big ? (
          <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: right, top: 400, width: rw, gap: 10 }}>
            <Out t={c.label} size={fit(c.label, rw, 76)} />
            <Out t={c.big} size={fit(c.big, rw, 150)} color="#fff" edge={RED} />
            <Out t={c.small} size={fit(c.small, rw, 64)} />
          </div>
        ) : null}
      </div>
    );
  }
  if (c.type === "end") return (
    <div style={box}>
      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: L, top: 200, gap: 30 }}>
        {c.lines.map((t, i) => <Out key={i} t={t} size={fit(t, CW - 20, 170)} color={YEL} />)}
        <Out t={c.note} size={fit(c.note, CW - 20, 80)} />
      </div>
    </div>
  );
  return (
    <div style={box}>
      <div style={{ display: "flex", position: "absolute", left: L, top: 26 }}><No n={c.no} /></div>
      <div style={{ display: "flex", position: "absolute", left: L, top: 116 }}><Out t={c.head} size={fit(c.head, CW - 20, 120)} color={YEL} /></div>
      {c.rows.map(([a, b, good], i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", justifyContent: "center", position: "absolute", left: L, top: 300 + i * 256, width: CW, height: 236, padding: "0 36px", background: "#fff", borderRadius: 20, borderLeft: `20px solid ${good ? "#16A34A" : RED}` }}>
          <div style={{ display: "flex", fontSize: 60, fontWeight: 900, color: "#111827" }}>{a}</div>
          <div style={{ display: "flex", fontSize: fit(b, CW - 110, 118), lineHeight: 1.15, fontWeight: 900, color: good ? "#15803D" : "#DC2626" }}>{b}</div>
        </div>
      ))}
      <div style={{ display: "flex", position: "absolute", left: L, top: 822 }}><Out t={c.note} size={fit(c.note, CW - 20, 46)} /></div>
    </div>
  );
}

async function main() {
  // 声
  const online = await engineAvailable();
  let t = 0;
  const lines = [] as (Data["lines"][number] & { at: number; dur: number; file: string; vis: [number, string][] })[];
  const wavs: string[] = [];
  for (const l of d.lines) {
    const c = await synthesize(forVoice(l.text), { speaker: SPEAKERS[l.who], speedScale: d.speed, pauseLengthScale: 0.4 }, online);
    if (!c) throw new Error(`声を作れません（VOICEVOX を起動）: ${l.text}`);
    lines.push({ ...l, at: t, dur: c.dur, file: c.file, vis: (await visemesOf(c.file)) ?? [] });
    wavs.push(c.file);
    console.log(`${t.toFixed(2)}s ${l.who} ${c.dur.toFixed(2)}秒 ${l.text}\n      ${c.kana ?? ""}`);
    t += c.dur + (l.gap ?? GAP);
  }
  const total = t + TAIL;
  const chars = d.lines.reduce((a, l) => a + l.text.replace(/[、。！？]/g, "").length, 0);
  console.log(`合計 ${total.toFixed(1)} 秒・毎秒 ${(chars / t).toFixed(1)} 字`);
  mkdirSync(join(dir, "voice-draft"), { recursive: true });
  writeFileSync(join(dir, "voice-draft/list.txt"), wavs.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n"));
  if (mode === "voice") return;
  if (total > 59) throw new Error("60秒未満に");

  // 絵の部品
  const fonts = await notoSansJp(JSON.stringify(d) + "台目？0123456789,.");
  const png = async (n: ReactElement, h = H) => Buffer.from(await new ImageResponse(n, { width: W, height: h, fonts }).arrayBuffer());
  const bg = await sharp(await png(<div style={{ display: "flex", width: W, height: H, background: "linear-gradient(180deg, #10183A 0%, #22367A 52%, #10183A 100%)" }} />)).removeAlpha().raw().toBuffer();
  const cards: Record<string, Buffer> = {};
  for (const [k, c] of Object.entries(d.cards)) cards[k] = await png(await card(c), CARD_H);
  const SUB_Y = 1160, SUB_H = 280;
  const subs = await Promise.all(lines.map((l) => {
    const ls = l.sub ? l.sub.split("\n") : [];
    return png(
      <div style={{ display: "flex", position: "relative", width: W, height: SUB_H, fontFamily: "Noto Sans JP" }}>
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: L, top: 0, width: CW, alignItems: "center" }}>
          {ls.map((s, i) => <Out key={i} t={s} size={fit(s, CW - 30, 70)} edge={l.who === "つむぎ" ? "#8A4B00" : "#14532D"} />)}
        </div>
        <div style={{ display: "flex", position: "absolute", left: L, top: 184, width: CW, justifyContent: "center", fontSize: 28, color: "#D5DCF5" }}>{l.card === "hook" || l.card === "end" ? "" : d.note}</div>
      </div>, SUB_H);
  }));
  // 立ち絵（話す人だけ大きく・手前）
  const CH: Record<Who, string> = { ずんだもん: "zundamon", つむぎ: "tsumugi" };
  const chCache = new Map<string, Buffer>();
  const chara = async (who: Who, expr: string | undefined, v: string, big: boolean) => {
    const open = v !== "_";
    const n = expr ? `${CH[who]}-${expr}${open ? "-talk" : ""}` : open ? `${CH[who]}-m-${v}` : CH[who];
    const key = n + big;
    if (!chCache.has(key)) {
      const s = sharp(`longform/assets/chara/${n}.png`).resize({ height: big ? 760 : 600 });
      chCache.set(key, await (big ? s : s.modulate({ brightness: 0.62 })).extract({ left: 0, top: 0, width: Math.round(((who === "つむぎ" ? 549 : 562) / 1000) * (big ? 760 : 600)), height: H - (big ? 1400 : 1470) + (big ? 16 : 0) }).png().toBuffer());
    }
    return chCache.get(key)!;
  };
  const cardStart = lines.map((l, i) => { let j = i; while (j > 0 && lines[j - 1].card === l.card) j--; return lines[j].at; });
  const pop = new Map<string, Buffer>();

  const frame = async (tm: number) => {
    let i = lines.length - 1;
    while (i > 0 && lines[i].at > tm) i--;
    const l = lines[i], u = tm - l.at;
    let v = "_";
    if (u < l.dur) for (const [s, x] of l.vis) { if (s > u) break; v = "aiueo".includes(x) ? x : "_"; }
    const layers: sharp.OverlayOptions[] = [];
    // 立ち絵: 左＝ずんだもん・右＝つむぎ（右の操作ボタンを避けて内側）
    for (const who of (["ずんだもん", "つむぎ"] as Who[]).sort((a) => (a === l.who ? 1 : -1))) {
      const on = who === l.who;
      const bob = on && u < l.dur ? Math.round(Math.abs(Math.sin(u * 7)) * -14) : 0;
      layers.push({ input: await chara(who, on ? l.expr : undefined, on ? v : "_", on), left: who === "ずんだもん" ? (on ? 40 : 70) : (on ? 470 : 540), top: (on ? 1400 : 1470) + bob });
    }
    // 画面: 出た瞬間に少し大きく（0.2秒）。最初の1枚は0秒目から完成形
    const cu = Math.floor((tm - cardStart[i]) * FPS + 1e-6);
    const sc = cardStart[i] === 0 ? 1 : [0.86, 0.95, 1.04, 1.03, 1.01][cu] ?? 1;
    let cb = cards[l.card];
    if (sc !== 1) {
      const k = l.card + sc;
      if (!pop.has(k)) {
        const w2 = Math.round(W * sc), h2 = Math.round(CARD_H * sc);
        const r = sharp(cards[l.card]).resize(w2, h2);
        pop.set(k, await (sc > 1 ? r.extract({ left: Math.round((w2 - W) / 2), top: Math.round((h2 - CARD_H) / 2), width: W, height: CARD_H })
          : r.extend({ left: Math.floor((W - w2) / 2), right: Math.ceil((W - w2) / 2), top: Math.floor((CARD_H - h2) / 2), bottom: Math.ceil((CARD_H - h2) / 2), background: { r: 0, g: 0, b: 0, alpha: 0 } })).png().toBuffer());
      }
      cb = pop.get(k)!;
    }
    layers.push({ input: cb, left: 0, top: CARD_Y }, { input: subs[i], left: 0, top: SUB_Y });
    return sharp(bg, { raw: { width: W, height: H, channels: 3 } }).composite(layers).removeAlpha();
  };

  if (mode === "stills") {
    const cells = await Promise.all(lines.map(async (l) => sharp(await (await frame(l.at + Math.min(0.5, l.dur / 2))).png().toBuffer()).resize(360, 640).png().toBuffer()));
    const rows = Math.ceil(cells.length / 4);
    await sharp({ create: { width: 1440, height: rows * 640, channels: 3, background: "#888" } }).composite(cells.map((c, i) => ({ input: c, left: (i % 4) * 360, top: Math.floor(i / 4) * 640 }))).png().toFile(join(dir, "contact.png"));
    return;
  }

  // 音: 声＋効果音（画面が替わるとき）＋BGM
  const se = lines.filter((l, i) => i > 0 && lines[i - 1].card !== l.card).map((l) => l.at);
  const inputs = lines.flatMap((l) => ["-i", l.file]);
  const A = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo";
  const f = lines.map((l, i) => `[${i}:a]${A},acompressor=threshold=0.1:ratio=3:attack=5:release=120:makeup=2,adelay=${Math.round(l.at * 1000)}:all=1[v${i}]`);
  se.forEach((s, i) => { inputs.push("-i", "shorts/assets/se/pop.mp3"); f.push(`[${lines.length + i}:a]${A},volume=0.35,adelay=${Math.round(s * 1000)}:all=1[s${i}]`); });
  inputs.push("-stream_loop", "-1", "-i", "shorts/assets/bgm.mp3");
  f.push(`[${lines.length + se.length}:a]${A},atrim=0:${total},volume=0.05[b]`);
  const n = lines.length + se.length + 1;
  f.push(`${lines.map((_, i) => `[v${i}]`).join("")}${se.map((_, i) => `[s${i}]`).join("")}[b]amix=inputs=${n}:duration=longest:normalize=0,atrim=0:${total},loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000[a]`);
  const wav = join(dir, "mix.wav");
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", f.join(";"), "-map", "[a]", wav], { stdio: "inherit" });
  if (r.status) throw new Error("音の合成に失敗");
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-r", String(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "21", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", join(dir, "short.mp4")], { stdio: ["pipe", "inherit", "inherit"] });
  const N = Math.round(total * FPS), B = 12;
  for (let k = 0; k < N; k += B) {
    const bs = await Promise.all(Array.from({ length: Math.min(B, N - k) }, async (_, j) => (await frame((k + j) / FPS)).raw().toBuffer()));
    for (const b of bs) if (!ff.stdin.write(b)) await new Promise((ok) => ff.stdin.once("drain", ok));
  }
  ff.stdin.end();
  const code = await new Promise((ok) => ff.on("close", ok));
  if (code) throw new Error("書き出しに失敗");
  console.log(join(dir, "short.mp4"));
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
