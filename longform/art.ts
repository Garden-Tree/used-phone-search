/**
 * 立ち絵（longform/assets/chara/。chara.py が PSD から作る・Git に入れない）を読む。video.tsx と render.ts で共有する
 *
 * - tsumugi.png・zundamon.png（口を閉じた絵）と、任意の *-talk.png（口を開けた絵。同じ大きさ・同じ位置）
 * - 大きい絵（高さ 1300px 超）は 1200px に縮めて work/ に置く（コマごとの縮小を軽くする）
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import type { ArtImage, CharaArt } from "./scenes";
import type { Who } from "./script";

const CHARA_DIR = join(__dirname, "assets/chara");
const CHARA_FILE: Record<Who, string> = { つむぎ: "tsumugi", ずんだもん: "zundamon" };

/** 左右を反転して使う立ち絵。ずんだもん（左）は元の絵が左向きなので、反転してつむぎ（右）と向かい合わせる（1/1 ユーザー。素材の readme で改変・加工可） */
const FLIP: Who[] = ["ずんだもん"];

const pngSize = (buf: Buffer) => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) });

export function loadCharaArt(work: string): { art: CharaArt; files: string[] } {
  const art: CharaArt = {};
  const files: string[] = [];
  const load = (name: string, flip: boolean): ArtImage | undefined => {
    const src = join(CHARA_DIR, `${name}.png`);
    if (!existsSync(src)) return undefined;
    let buf = readFileSync(src);
    const shrink = pngSize(buf).h > 1300;
    if (shrink || flip) {
      mkdirSync(work, { recursive: true });
      // 書き出しは並列に動くので、名前に pid を入れて同時書き込みを避ける
      const small = join(work, `chara-${name}-${process.pid}.png`);
      const vf = [...(shrink ? ["scale=-1:1200:flags=lanczos"] : []), ...(flip ? ["hflip"] : [])].join(",");
      const r = spawnSync("ffmpeg", ["-loglevel", "error", "-threads", "1", "-y", "-i", src, "-vf", vf, small]);
      if (r.status !== 0) throw new Error(`立ち絵を変換できませんでした: ${src}`);
      buf = readFileSync(small);
      unlinkSync(small);
    }
    files.push(src);
    return { src: `data:image/png;base64,${buf.toString("base64")}`, ...pngSize(buf) };
  };
  for (const who of Object.keys(CHARA_FILE) as Who[]) {
    const flip = FLIP.includes(who);
    const closed = load(CHARA_FILE[who], flip);
    if (!closed) continue;
    art[who] = { closed, talk: load(`${CHARA_FILE[who]}-talk`, flip) };
    // 母音ごとの口（11/27〜・リップシンク。chara-video-expr.py）
    for (const v of ["a", "i", "u", "e", "o"] as const) {
      const m = load(`${CHARA_FILE[who]}-m-${v}`, flip);
      if (m) (art[who]!.mouth ??= {})[v] = m;
    }
    // 表情違い（11/27〜・chara-video-expr.py。あるものだけ）
    for (const ex of ["surprised", "shock", "wink"] as const) {
      const c = load(`${CHARA_FILE[who]}-${ex}`, flip);
      if (c) (art[who]!.expr ??= {})[ex] = { closed: c, talk: load(`${CHARA_FILE[who]}-${ex}-talk`, flip) };
    }
  }
  return { art, files };
}
