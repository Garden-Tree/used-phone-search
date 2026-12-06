/**
 * 横動画の確認画面のサーバー（設計: longform/review/DESIGN.md）
 * 使い方: npx tsx longform/review/server.ts [longform/2026-12-01-monthly]  → http://localhost:4300（省くといちばん新しく書き出した回。画面の上で切り替え）
 * 127.0.0.1 だけで待つ。書くのは <dir>/review.json だけ（voice-cache には書かない）
 */
import { createReadStream, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { lintTimeline, parseCheckLog, type LintTimeline } from "../lint";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..", "..");
const CACHE = resolve(ROOT, "shorts", "out", "voice-cache");
const VOICEVOX = (process.env.VOICEVOX_URL ?? "http://127.0.0.1:50021").replace(/\/$/, "");
const PORT = 4300;

// 動画のフォルダ: 引数があればそれを最初に開く。画面の上の選択で longform/ の別の回へ切り替えられる（?dir=）
const LONGFORM = resolve(ROOT, "longform");
const rel = (abs: string) => abs.slice(ROOT.length + 1).split(sep).join("/");
function listDirs() {
  return readdirSync(LONGFORM, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(LONGFORM, d.name, "timeline.json")))
    .map((d) => {
      const abs = join(LONGFORM, d.name);
      const v = join(abs, "video.mp4");
      return { dir: rel(abs), name: d.name, video: existsSync(v), mtime: statSync(existsSync(v) ? v : join(abs, "timeline.json")).mtimeMs, reviewed: existsSync(join(abs, "review.json")) };
    })
    .sort((a, b) => Number(/^\d{4}-/.test(b.name)) - Number(/^\d{4}-/.test(a.name)) || b.name.localeCompare(a.name)); // 日付の回を先に・新しい順
}
const argDir = process.argv[2] ? resolve(process.cwd(), process.argv[2]) : null;
if (argDir && !existsSync(join(argDir, "timeline.json"))) {
  console.error(`timeline.json がありません: ${argDir}`);
  process.exit(1);
}
/** ?dir= を longform/ の中の timeline.json があるフォルダに限って解決する。無ければ引数か、いちばん新しく書き出した回 */
function dirOf(url: URL): string {
  const q = url.searchParams.get("dir");
  if (q) {
    const abs = resolve(ROOT, q);
    if (abs.toLowerCase().startsWith((LONGFORM + sep).toLowerCase()) && existsSync(join(abs, "timeline.json"))) return abs;
    throw new Error(`フォルダが見つかりません: ${q}`);
  }
  if (argDir) return argDir;
  const d = listDirs().filter((x) => x.video).sort((a, b) => b.mtime - a.mtime)[0] ?? listDirs()[0];
  if (!d) throw new Error("longform/ に timeline.json のある回がありません");
  return resolve(ROOT, d.dir);
}

// speakable は shorts/voice.ts から（読むだけ）。読み込めなければそのまま使う
let speakableFn: ((t: string) => string) | null = null;
async function loadSpeakable(): Promise<(t: string) => string> {
  if (speakableFn) return speakableFn;
  try {
    const m = (await import("../../shorts/voice")) as { speakable?: (t: string) => string };
    speakableFn = m.speakable ?? ((t) => t);
  } catch (e) {
    console.warn("shorts/voice.ts の speakable を読めませんでした。直し案の文をそのまま合成します:", (e as Error).message);
    speakableFn = (t) => t;
  }
  return speakableFn;
}

const norm = (p: string) => resolve(p).replace(/\\/g, "/").toLowerCase();
const readJson = <T,>(file: string): T | null => {
  try {
    return JSON.parse(readFileSync(file, "utf8").replace(/^﻿/, "")) as T;
  } catch {
    return null;
  }
};
const insideCache = (p: string) => {
  const r = resolve(p);
  return r.toLowerCase().startsWith((CACHE + sep).toLowerCase()) && r.toLowerCase().endsWith(".wav");
};

function send(res: ServerResponse, code: number, body: string | Buffer, type = "text/plain; charset=utf-8") {
  res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(body);
}
const sendJson = (res: ServerResponse, code: number, o: unknown) => send(res, code, JSON.stringify(o), "application/json; charset=utf-8");

function readBody(req: IncomingMessage, limit = 5_000_000): Promise<string> {
  return new Promise((ok, ng) => {
    let n = 0;
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      n += c.length;
      if (n > limit) { ng(new Error("too large")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => ok(Buffer.concat(chunks).toString("utf8")));
    req.on("error", ng);
  });
}

/** Range 対応でファイルを送る */
function serveFile(req: IncomingMessage, res: ServerResponse, file: string, type: string) {
  if (!existsSync(file)) return send(res, 404, "not found");
  const size = statSync(file).size;
  const range = req.headers.range;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!m || (m[1] === "" && m[2] === "")) {
      res.writeHead(416, { "Content-Range": `bytes */${size}` });
      return res.end();
    }
    let start: number, end: number;
    if (m[1] === "") { start = Math.max(0, size - Number(m[2])); end = size - 1; }
    else { start = Number(m[1]); end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
    if (start > end || start >= size) {
      res.writeHead(416, { "Content-Range": `bytes */${size}` });
      return res.end();
    }
    res.writeHead(206, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": end - start + 1 });
    createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Length": size });
  createReadStream(file).pipe(res);
}

type Line = { who: string; text: string; start: number; end: number; audio: string; [k: string]: unknown };
type Timeline = { speed?: number; chapters: { index: number; lines: Line[]; [k: string]: unknown }[]; [k: string]: unknown };
type CacheMeta = { text?: string; spoken?: string; kana?: string; speaker?: { id: number; character: string; style?: string }; params?: (number | null)[] };

function buildData(DIR: string) {
  const timeline = readJson<Timeline>(join(DIR, "timeline.json"))!;
  const tc = readJson<{ index: number; wav: string; text: string; heard: string; score: number; kana?: string }[]>(join(DIR, "transcribe-check.json"));
  const tmap = new Map<string, NonNullable<typeof tc>[number]>();
  for (const t of tc ?? []) tmap.set(norm(t.wav), t);
  const review = readJson<unknown>(join(DIR, "review.json"));
  let log = "";
  try { log = readFileSync(join(DIR, "data-query.log"), "utf8"); } catch {}
  let checkLog = "";
  try { checkLog = readFileSync(join(DIR, "check.log"), "utf8"); } catch {}
  const checkSummary = parseCheckLog(checkLog);
  const lintIssues = lintTimeline(timeline as unknown as LintTimeline);
  const meta: Record<string, CacheMeta | null> = {};
  for (const c of timeline.chapters) {
    for (const l of c.lines) {
      const m = l.audio ? readJson<CacheMeta>(l.audio.replace(/\.wav$/i, ".json")) : null;
      meta[l.audio] = m;
      (l as Record<string, unknown>).meta = m ? { kana: m.kana, spoken: m.spoken, speaker: m.speaker, params: m.params } : null;
      const t = l.audio ? tmap.get(norm(l.audio)) : undefined;
      (l as Record<string, unknown>).check = t ? { heard: t.heard, score: t.score, kana: t.kana } : null;
    }
  }
  return { dir: rel(DIR), dirs: listDirs(), hasVideo: existsSync(join(DIR, "video.mp4")), hasTranscribe: !!tc, timeline, review, log, checkSummary, lintIssues };
}

async function preview(DIR: string, body: { text?: string; who?: string; speaker?: number; fixes?: { from: string; to: string }[]; speed?: number }) {
  let text = String(body.text ?? "");
  if (!text) throw new Error("text が空です");
  for (const f of body.fixes ?? []) if (f.from) text = text.split(f.from).join(f.to ?? "");
  const spoken = (await loadSpeakable())(text);
  let speaker = Number(body.speaker);
  if (!Number.isFinite(speaker) || speaker < 0) {
    // 話者の ID は timeline の行のキャッシュ json から（who → id）
    const tl = readJson<Timeline>(join(DIR, "timeline.json"));
    speaker = NaN;
    outer: for (const c of tl?.chapters ?? []) for (const l of c.lines) {
      if (l.who !== body.who) continue;
      const m = readJson<CacheMeta>(l.audio.replace(/\.wav$/i, ".json"));
      if (m?.speaker) { speaker = m.speaker.id; break outer; }
    }
    if (!Number.isFinite(speaker)) throw new Error(`話者の ID が分かりません: ${body.who}`);
  }
  const tl = readJson<Timeline>(join(DIR, "timeline.json"));
  const speed = Number(body.speed) || tl?.speed || 1.25;
  const sig = AbortSignal.timeout(60_000);
  const q = await fetch(`${VOICEVOX}/audio_query?text=${encodeURIComponent(spoken)}&speaker=${speaker}`, { method: "POST", signal: sig });
  if (!q.ok) throw new Error(`audio_query ${q.status}`);
  const query = (await q.json()) as Record<string, unknown>;
  query.speedScale = speed;
  query.pauseLengthScale = 0.5;
  query.prePhonemeLength = 0.05;
  query.postPhonemeLength = 0.1;
  const s = await fetch(`${VOICEVOX}/synthesis?speaker=${speaker}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(query), signal: sig });
  if (!s.ok) throw new Error(`synthesis ${s.status}`);
  return { wav: Buffer.from(await s.arrayBuffer()), spoken, kana: query.kana as string | undefined };
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const p = url.pathname;
    if (req.method === "GET" && (p === "/" || p === "/index.html")) {
      return send(res, 200, readFileSync(join(HERE, "index.html")), "text/html; charset=utf-8");
    }
    if (req.method === "GET" && p === "/api/dirs") return sendJson(res, 200, listDirs());
    const DIR = dirOf(url);
    if (req.method === "GET" && p === "/video") return serveFile(req, res, join(DIR, "video.mp4"), "video/mp4");
    if (req.method === "GET" && p === "/audio") {
      const f = url.searchParams.get("path") ?? "";
      if (!f || f.includes("\0") || !insideCache(f)) return send(res, 403, "forbidden");
      return serveFile(req, res, resolve(f), "audio/wav");
    }
    if (req.method === "GET" && p === "/api/data") return sendJson(res, 200, buildData(DIR));
    if (req.method === "POST" && p === "/api/review") {
      const o = JSON.parse(await readBody(req)) as Record<string, unknown>;
      if (!o || typeof o !== "object" || Array.isArray(o)) return send(res, 400, "bad review");
      o.updated = new Date().toISOString();
      o.video = o.video ?? "video.mp4";
      writeFileSync(join(DIR, "review.json"), JSON.stringify(o, null, 2));
      return sendJson(res, 200, { ok: true, updated: o.updated });
    }
    if (req.method === "POST" && p === "/api/preview") {
      const o = JSON.parse(await readBody(req));
      try {
        const r = await preview(DIR, o);
        res.writeHead(200, { "Content-Type": "audio/wav", "Cache-Control": "no-store", "X-Spoken": encodeURIComponent(r.spoken), "X-Kana": encodeURIComponent(r.kana ?? "") });
        return res.end(r.wav);
      } catch (e) {
        return sendJson(res, 502, { error: (e as Error).message });
      }
    }
    send(res, 404, "not found");
  } catch (e) {
    console.error(e);
    if (!res.headersSent) sendJson(res, 500, { error: (e as Error).message });
    else res.end();
  }
});

server.listen(PORT, "127.0.0.1", () => console.log(`確認画面: http://localhost:${PORT}  (${argDir ?? "いちばん新しい回"})`));
