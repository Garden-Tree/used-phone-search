/**
 * 横動画の切り抜きショート（11/24〜・試し）。横動画の1章を縦 1080x1920 に置き、上に題・下に「続きは関連動画から」。
 *   npx tsx longform/clip-short.tsx <横動画のフォルダ> <区間> "<題の1行目>" "<題の2行目>" [<出力名>] [<サムネの画像>]
 *   サムネの画像をつけると、題の代わりに横動画の公開中のサムネを上に置く（11/25 ユーザーが選んだ B 案。題は描かない）
 *   区間は「開始-終了」をカンマでつなぐ（例 20.0-25.7,8.1-19.8）。1か所を長く抜くより、会話のラリーを3〜4つつなぐ（11/24 ユーザー）。
 *   区間は timeline.json の台詞の start・end に合わせる（台詞の途中で切らない）。つなぎ目は音を 0.06 秒で上げ下げ
 *   → <フォルダ>/clip-<出力名>.mp4（音は横動画のまま。-14 LUFS 済み）と clip-<出力名>-cover.png（0秒目の見本）
 * 文字はショートの安全な帯（上 280・下 480・右 190。shorts/scenes.tsx の SAFE）の中だけに置く。
 * 投稿のときは Studio の「関連動画」にその横動画をつける（ショートの説明欄のリンクは押せないため）
 * 12/6〜（Gemini 分析を受けて）:
 *   --hook "問い"   先頭に ずんだもんの問い（声＋動画の上に大きな文字）を足す。初見でも何の話か2秒で分かるように（「12 Proから13 Pro、4.2万円足す価値ある？」）
 *   --outro "一言"  最後に つむぎの一言（声＋「続きは関連動画で ▶」）を足す。区間は答えを言い切る手前で止め、疑問を1つ残す
 *   横動画の左上のページ番号（12/5 以前の動画の「4/11」）は自動で塗りつぶす
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { ImageResponse } from "next/og";
import { notoSansJp } from "@/lib/ogFont";
import { engineAvailable, synthesize } from "../shorts/voice";
import { DEFAULT_LONG_SPEED, LONG_PAUSE, SPEAKERS, forVoice } from "./script";

const W = 1080, H = 1920;
const SAFE = { top: 280, bottom: 480, right: 190 };
const VIDEO_H = Math.round((W * 9) / 16); // 608

const argv = process.argv.slice(2);
const flag = (k: string) => { const i = argv.indexOf(k); if (i < 0) return undefined; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const hook = flag("--hook");
const outro = flag("--outro");
const [dir, spans, line1, line2, name = "a", thumb] = argv;
if (!dir || !spans || !line1) throw new Error('使い方: npx tsx longform/clip-short.tsx <フォルダ> <開始-終了,…> "<題1>" "<題2>" [名前]');
const THUMB_Y = 190;
const VIDEO_Y = thumb ? THUMB_Y + VIDEO_H + 8 : 640;
const segs = spans.split(",").map((x) => x.split("-").map(Number) as [number, number]);
const total = segs.reduce((a, [s0, e0]) => a + (e0 - s0), 0);

const Outlined = ({ text, size, color }: { text: string; size: number; color: string }) => {
  const w = Math.round(size / 16);
  const base = { display: "flex", fontSize: size, fontWeight: 900, letterSpacing: -2, lineHeight: 1.15, whiteSpace: "nowrap" } as const;
  return (
    <div style={{ display: "flex", position: "relative" }}>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <div key={i} style={{ ...base, position: "absolute", left: Math.round(Math.cos(a) * w), top: Math.round(Math.sin(a) * w), color: "#000" }}>{text}</div>;
      })}
      <div style={{ ...base, position: "relative", color }}>{text}</div>
    </div>
  );
};

(async () => {
  const node = (
    <div style={{ display: "flex", position: "relative", width: W, height: H, background: "linear-gradient(180deg, #0B0B1F 0%, #1A1A3A 55%, #0B0B1F 100%)", fontFamily: "Noto Sans JP" }}>
      {thumb ? <img src={`data:image/${thumb.endsWith(".png") ? "png" : "jpeg"};base64,${readFileSync(thumb).toString("base64")}`} width={W} height={VIDEO_H} style={{ position: "absolute", left: 0, top: THUMB_Y }} /> : null}
      {/* 題（安全な帯の上の端から） */}
      {thumb ? null : <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 60, top: SAFE.top + 20, width: W - 60 - SAFE.right, alignItems: "flex-start" }}>
        <Outlined text={line1} size={92} color="#FFFFFF" />
        {line2 ? <Outlined text={line2} size={104} color="#FFE100" /> : null}
      </div>}
      {/* 横動画の枠（ここに動画を重ねる） */}
      <div style={{ display: "flex", position: "absolute", left: 0, top: VIDEO_Y - 6, width: W, height: VIDEO_H + 12, background: "#FFFFFF" }} />
      {/* 下の案内（安全な帯の下の端より上） */}
      <div style={{ display: "flex", position: "absolute", left: 60, top: VIDEO_Y + VIDEO_H + (thumb ? 24 : 50), width: W - 60 - SAFE.right, fontSize: 60, fontWeight: 900, color: "#FFFFFF" }}>続きは関連動画から ▶</div>
    </div>
  );
  const fonts = await notoSansJp(`${line1}${line2 ?? ""}続きは関連動画から▶`);
  const bg = join(dir, `clip-${name}-bg.png`);
  writeFileSync(bg, Buffer.from(await new ImageResponse(node, { width: W, height: H, fonts }).arrayBuffer()));

  // 先頭の問い・最後の一言の声（VOICEVOX）。前後に少し間をあける
  const voice = async (text: string, who: "ずんだもん" | "つむぎ") => {
    if (!(await engineAvailable())) throw new Error("VOICEVOX が起動していません（--hook / --outro は声が要る）");
    const c = await synthesize(forVoice(text), { speaker: SPEAKERS[who], speedScale: DEFAULT_LONG_SPEED, pauseLengthScale: LONG_PAUSE }, true);
    if (!c) throw new Error(`声を作れませんでした: ${text}`);
    return { file: c.file, dur: c.dur + 0.35 };
  };
  const hv = hook ? await voice(hook, "ずんだもん") : null;
  const ov = outro ? await voice(outro, "つむぎ") : null;
  const all = total + (hv?.dur ?? 0) + (ov?.dur ?? 0);
  if (all > 59) throw new Error(`ショートは60秒未満に（いま ${all.toFixed(1)} 秒）`);

  // 動画の枠の上に重ねる大きな文字（問い・続きは関連動画で）。hook は2段自動分割＋カットイン帯
  const wrapTwoLines = (s: string) => {
    if (s.includes("\n")) return s;
    const chars = [...s];
    if (chars.length <= 10) return s;
    const mid = Math.floor(chars.length / 2);
    let best = mid, bestDist = 999;
    chars.forEach((ch, idx) => {
      if ((ch === "、" || ch === "？" || ch === "！" || ch === "。") && idx >= 4 && idx < chars.length - 3) {
        const d = Math.abs(idx + 1 - mid);
        if (d < bestDist) { bestDist = d; best = idx + 1; }
      }
    });
    return chars.slice(0, best).join("") + "\n" + chars.slice(best).join("");
  };
  const card = async (text: string, file: string, color: string, cutin = false) => {
    const lines = text.split("\n");
    const em = Math.max(...lines.map((l) => [...l].reduce((a, ch) => a + (/[\x20-\x7e]/.test(ch) ? 0.6 : 1), 0)));
    const size = Math.min(cutin ? 132 : 104, Math.floor((W - 88) / em));
    const n = cutin ? (
      <div style={{ display: "flex", width: W, height: VIDEO_H, alignItems: "center", justifyContent: "center", fontFamily: "Noto Sans JP" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: W, padding: "26px 24px", gap: 12, background: "rgba(10,16,32,0.92)", borderTop: "8px solid #FFE100", borderBottom: "8px solid #E11D1D" }}>
          {lines.map((l, k) => <Outlined key={k} text={l} size={size} color={k === lines.length - 1 ? color : "#FFFFFF"} />)}
        </div>
      </div>
    ) : (
      <div style={{ display: "flex", width: W, height: VIDEO_H, alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.62)", fontFamily: "Noto Sans JP" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          {lines.map((l, k) => <Outlined key={k} text={l} size={size} color={k === lines.length - 1 ? color : "#FFFFFF"} />)}
        </div>
      </div>
    );
    writeFileSync(file, Buffer.from(await new ImageResponse(n, { width: W, height: VIDEO_H, fonts: await notoSansJp(text) }).arrayBuffer()));
  };
  const hookPng = join(dir, `clip-${name}-hook.png`), outroPng = join(dir, `clip-${name}-outro.png`);
  if (hook) await card(wrapTwoLines(hook.replace(/\\n/g, "\n")), hookPng, "#FFE100", true);
  if (outro) await card("続きは\n関連動画で ▶", outroPng, "#FFE100", false);

  // 12/5 以前の横動画は左上にページ番号（赤い札）がある → 区間の先頭の1画素で見分けて、帯の色で塗る
  const px = (x: number, y: number, t: number) => {
    const r = spawnSync("ffmpeg", ["-loglevel", "error", "-ss", String(t), "-i", join(dir, "video.mp4"), "-frames:v", "1", "-vf", `crop=2:2:${x}:${y},format=rgb24`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
    return [...r.stdout].slice(0, 3) as number[];
  };
  const probeT = segs[0][0] + 0.5;
  const [cr, cg, cb] = px(20, 30, probeT);
  const hasPage = cr > 150 && cg < 90 && cb < 90;
  const fill = px(6, 58, probeT).map((v) => v.toString(16).padStart(2, "0")).join("");
  const pageCover = hasPage ? `,drawbox=x=0:y=0:w=143:h=104:color=0x${fill}:t=fill` : "";
  if (hasPage) console.log(`ページ番号を塗りつぶし（色 #${fill}）`);

  const out = join(dir, `clip-${name}.mp4`);
  const A = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo";
  // 区間ごとに映像と音を切り、つなぎ目の音を短く上げ下げしてから concat。先頭・最後は区間の端の1コマを止めて声をのせる
  const parts = segs.map(([s0, e0], i) => {
    return `[1:v]trim=${s0}:${e0},setpts=PTS-STARTPTS${pageCover}[v${i}];[1:a]atrim=${s0}:${e0},asetpts=PTS-STARTPTS,afade=t=in:d=0.06,afade=t=out:st=${(e0 - s0 - 0.06).toFixed(3)}:d=0.06,${A}[a${i}]`;
  });
  const inputs = ["-loop", "1", "-i", bg, "-i", join(dir, "video.mp4")];
  let k = 2;
  const order: string[] = [];
  if (hv) {
    const s0 = segs[0][0];
    inputs.push("-i", hv.file);
    parts.push(`[1:v]trim=${s0}:${(s0 + 0.04).toFixed(3)},setpts=PTS-STARTPTS${pageCover},tpad=stop_mode=clone:stop_duration=${hv.dur.toFixed(3)},trim=0:${hv.dur.toFixed(3)}[vh];[${k}:a]loudnorm=I=-15:TP=-1.5:LRA=7,${A},apad,atrim=0:${hv.dur.toFixed(3)}[ah]`);
    order.push("[vh][ah]");
    k++;
  }
  segs.forEach((_, i) => order.push(`[v${i}][a${i}]`));
  if (ov) {
    const e0 = segs[segs.length - 1][1];
    inputs.push("-i", ov.file);
    parts.push(`[1:v]trim=${(e0 - 0.06).toFixed(3)}:${e0},setpts=PTS-STARTPTS${pageCover},tpad=stop_mode=clone:stop_duration=${ov.dur.toFixed(3)},trim=0:${ov.dur.toFixed(3)}[vo];[${k}:a]loudnorm=I=-15:TP=-1.5:LRA=7,${A},adelay=150|150,apad,atrim=0:${ov.dur.toFixed(3)}[ao]`);
    order.push("[vo][ao]");
    k++;
  }
  const cat = order.join("") + `concat=n=${order.length}:v=1:a=1[vc][ac]`;
  let chain = `[vc]scale=${W}:${VIDEO_H},setsar=1[v];[0:v][v]overlay=0:${VIDEO_Y}:shortest=1[b0]`;
  let last = "b0";
  if (hv) { inputs.push("-loop", "1", "-i", hookPng); chain += `;[${last}][${k}:v]overlay=x='if(lt(t,0.22),-${W}*(1-t/0.22)*(1-t/0.22),0)':y=${VIDEO_Y}:enable='lt(t,${hv.dur.toFixed(3)})'[b1]`; last = "b1"; k++; }
  if (ov) { inputs.push("-loop", "1", "-i", outroPng); chain += `;[${last}][${k}:v]overlay=0:${VIDEO_Y}:enable='gte(t,${(all - ov.dur).toFixed(3)})'[b2]`; last = "b2"; k++; }
  chain += `;[${last}]fps=30,format=yuv420p,trim=0:${all.toFixed(3)}[o]`;
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs,
    "-filter_complex", `${parts.join(";")};${cat};${chain}`,
    "-map", "[o]", "-map", "[ac]", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("ffmpeg 失敗");
  spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "0.5", "-i", out, "-frames:v", "1", join(dir, `clip-${name}-cover.png`)]);
  console.log(out, `${all.toFixed(1)} 秒`);
})();
