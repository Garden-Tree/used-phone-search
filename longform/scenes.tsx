/**
 * 横動画の1コマ（1920x1080）。frameAt(timeline, t) が t 秒（動画の頭から）のコマを返す。ImageResponse（next/og）で PNG にする
 *
 * 配置（10/29〜。下の LAYOUTS.d1。それまでの配置は LONGFORM_LAYOUT=legacy）:
 *   上   y24〜96     左上に章の帯（番号＋章の名前）・右上に URL
 *   中央 x190〜1730  白いカード（y112〜872。グラフ・表。data.json の scene を描く）
 *   左右 x0〜180 / x1740〜1920  立ち絵（高さ 300px・カードの下にそろえる。longform/assets/chara/ になければ名前の札だけ）。
 *                名前の札は頭から 10 秒だけ
 *   下   y880〜1042  字幕（白い帯・白の文字＋話し手の色の縁・帯の端の色の線は話している人の側・2行まで。帯の下は再生バーの分あける）
 *   最下行なし（データの日付と店の数は説明欄 youtube.txt）
 *   終了画面（最後の章が endScreen のとき）: カードの中に YouTube の終了画面の要素を置く枠（下の END_SCREEN）。最後の 20 秒
 * 色は lib/brandColors.ts だけ（白いカードの上は SITE、紺の地の上は ON_DARK）
 */
import { iconSrc } from "./icons";
import type { CSSProperties, ReactElement, ReactNode } from "react";
import { ON_DARK, SITE } from "@/lib/brandColors";
import { CHAPTER_LEAD, type Who } from "./script";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { BarsScene, BigNumberScene, ChecklistScene, EndScreenScene, GaugesScene, LineupScene, PairsScene, PhotoScene, ScreenScene, TableScene, VersusScene, TrendScene, FlowScene, ProblemsScene, CostsScene, YearsScene, OverlapScene, UntilScene, Timeline, TimelineChapter } from "./types";

export const W = 1920;
export const H = 1080;
export const FPS = 30;

/**
 * 文字の最小（px・1920x1080。10/29 ユーザー指摘「5、6分あたりが文字小さい」「まとめも小さい」）。
 * 本文（見出し・表のセルと見出し行・棒のラベルと値と補足・bigNumber のラベルと値・リストの補足）は MIN_FONT、
 * 脚注（カード下の注記・最下行の日付と出典）は MIN_FOOT。
 * 収まらないときは縮めずに fontProblems が知らせる（render.ts stills・video.tsx が止まる）。data.json の文字を短くして収める
 */
/** 12/31 ユーザー「読ませる文字の最小を大きく」: 34 → 44。写真のクレジットなど読ませない文字は MIN_FOOT のまま */
export const MIN_FONT = 44;
export const MIN_FOOT = 22;

/** fontProblems が中身を調べている間だけ、最小に届かない文字をここにためる */
let probe: string[] | null = null;
const report = (msg: string) => {
  if (probe) probe.push(msg);
};

/**
 * 1行に収まる文字の大きさ（px）。数え方は lib/ogFont.ts の fitFontSize と同じ。
 * min に届かなければ min で描き（はみ出す）、fontProblems に知らせる
 */
function fit(text: string, maxWidth: number, maxSize: number, min = MIN_FONT, what = "文字"): number {
  const need = Math.floor(maxWidth / Math.max(0.1, textEm(text)));
  if (need < min) report(`${what}「${text}」は ${need}px にしないと入らない（最小 ${min}px・幅 ${Math.round(maxWidth)}px）`);
  return Math.max(min, Math.min(maxSize, need));
}

const HEADER = { x: 40, y: 24, h: 72 };

/**
 * 画面の配置（1か所にまとめる）。既定は d1（10/29 ユーザーが案 D1 に決めた）。LONGFORM_LAYOUT=legacy でそれまでの配置（10/21〜10/29 に出した回）
 *
 * - card: 中央の白いカード。scale: カードの中の文字の上限（見出し 48px・表 44px など）に掛ける倍率
 * - art: 立ち絵の枠（絵の高さ imgH で枠の下にそろえる。はみ出た左右は切る）
 * - plate: 立ち絵の下の名前の札（always＝いつも・first10＝頭から NAME_FIRST_SEC 秒だけ）
 * - sub: 字幕の帯（白）。tag＝帯の中の名前の札（always・never）・tagW＝その幅、edge＝白の文字を話し手の色で縁取る太さ（0＝黒の文字）、
 *        edgeSide＝帯の端の色の線を付ける側（left＝いつも左・speaker＝話している人の側。ずんだもんは左・つむぎは右）
 * - footY: 最下行（データの日付と店の数）の y。null なら出さない（説明欄に入れる。video.tsx の youtubeText）
 */
type Layout = {
  card: { x: number; y: number; w: number; h: number; pad: number; scale: number };
  art: { w: number; y: number; h: number; imgH: number; left: number; right: number; bust?: number; /** 右（つむぎ）だけの bust（絵の全身が長く顔が小さいので寄せる。11/27） */ bustRight?: number; /** 右だけ絵を上へずらす px（顔を枠の中ほどに） */ topRight?: number; /** 右だけ絵を枠の中で横へずらす px（負で左。11/27 ユーザー「少し左に」） */ dxRight?: number };
  /** 立ち絵がないときの枠（名前の札だけ） */
  slot: { y: number; w: number; h: number; left: number; right: number };
  plate: { w: number; font: number; show: "always" | "first10" };
  sub: { x: number; y: number; w: number; h: number; tag: "always" | "never"; tagW: number; padX: number; gap: number; font: number; lineHeight: number; edge: number; edgeSide: "left" | "speaker" };
  footY: number | null;
  /** カードの脚注（note）を出すか（d2 は出さない。出典は説明欄） */
  notes?: boolean;
  /** 章の帯の x（なければ 40） */
  headerX?: number;
};
const LAYOUTS: Record<string, Layout> = {
  /** 10/29 までの配置。立ち絵の枠: 画面の端からカードの手前まで（左 x0〜280・右 x1640〜1920）・絵の高さ 560px。字幕 50px の黒い文字・帯の中に名前の札・最下行あり */
  legacy: {
    card: { x: 290, y: 116, w: 1340, h: 676, pad: 52, scale: 1 },
    art: { w: 280, y: 116, h: 676, imgH: 560, left: 0, right: W - 280 },
    slot: { y: 116, w: 226, h: 676, left: 40, right: W - 40 - 226 },
    plate: { w: 198, font: 34, show: "always" },
    sub: { x: 40, y: 812, w: W - 80, h: 200, tag: "always", tagW: 210, padX: 36, gap: 30, font: 50, lineHeight: 1.4, edge: 0, edgeSide: "left" },
    footY: 1024,
  },
  /**
   * 10/29〜（案 D1）: 立ち絵を小さく（高さ 300px）・カードを広く 1540x760（文字の上限 1.15 倍）・字幕 60px（白の文字＋話し手の色の縁 6px）。
   * 帯の中の名前の札は出さない・立ち絵の下の札は頭から 10 秒だけ・最下行なし。帯の下は 38px あける（YouTube の再生バー）
   */
  d1: {
    card: { x: 190, y: 112, w: 1540, h: 760, pad: 48, scale: 1.15 },
    art: { w: 180, y: 112, h: 760, imgH: 300, left: 0, right: W - 180 },
    slot: { y: 112, w: 170, h: 760, left: 10, right: W - 180 },
    plate: { w: 172, font: 26, show: "first10" },
    sub: { x: 40, y: 880, w: W - 80, h: 162, tag: "never", tagW: 200, padX: 36, gap: 20, font: 60, lineHeight: 1.18, edge: 6, edgeSide: "speaker" },
    footY: null,
  },
  /**
   * 11/23〜（d2・ユーザーの指示）: 立ち絵を字幕の左右（画面の下の角）に下げてバストアップに、字幕の帯をその分短く、カードを左右いっぱい 1888x782（余白 16px）。
   * 脚注は出さない・カードの文字の上限 1.3 倍・字幕 62px・帯の下 14px（YouTube の再生バーは一時停止中だけ重なる）。
   * 立ち絵（高さ 236px）はカードの下の角に 重なる（カードの余白 48px の中・立ち絵はカードの上に描く）。字幕は 58px
   */
  d2: {
    card: { x: 16, y: 104, w: W - 32, h: 782, pad: 44, scale: 1.5 },
    // bust: 絵の上から何割を枠に入れるか（顔〜胸のバストアップ）
    // 11/27 ユーザー: つむぎの顔をずんだもんと同じくらいに（bustRight）・少し左へ（右の余白を詰める）
    art: { w: 200, y: 1066 - 200, h: 200, imgH: 200, left: 4, right: W - 204, bust: 0.5, bustRight: 0.34, topRight: -30, dxRight: -22 },
    slot: { y: 1066 - 200, w: 190, h: 200, left: 9, right: W - 199 },
    plate: { w: 172, font: 26, show: "first10" },
    sub: { x: 212, y: 898, w: W - 424, h: 168, tag: "never", tagW: 200, padX: 28, gap: 20, font: 62, lineHeight: 1.15, edge: 6, edgeSide: "speaker" },
    footY: null,
    notes: false,
    headerX: 16,
  },
};
export const LAYOUT_NAME = process.env.LONGFORM_LAYOUT && LAYOUTS[process.env.LONGFORM_LAYOUT] ? process.env.LONGFORM_LAYOUT : "d2";
const L = LAYOUTS[LAYOUT_NAME];
const CARD = L.card;
const SLOT = L.slot;
const SUB = L.sub;
const FOOT_Y = L.footY;
/** カードの中の文字の上限（px）。legacy では元の値のまま */
const cap = (px: number) => Math.round(px * CARD.scale);

/**
 * 終了画面（YouTube Studio の「終了画面」で要素を重ねる場所。画面の座標・1920x1080）。
 * YouTube の決まり（support.google.com/youtube/answer/6388789・10/25 確認）: 動画の最後の 5〜20 秒・動画は 25 秒以上・
 * 16:9 なら要素は4つまで・位置はプレーヤーの上でドラッグ（グリッドに合わせられる）。要素の大きさの決まりは書かれていない。
 * ここでは「動画2枠（16:9）＋チャンネル登録（丸）」を横一列に置く。字幕と章の帯には重ねない（立ち絵には重なる。要素が出ている間は隠れる）。
 * 大きさは Studio が実際に置く要素に合わせる（10/25 に6本目の本番で測った値: 動画は幅 32.5%＝624px・16:9、登録は約 296px 四方）。
 * 5・6本目は動画 600px と登録 132px の枠をカードの中に描いていたため、Studio の要素が収まらず、2本目の動画と登録が重なって下にずらすしかなかった
 */
const ES_VIDEO_W = 624;
const ES_VIDEO_H = 351;
const ES_SUB = 296;
const ES_GAP = 20;
const ES_LEFT = Math.round((W - (ES_VIDEO_W * 2 + ES_GAP + 40 + ES_SUB)) / 2);
export const END_SCREEN = {
  /** 終了画面の長さ（秒。YouTube の上限）。最後の章の絵が出てから動画の終わりまでをこの秒数にする（足りなければ最後に BGM だけの間を足す） */
  sec: 20,
  videos: [
    { x: ES_LEFT, y: 300, w: ES_VIDEO_W, h: ES_VIDEO_H },
    { x: ES_LEFT + ES_VIDEO_W + ES_GAP, y: 300, w: ES_VIDEO_W, h: ES_VIDEO_H },
  ],
  subscribe: { x: ES_LEFT + ES_VIDEO_W * 2 + ES_GAP + 40, y: 300 + Math.round((ES_VIDEO_H - ES_SUB) / 2), size: ES_SUB },
} as const;

/** 最後の台詞のあとに残す秒（BGM が下がりきる） */
export const TAIL = 1.5;
/** 最後の章が終了画面か */
export const hasEndScreen = (tl: Timeline) => tl.chapters[tl.chapters.length - 1]?.scene.type === "endScreen";
/**
 * 最後の台詞のあとに残す秒。終了画面があるときは、終了画面の章の絵が出てから動画の終わりまでが END_SCREEN.sec になるよう伸ばす
 * （台詞が 20 秒より長いと伸ばさない。timeline.ts が警告する）
 */
export function tailOf(tl: Timeline): number {
  if (!hasEndScreen(tl)) return TAIL;
  const last = tl.chapters[tl.chapters.length - 1];
  return Math.max(TAIL, Math.round((END_SCREEN.sec - (tl.total - chapterShownAt(last))) * 1000) / 1000);
}
/** 終了画面を置く秒（動画の頭から。start〜end）。終了画面がなければ null */
export function endScreenWindow(tl: Timeline): { start: number; end: number } | null {
  if (!hasEndScreen(tl)) return null;
  const end = tl.total + tailOf(tl);
  return { start: Math.max(0, end - END_SCREEN.sec), end };
}

/** 字幕の文字の幅（px）と1行に入れる量（em。太字の英数字の幅の揺れを見込んで 0.95）。帯の中の名前の札がなければ、端の色の線 14px を引く */
const SUB_TEXT_W = SUB.tag === "always" ? SUB.w - SUB.tagW - SUB.padX * 2 - SUB.gap : SUB.w - SUB.padX * 2 - 14;
export const SUB_LINE_EM = (SUB_TEXT_W / SUB.font) * 0.95;
/** 名前の札（first10）を出しておく秒 */
const NAME_FIRST_SEC = 10;
/** 名前の札は最後の 0.6 秒でフェードして消える（11/23 ユーザー）。0〜1 を 0.05 刻みで */
const NAME_FADE = 0.6;
export function plateOpacity(t: number): number {
  if (L.plate.show === "always" || t <= NAME_FIRST_SEC - NAME_FADE) return 1;
  if (t >= NAME_FIRST_SEC) return 0;
  const x = (t - (NAME_FIRST_SEC - NAME_FADE)) / NAME_FADE;
  return Math.round((1 - easeOut(x)) * 20) / 20;
}
/** フェードの間に PNG にする秒（毎コマ） */
export const plateFadePoints = (): number[] => Array.from({ length: Math.round(NAME_FADE * FPS) + 1 }, (_, j) => NAME_FIRST_SEC - NAME_FADE + j / FPS);

/** 名前の中の空白（「13 mini」）の目印。折り返しの場所を探すときに、語の間の空白と区別する。画面に出す前に普通の空白へ戻す */
const NAME_SPACE = "\u00a0";
/**
 * 行の途中で切らない名前（12/24 ユーザー: 「13 mini」「Apple Intelligence」を分けない）。
 * 字幕は「、」も空白にするので、「英数字の間の空白ぜんぶ」ではなく、続く語（mini・Pro など）か前に付く語（iPhone・Galaxy など）で見分ける
 */
const NAME = /(?:(?:iPhone|iPad|Pixel|Galaxy|Xperia|AQUOS|OPPO|Xiaomi|Redmi|MacBook|Surface|AirPods|Apple) )?(?:SE ?)?第[0-9]+世代|(?:iPhone|iPad|Pixel|Galaxy|Xperia|AQUOS|OPPO|Xiaomi|Redmi|MacBook|Surface|AirPods|Apple) [A-Za-z0-9]+(?: (?:mini|Pro|Max|Plus|Air|Ultra|FE)(?![A-Za-z]))*|[A-Za-z0-9]+(?: (?:mini|Pro|Max|Plus|Air|Ultra|FE|Lite)(?![A-Za-z]))+/y;

/** 太字の目安幅（lib/ogFont.ts の fitFontSize と同じ数え方）: 漢字・かな 1em、英数字 0.6em、空白 0.3em */
export const textEm = (s: string) => Array.from(s).reduce((w, c) => w + (c === " " || c === NAME_SPACE ? 0.3 : c.charCodeAt(0) > 0x2e80 ? 1 : 0.6), 0);

/**
 * 字幕を行に分ける。英数字のつながり（iPhone・13 Pro の各語・1.5万円・2,538件）とカタカナの語は切らず、
 * 句読点・閉じかっこ・小さい字・長音は行頭に来ないよう前に、開きかっこは後ろにつける
 */
export function wrapSubtitle(text: string, lineEm = SUB_LINE_EM): string[] {
  // 名前を切らないと行数が増えるときだけ、名前の中でも切る
  const kept = wrapLines(text, lineEm, true);
  const plain = wrapLines(text, lineEm, false);
  return kept.length > plain.length ? plain : kept;
}

function wrapLines(text: string, lineEm: number, keepNames: boolean): string[] {
  const chars = Array.from(text);
  const tokens: string[] = [];
  const isWord = (c: string) => /[A-Za-z0-9.,%+\-−'’]/.test(c);
  const isKatakana = (c: string) => /[ァ-ヶー]/.test(c);
  const UNIT = "万円件店台個回日年%";
  const NO_HEAD = "。、！？」』）】,.!?ぁぃぅぇぉっゃゅょゎァィゥェォッャュョーヶ〜…・：";
  const OPEN = "「『（【";
  let pending = "";
  const nameAt = (i: number): string => {
    if (!keepNames || (i > 0 && /[A-Za-z0-9]/.test(chars[i - 1]))) return "";
    NAME.lastIndex = chars.slice(0, i).join("").length;
    return NAME.exec(text)?.[0] ?? "";
  };
  const show = (x: string) => x.replaceAll(NAME_SPACE, " ").trim();
  for (let i = 0; i < chars.length; ) {
    const name = nameAt(i);
    let tok = name ? name.replaceAll(" ", NAME_SPACE) : chars[i];
    i += name ? Array.from(name).length : 1;
    if (name) {
      // 名前はひとまとまり（単位は付かない）
    } else if (isWord(tok)) {
      while (i < chars.length && isWord(chars[i])) tok += chars[i++];
      for (let k = 0; k < 2 && i < chars.length && UNIT.includes(chars[i]); k++) tok += chars[i++];
    } else if (isKatakana(tok)) {
      // カタカナの語（ソフマップ・バッテリー）も切らない
      while (i < chars.length && isKatakana(chars[i])) tok += chars[i++];
    }
    if (OPEN.includes(tok)) {
      pending += tok;
      continue;
    }
    tok = pending + tok;
    pending = "";
    if (tokens.length && NO_HEAD.includes(tok[0])) tokens[tokens.length - 1] += tok;
    else tokens.push(tok);
  }
  if (pending) tokens.push(pending);
  const run = (back: boolean): string[] => {
    const out: string[] = [];
    let cur = "";
    for (const tok of tokens) {
      if (cur && textEm(cur + tok) > lineEm) {
        // 語の途中で折れないよう、直近のスペース（字幕は「、。」の代わりにスペース区切り・12/15）で切れるなら、そこから次の行へ
        const sp = cur.trimEnd().lastIndexOf(" ");
        if (back && sp > 0 && textEm(cur.slice(sp)) <= lineEm * 0.5) {
          out.push(cur.slice(0, sp).trim());
          cur = cur.slice(sp).trimStart() + tok;
        } else {
          out.push(cur.trim());
          cur = tok.trimStart();
        }
      } else cur += tok;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  };
  // スペースで切ると行数が増えるときは、いつもの折り返しにする（3行にはみ出さない・12/15 ユーザー）
  const plain = run(false);
  const lines = run(true).length > plain.length ? plain : run(true);
  if (lines.length !== 2) return lines.map(show);
  // 2行のときは、句読点の後ろで切れるならそこで切る（真ん中にいちばん近いところ）。語の途中で折れた見た目を減らす
  const total = textEm(text);
  let best = -1;
  let bestGap = Infinity;
  let acc = "";
  for (let i = 0; i < tokens.length - 1; i++) {
    acc += tokens[i];
    if (!/[、。！？」 ]$/.test(acc)) continue;
    if (/」$/.test(acc) && /^[ぁ-ん]/.test(tokens[i + 1])) continue; // 「…」の後ろの助詞（を・と）を行頭に出さない（12/28）
    const a = textEm(acc.trim());
    if (a > lineEm || total - a > lineEm) continue;
    if (Math.abs(total / 2 - a) < bestGap) {
      bestGap = Math.abs(total / 2 - a);
      best = i;
    }
  }
  if (best < 0) best = phraseBreak(tokens, lineEm);
  if (best < 0) return lines.map(show);
  return [show(tokens.slice(0, best + 1).join("")), show(tokens.slice(best + 1).join(""))];
}

const WORDS = new Intl.Segmenter("ja", { granularity: "word" });
/**
 * 空白や句読点で切れない2行の字幕を、文節の頭で切る（12/28〜。「もらえないか／ら」「やり直／すこと」を防ぐ）。
 * 語の切れ目で、前がひらがな・次がひらがな以外のところのうち、真ん中にいちばん近い token の番号。なければ -1
 */
function phraseBreak(tokens: string[], lineEm: number): number {
  const text = tokens.join("");
  const heads = new Set(Array.from(WORDS.segment(text), (w) => w.index));
  const total = textEm(text);
  let best = -1;
  let gap = Infinity;
  let acc = "";
  for (let i = 0; i < tokens.length - 1; i++) {
    acc += tokens[i];
    if (!heads.has(acc.length) || !/[ぁ-ん 、。！？]$/.test(acc) || /^[ぁ-ん 」]/.test(tokens[i + 1])) continue;
    const a = textEm(acc.trim());
    if (a > lineEm || textEm(tokens.slice(i + 1).join("").trim()) > lineEm) continue;
    if (Math.abs(total / 2 - a) < gap) {
      gap = Math.abs(total / 2 - a);
      best = i;
    }
  }
  return best;
}

const C = {
  bg: SITE.brand900,
  bar: SITE.brand800,
  white: ON_DARK.white,
  onDarkSub: ON_DARK.sub,
  url: ON_DARK.safe,
  ink: SITE.ink,
  sub: SITE.inkSub,
  red: SITE.price,
  rowAlt: SITE.ground,
  line: SITE.line,
  /** 棒（白の上で brand-600） */
  barFill: SITE.brand600,
  track: SITE.lineSoft,
};

/** 話し手の色（白い文字を載せる。つむぎ inspect-700 5.02・ずんだもん safe 5.47） */
export const SPEAKER_COLOR: Record<Who, string> = { つむぎ: SITE.inspect700, ずんだもん: SITE.safe };
const SPEAKER_NAME: Record<Who, string> = { つむぎ: "春日部つむぎ", ずんだもん: "ずんだもん" };

const row: CSSProperties = { display: "flex", flexDirection: "row", alignItems: "center" };
const col: CSSProperties = { display: "flex", flexDirection: "column" };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
/** 項目が出る進み具合（0〜1）。0.4 秒で出きる */
const shown = (reveal: Record<string, number>, key: string, t: number) => ease((t - (reveal[key] ?? 0)) / 0.4);
/** focus（12/21 試験・12/28 修正）: 実際に出た時刻が自分より後の行があるときだけ薄くする。
 *  言及（shake）や蛍光ペン（marks）で触れられた行は薄いままにせず 1 に戻す。
 *  全部出たら focusEnd（timeline.ts・最後の行の 2.5 秒後）で全行を濃く戻す（12/24 ユーザー） */
const focusOpacity = (on: boolean | undefined, n: number, reveal: Record<string, number>, t: number, i: number, s?: object) => {
  if (!on) return 1;
  if (s && isMarked(s, `item:${i}`, t)) return 1;
  const raw = (s as { revealRaw?: Record<string, number> } | undefined)?.revealRaw ?? reveal;
  const o = focusDim(on, n, reveal, t, i, raw);
  return raw.focusEnd === undefined ? o : o + (1 - o) * shown(raw, "focusEnd", t);
};
const focusDim = (on: boolean | undefined, n: number, reveal: Record<string, number>, t: number, i: number, raw: Record<string, number> = reveal) => {
  if (!on) return 1;
  const ri = raw[`item:${i}`] ?? 0;
  const later: number[] = [];
  for (let j = 0; j < n; j++) {
    if (j === i || shown(reveal, `item:${j}`, t) <= 0) continue;
    const rj = raw[`item:${j}`] ?? 0;
    if (rj > ri + 0.25) later.push(j);
  }
  if (!later.length) return 1;
  if (later.length >= 2) return 0.4;
  return 1 - 0.6 * shown(reveal, `item:${later[0]}`, t);
};
/** 集中線（11/27〜）: burst の秒から BURST_SEC 秒だけ出す */
export const BURST_SEC = 1.2;
export const burstOn = (reveal: Record<string, number>, local: number) => reveal.burst !== undefined && local >= reveal.burst && local < reveal.burst + BURST_SEC;
let burstSvg = "";
/** カードの大きさの集中線（端から中へ細くなる線・真ん中は空ける）。一度だけ作る */
function burstImage(w: number, h: number): string {
  if (burstSvg) return burstSvg;
  const cx = w / 2, cy = h / 2, N = 72;
  const R = Math.hypot(w, h) / 2 + 10;
  let paths = "";
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + rnd() * 0.05;
    const inner = 0.84 + rnd() * 0.1; // 中ほどの空き（楕円）。文字にかからないよう端の帯だけ
    const ix = cx + Math.cos(a) * (w / 2) * inner, iy = cy + Math.sin(a) * (h / 2) * inner;
    const da = 0.012 + rnd() * 0.018;
    const ox1 = cx + Math.cos(a - da) * R, oy1 = cy + Math.sin(a - da) * R;
    const ox2 = cx + Math.cos(a + da) * R, oy2 = cy + Math.sin(a + da) * R;
    paths += `<path d="M${ix.toFixed(1)},${iy.toFixed(1)} L${ox1.toFixed(1)},${oy1.toFixed(1)} L${ox2.toFixed(1)},${oy2.toFixed(1)} Z"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g fill="#1b1d4a" fill-opacity="0.7">${paths}</g></svg>`;
  burstSvg = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  return burstSvg;
}
/** 蛍光ペン（11/27〜）: 台詞の頭で項目に触れた台詞の間、その行に薄い黄色を敷く（timeline.ts の resolveMarks） */
export const MARK_SEC = 1.8;
const MARK_BG = "#FFF1A8";
export function markedKeys(scene: { marks?: Record<string, [number, number][]> }, local: number): string[] {
  return Object.entries(scene.marks ?? {}).filter(([, rs]) => rs.some(([a, b]) => local >= a && local < b)).map(([k]) => k).sort();
}
const isMarked = (scene: object, key: string, t: number) => markedKeys(scene as { marks?: Record<string, [number, number][]> }, t).includes(key);
/** 章の切り替え（11/27〜）: カードが右から SLIDE_PX 寄ってくる（SLIDE_F コマ・ease-out） */
export const SLIDE_F = 10;
const SLIDE_PX = 90;
export function slideFrame(ch: TimelineChapter, t: number): number | undefined {
  if (ch.index <= 1) return undefined;
  const f = Math.floor((t - chapterShownAt(ch)) * FPS + 1e-6);
  return f >= 0 && f < SLIDE_F ? f : undefined;
}
/** 表の金額を 0 から数え上げる（横棒と同じ伸び方。「145,900円（セール）」の頭の数字だけ） */
function countUp(v: string, g: number): string {
  if (g >= 1) return v;
  const m = v.match(/^([0-9]{1,3}(?:,[0-9]{3})+)(.*)$/);
  if (!m) return v;
  return `${Math.round(Number(m[1].replace(/,/g, "")) * g).toLocaleString("ja-JP")}${m[2]}`;
}

/** 写真の図解の寄り（11/27〜）: 最後に出た zoom つきの丸の、出てからのコマ（ZOOM_F まで。過ぎたら ZOOM_F） */
export const ZOOM_F = 18;
export function noteZoom(scene: PhotoScene, reveal: Record<string, number>, t: number, cur: number): { n: PhotoNote; f: number } | null {
  let best: { n: PhotoNote; at: number } | null = null;
  (scene.notes ?? []).forEach((n, i) => {
    const at = reveal[`note:${i}`];
    if (n.zoom && (n.img ?? 0) === cur && at !== undefined && t >= at && (!best || at >= best.at)) best = { n, at };
  });
  if (!best) return null;
  const b = best as { n: PhotoNote; at: number };
  return { n: b.n, f: Math.min(ZOOM_F, Math.floor((t - b.at) * FPS + 1e-6)) };
}
type PhotoNote = NonNullable<PhotoScene["notes"]>[number];

/** 矢印の絵（11/27〜）。satori は透明な枠線の三角を描けないので SVG で。dir: "both"＝＜ーー＞・"left"＝←ーー */
function arrowSvg(w: number, h: number, dir: "both" | "left", color: string): string {
  const y = h / 2, t = Math.max(6, Math.round(h * 0.22)), ah = Math.min(h * 0.9, w * 0.4);
  const head = (x: number, sgn: number) => `M${x},${y} L${x + sgn * ah},${y - h / 2} L${x + sgn * ah},${y + h / 2} Z`;
  const x0 = dir === "both" ? ah - 1 : ah - 1, x1 = dir === "both" ? w - ah + 1 : w;
  const body = `<rect x="${x0}" y="${y - t / 2}" width="${Math.max(0, x1 - x0)}" height="${t}" fill="${color}"/>`;
  const heads = dir === "both" ? `<path d="${head(0, 1)} ${head(w, -1)}" fill="${color}"/>` : `<path d="${head(0, 1)}" fill="${color}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${heads}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** 数字の絵の中心のずれ（Noto Sans JP 900・em）。測った値で、丸の真ん中に数字が来るように戻す（12/31 ユーザー「左下に寄っている」） */
const DIGIT_DX = [0, 0, 0.015, 0.02, 0.005, 0.02, 0.005, 0, 0.005, 0.01];
const DIGIT_UP = 0.067;
function Digit({ n, fs }: { n: number; fs: number }) {
  return <div style={{ display: "flex", fontSize: fs, lineHeight: 1, fontWeight: 900, transform: `translate(${((DIGIT_DX[n] ?? 0) * fs).toFixed(1)}px, ${(-DIGIT_UP * fs).toFixed(1)}px)` }}>{String(n)}</div>;
}
/** 図の絵（12/31〜）。丸い下地つき */
function IconDot({ name, size, tone = "blue" }: { name: string; size: number; tone?: "red" | "green" | "blue" }) {
  const fg = tone === "red" ? C.red : tone === "green" ? SITE.safe : C.barFill;
  const bg = tone === "red" ? "#FEE9E7" : tone === "green" ? "#E3F4F1" : "#EAE9FE";
  const s = Math.round(size * 0.6);
  return (
    <div style={{ display: "flex", width: size, height: size, borderRadius: 999, background: bg, alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={iconSrc(name, s, fg, 2.2)} width={s} height={s} style={{ width: s, height: s }} />
    </div>
  );
}
type IconPoint = NonNullable<PhotoScene["points"]>[number];
const isIconPoint = (p: IconPoint) => !!(p.icon || p.num || p.mark || p.badge || p.chips);
const toneColor = (tone?: "red" | "green" | "blue") => (tone === "green" ? SITE.safe : tone === "blue" ? C.barFill : C.red);
/** 写真の横の「図の行」（12/31〜）: 丸番号／アイコン・単語・印やバッジ。文字の大きさは行でそろえる */
function IconRows({ s, t, reveal, w, h }: { s: PhotoScene; t: number; reveal: Record<string, number>; w: number; h: number }) {
  const ps = s.points ?? [];
  // 続けて並んだ緑の札は、1行に入るだけ横に詰める（1/1・ユーザー「まだ横に入れられる」）。札は元の行（item:i）の台詞で1つずつ出る
  const CHIP = cap(46), CHIP_GAP = 18, CHIP_PAD = 26;
  const chipW = (c: string) => Math.ceil(textEm(c) * CHIP) + CHIP_PAD * 2;
  const packed = new Map<number, { c: string; i: number }[]>();
  const skip = new Set<number>();
  ps.forEach((p, i) => {
    if (!p.chips || !ps[i + 1]?.chips || (i && ps[i - 1].chips)) return;
    let end = i;
    while (ps[end]?.chips) end++;
    const lines: { c: string; i: number }[][] = [[]];
    let used = 0;
    for (let j = i; j < end; j++) for (const c of ps[j].chips!) {
      if (used && used + CHIP_GAP + chipW(c) > w) { lines.push([]); used = 0; }
      used += (used ? CHIP_GAP : 0) + chipW(c);
      lines[lines.length - 1].push({ c, i: j });
    }
    for (let j = i; j < end; j++) { if (j - i < lines.length) packed.set(j, lines[j - i]); else skip.add(j); }
  });
  const rowH = Math.min(cap(200), Math.floor(h / (ps.length - skip.size)));
  const dot = Math.min(cap(82), Math.floor(rowH * 0.6));
  const mk = Math.min(cap(76), Math.floor(rowH * 0.5));
  const badgeFs = Math.min(cap(50), Math.floor(rowH * 0.42));
  const badgeW = (p: IconPoint) => (p.badge ? Math.ceil(textEm(p.badge) * badgeFs) + 60 : 0);
  const leftW = (p: IconPoint) => (p.num ? dot + 24 : 0) + (p.icon ? dot + 28 : 0);
  const rightW = (p: IconPoint) => (p.mark ? mk + 44 : 0) + (p.badge ? badgeW(p) + 28 : 0);
  const fs = Math.min(...ps.filter((p) => !p.chips).map((p) => fit(p.text, w - leftW(p) - rightW(p), Math.min(cap(76), Math.floor(rowH * 0.52)), MIN_FONT, "図の行")));
  return (
    <div style={{ ...col, width: w }}>
      {ps.map((p, i) => {
        if (skip.has(i)) return null;
        const line = packed.get(i);
        if (line) return (
          <div key={i} style={{ ...row, width: w, height: rowH, gap: CHIP_GAP }}>
            {line.map((x, j) => (
              <div key={j} style={{ ...row, height: Math.round(CHIP * 1.9), padding: `0 ${CHIP_PAD}px`, borderRadius: 999, background: SITE.safe, color: C.white, fontSize: CHIP, fontWeight: 900, lineHeight: 1, whiteSpace: "nowrap", opacity: shown(reveal, `item:${x.i}`, t), ...bump(s, `item:${x.i}`) }}>
                <div style={{ display: "flex", marginTop: -Math.round(CHIP * 0.08) }}>{x.c}</div>
              </div>
            ))}
          </div>
        );
        const k = (s as { pulse?: Record<string, number> }).pulse?.[`item:${i}`];
        const pop = k === undefined ? 1 : 1 + 0.35 * (1 - Math.min(1, k / 8));
        const chipFs = p.chips ? Math.min(cap(46), Math.floor((w - p.chips.length * 104) / Math.max(1, p.chips.reduce((a, c) => a + textEm(c), 0)))) : 0;
        return (
          <div key={i} style={{ ...row, width: w, height: rowH, opacity: shown(reveal, `item:${i}`, t), borderTop: i ? `2px solid ${C.line}` : "none", ...bump(s, `item:${i}`) }}>
            {p.chips ? (
              <div style={{ ...row, width: w, gap: 24 }}>
                {p.chips.map((c, j) => (
                  <div key={j} style={{ ...row, height: Math.round(chipFs * 1.9), padding: "0 34px", borderRadius: 999, background: SITE.safe, color: C.white, fontSize: chipFs, fontWeight: 900, lineHeight: 1, whiteSpace: "nowrap" }}>
                    <div style={{ display: "flex", marginTop: -Math.round(chipFs * 0.08) }}>{c}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ ...row, width: w, justifyContent: "space-between" }}>
                <div style={{ ...row }}>
                  {p.num ? <div style={{ display: "flex", width: dot, height: dot, marginRight: 24, borderRadius: 999, background: C.red, color: C.white, alignItems: "center", justifyContent: "center", transform: `scale(${pop})` }}><Digit n={p.num} fs={Math.round(dot * 0.62)} /></div> : null}
                  {p.icon ? <div style={{ display: "flex", marginRight: 28 }}><IconDot name={p.icon} size={dot} /></div> : null}
                  <div style={{ display: "flex", fontSize: fs, fontWeight: 900, color: C.ink, lineHeight: 1.1, whiteSpace: "nowrap" }}>{p.text}</div>
                </div>
                <div style={{ ...row }}>
                  {p.badge ? <div style={{ display: "flex", height: Math.round(badgeFs * 1.65), padding: "0 30px", borderRadius: 14, background: toneColor(p.tone), color: C.white, fontSize: badgeFs, fontWeight: 900, lineHeight: 1, alignItems: "center", whiteSpace: "nowrap", transform: `scale(${pop})` }}><div style={{ display: "flex", marginTop: -Math.round(badgeFs * 0.1) }}>{p.badge}</div></div> : null}
                  {p.mark ? <div style={{ display: "flex", marginLeft: 20, marginRight: 24 }}><Mark v={p.mark} size={mk} pop={pop} /></div> : null}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** 表のセルの ○・× を色つきの丸に（11/27〜） */
function Mark({ v, size, pop = 1 }: { v: string; size: number; pop?: number }) {
  const ok = v === "○" || v === "◯" || v === "✓";
  const warn = v === "△";
  const bg = ok ? SITE.safe : warn ? "#D97706" : C.red;
  const ch = ok ? "check" : warn ? "triangle" : "x";
  const g = Math.round(size * (warn ? 0.52 : 0.64));
  // 「◯」は丸の形で出す（12/31 ユーザー「◯とか✕とか使って」）。○・✓ は今までどおり ✓
  if (v === "◯") {
    const r = Math.round(size * 0.54), b = Math.max(4, Math.round(size * 0.11));
    return <div style={{ display: "flex", width: size, height: size, borderRadius: 999, background: bg, alignItems: "center", justifyContent: "center", transform: `scale(${pop})` }}><div style={{ display: "flex", width: r, height: r, borderRadius: 999, border: `${b}px solid ${C.white}` }} /></div>;
  }
  return (
    <div style={{ display: "flex", width: size, height: size, borderRadius: 999, background: bg, alignItems: "center", justifyContent: "center", transform: `scale(${pop})` }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={iconSrc(ch, g, C.white, warn ? 3 : 3.6)} width={g} height={g} style={{ width: g, height: g, marginTop: warn ? -Math.round(size * 0.05) : 0 }} />
    </div>
  );
}

/** ポップ（11/27 動きの見本）: 0 から peak まで 0.12 秒で膨らみ、0.35 秒で 1 に戻る。出る前は 0（見えない）、出たあとは 1 */
const popScale = (u: number, peak = 1.18) => (u < 0 ? 1 : u < 0.12 ? 0.6 + (peak - 0.6) * easeOut(u / 0.12) : u < 0.47 ? peak - (peak - 1) * easeOut((u - 0.12) / 0.35) : 1);

/**
 * 揺れ（11/23〜・ユーザーの指示）: 項目が出た・字幕が切り替わった・話し始めた瞬間に、短く揺らす。
 * 出来事から BURST コマ（約 0.27 秒）の間だけ。video.tsx は出来事の 0・2・4・6・8 コマ後を PNG にする
 */
const BURST = 8;
// 11/23 ユーザー「イージングを入れて・控えめに」: 左右に揺らすのをやめ、少し下から浮き上がって止まる（ease-out cubic）。
// 0・1・2・4・6・8 コマ後を PNG にする（8 で止まる）
export const ANIM_STEPS = [1, 2, 3, 4, 5, 6, 7, 8]; // 毎コマ（ガクガクしないように。11/23）
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
/** 出来事から k コマ目の位置（px）。a から 0 へ ease-out で戻る */
const settle = (k: number, a: number) => Math.round(a * (1 - easeOut(Math.min(1, k / BURST))) * 10) / 10;
const ITEM_Y = 22; // 12/22: 6→22（ふわっと下から）
const SUB_Y = 6; // 字幕は文字だけ動かす。白い帯と上辺の線は動かさない（12/22 ユーザー）
const SPK_UP = -6;
/** 横棒が左から伸びる長さ（コマ。約 0.6 秒・ease-out。値の数字も 0 から数え上がる。11/23） */
const GROW = 18;
/** 横棒が伸びている間に PNG にするコマ（出てから 2・4…18 コマ後） */
export function growPoints(tl: Timeline): number[] {
  const out: number[] = [];
  for (const ch of tl.chapters) {
    if (ch.scene.type === "endScreen") {
      const start = chapterShownAt(ch);
      for (let k = 0; k <= 200; k++) out.push(start + k * 0.1);
      continue;
    }
    if (ch.scene.type !== "bars" && ch.scene.type !== "table" && ch.scene.type !== "gauges" && ch.scene.type !== "costs" && ch.scene.type !== "overlap" && ch.scene.type !== "until" && ch.scene.type !== "flow") continue;
    for (const [k, r] of Object.entries(ch.scene.reveal)) {
      if (!k.startsWith("item:")) continue;
      const base = r > 0 ? ch.start + r : chapterShownAt(ch);
      for (let j = 1; j <= GROW; j++) out.push(base + j / FPS);
    }
  }
  return out;
}
/** 台詞が項目に触れたときの震え（px・コマごと。だんだん小さく） */
const SHAKE_X = [4, -3, -3, 2, 2, -1, -1, 0];
/** 声の大きさ1段あたりに立ち絵を上げる px（11/23・声の波形で揺らす。控えめに 2px） */
const LEVEL_Y = 2;
const bump = (scene: object, key: string): CSSProperties => {
  const s = scene as { pulse?: Record<string, number>; shake?: Record<string, number> };
  const k = s.pulse?.[key];
  if (k !== undefined) return { transform: `translateY(${settle(k, ITEM_Y)}px)` };
  const j = s.shake?.[key];
  return j === undefined ? {} : { transform: `translateX(${SHAKE_X[j]}px)` };
};
/** t 秒の揺れ: 揺らす項目（キー → 何コマ目）・字幕・話し手（何コマ目か。なければ undefined） */
export function animAt(tl: Timeline, t: number): { items: Record<string, number>; shake: Record<string, number>; grow: Record<string, number>; sub?: number; spk?: number } {
  const { ch, line, page } = stateAt(tl, t);
  const ph = (e: number) => {
    const k = Math.floor((t - e) * FPS + 1e-6);
    return k >= 0 && k < BURST ? k : undefined;
  };
  const items: Record<string, number> = {};
  for (const [k, r] of Object.entries(ch.scene.reveal)) {
    if (r <= 0) continue;
    const p = ph(ch.start + r);
    if (p !== undefined) items[k] = p;
  }
  const shake: Record<string, number> = {};
  for (const [k, ts] of Object.entries(ch.scene.mention ?? {})) {
    for (const m of ts) {
      const p = ph(ch.start + m);
      if (p !== undefined && items[k] === undefined) shake[k] = p;
    }
  }
  const grow: Record<string, number> = {};
  if (ch.scene.type === "bars" || ch.scene.type === "pairs" || ch.scene.type === "table" || ch.scene.type === "gauges" || ch.scene.type === "costs" || ch.scene.type === "overlap" || ch.scene.type === "until" || ch.scene.type === "flow") {
    for (const [k, r] of Object.entries(ch.scene.reveal)) {
      if (!k.startsWith("item:")) continue;
      const base = r > 0 ? ch.start + r : chapterShownAt(ch);
      const f = Math.floor((t - base) * FPS + 1e-6);
      if (f < 0) grow[k] = 0;
      else if (f < GROW) grow[k] = Math.round(easeOut(f / GROW) * 1000) / 1000;
    }
  }
  return { items, shake, grow, sub: page ? ph(page.start) : undefined, spk: line ? ph(line.start) : undefined };
}
/** 揺れの出来事の秒（項目が出る・字幕のページ・台詞の始まり） */
export function animEvents(tl: Timeline): number[] {
  const out: number[] = [];
  for (const ch of tl.chapters) {
    for (const r of Object.values(ch.scene.reveal)) if (r > 0) out.push(ch.start + r);
    for (const ts of Object.values(ch.scene.mention ?? {})) for (const m of ts) out.push(ch.start + m);
    for (const l of ch.lines) for (const p of l.pages) out.push(p.start);
  }
  return out;
}

const money = (v: number, unit: BarsScene["unit"]) => (unit === "万円" ? `${v.toFixed(1)}万円` : unit === "年" && !Number.isInteger(v) ? `${v.toFixed(1)}年` : `${Math.round(v).toLocaleString("ja-JP")}${unit}`);
const signed = (v: number, unit: BarsScene["unit"]) => `${v >= 0 ? "+" : "−"}${money(Math.abs(v), unit)}`;

/** 棒の目盛りの上限（いちばん大きい値の 1.1 倍を、上2桁で切り上げ） */
function axisMax(values: number[]): number {
  const m = Math.max(...values) * 1.1;
  const step = Math.pow(10, Math.floor(Math.log10(m))) / 10;
  return Math.ceil(m / step) * step;
}

// ───────── 中央のカードの中身 ─────────

const INNER_W = CARD.w - CARD.pad * 2;

/** d2: 見出しはカードの外の左上（暗い帯の上）に出し、カードの中は本文だけにする（12/6〜・ユーザー「メインを広く使いたい」）。凡例（right）だけはカードの右上に残す */
const HEAD_IN_BAR = L.notes === false;
const LEGEND_H = Math.ceil(MIN_FONT * 1.45) + 12;
function Heading({ text, rightW = 0, right }: { text: string; rightW?: number; right?: ReactNode }) {
  if (HEAD_IN_BAR) return right ? <div style={{ ...row, justifyContent: "flex-end", width: INNER_W, height: LEGEND_H - 12, marginBottom: 12 }}>{right}</div> : null;
  return (
    <div style={{ ...row, justifyContent: "space-between", width: INNER_W, marginTop: HEAD_UP, marginBottom: HEAD_GAP }}>
      <div style={{ display: "flex", fontSize: fit(text, INNER_W - rightW, cap(48), MIN_FONT, "見出し"), fontWeight: 900, color: C.ink }}>{text}</div>
      {right ?? null}
    </div>
  );
}

/** 脚注の大きさ（折り返してよい。最小 MIN_FOOT） */
const noteFont = (text: string) => Math.max(MIN_FOOT, Math.min(28, Math.floor(INNER_W / textEm(text))));
/** 脚注の高さ（px。行数は幅の目安から。行の高さは Noto Sans JP の 1.45 倍） */
const noteH = (text?: string) => {
  if (!text || L.notes === false) return 0;
  const w = textEm(text) * noteFont(text);
  return (w <= INNER_W ? 1 : Math.ceil((w * 1.03) / INNER_W)) * Math.ceil(noteFont(text) * 1.45) + 8;
};
/** 見出し（Heading）の高さ（px。下の余白 28 を含む） */
/** 見出しを上に寄せる量と、下の間（d2 は上に 20px 寄せて間を 12px に。そのぶん写真・棒が大きくなる。11/23） */
const HEAD_UP = L.notes === false ? -20 : 0;
const HEAD_GAP = L.notes === false ? 12 : 28;
const headingH = (text: string, rightW = 0) => HEAD_IN_BAR ? (rightW > 0 ? LEGEND_H : 0) : Math.ceil(Math.max(MIN_FONT, Math.min(cap(48), Math.floor((INNER_W - rightW) / textEm(text)))) * 1.45) + HEAD_GAP + HEAD_UP;
/**
 * 見出しと脚注を除いた、表・棒に使える高さ（px）。脚注が長いと行が低くなる（10/29: 行の高さを決め打ちにしていて、3行の脚注がカードの外にはみ出た）
 */
const bodyH = (heading: string, note?: string, rightW = 0) => CARD.h - CARD.pad * 2 - headingH(heading, rightW) - noteH(note);

/** 脚注 */
function Note({ text }: { text?: string }) {
  if (!text || L.notes === false) return null;
  return <div style={{ display: "flex", marginTop: "auto", fontSize: noteFont(text), fontWeight: 500, color: C.sub }}>{text}</div>;
}

function BigNumber({ s, t, reveal }: { s: BigNumberScene; t: number; reveal: Record<string, number> }) {
  const colW = Math.floor(INNER_W / s.items.length);
  // 値・単位・ラベルの大きさは全項目で同じ（いちばん窮屈な項目に合わせる。項目ごとに決めると値段の高さがそろわない。10/29 ユーザー指摘）
  const valueFont = Math.min(cap(150), ...s.items.map((it) => {
    // 単位は値の 0.45 倍の大きさで横に並ぶ
    const need = Math.floor((colW - 40) / (textEm(it.value) + (it.unit ? textEm(it.unit) * 0.45 : 0)));
    if (need < MIN_FONT) report(`大きな数字「${it.value}${it.unit ?? ""}」は ${need}px にしないと入らない（最小 ${MIN_FONT}px）`);
    return Math.max(MIN_FONT, need);
  }));
  const unitFont = Math.min(cap(64), Math.floor(valueFont * 0.45));
  const labels = s.items.map((it) => it.label).filter((l): l is string => !!l);
  const labelFont = labels.length ? Math.min(...labels.map((l) => fit(l, colW - 40, cap(36), MIN_FONT, "数字のラベル"))) : 0;
  // 前と今（12/12〜）: 見出しは上の帯、カードには 前 → 今 の値段を大きく、その下に差
  if (s.change) {
    const c = s.change, u = c.unit ?? "円";
    const boxW = Math.floor((INNER_W - 160) / 2);
    const pf = Math.min(...[c.from.value, c.to.value].map((v) => fit(v + u, boxW - 40, cap(120), MIN_FONT, "前と今の値段")));
    const lf = cap(48);
    const box = (b: { label: string; value: string }, strong: boolean) => (
      <div style={{ ...col, width: boxW, alignItems: "center", padding: "18px 0", borderRadius: 20, background: strong ? "#EEF1FA" : "#F4F4F4" }}>
        <div style={{ display: "flex", fontSize: lf, fontWeight: 700, color: C.sub }}>{b.label}</div>
        <div style={{ ...row, alignItems: "flex-end", marginTop: 6 }}>
          <div style={{ display: "flex", fontSize: pf, fontWeight: 900, color: strong ? C.ink : C.sub, lineHeight: 1.1, whiteSpace: "nowrap" }}>{b.value}</div>
          <div style={{ display: "flex", fontSize: Math.round(pf * 0.45), fontWeight: 900, color: strong ? C.ink : C.sub, marginLeft: 6, marginBottom: Math.round(pf * 0.1) }}>{u}</div>
        </div>
      </div>
    );
    const it = s.items[0];
    const p = it ? shown(reveal, "item:0", t) : 0;
    const df = Math.min(cap(140), valueFont);
    return (
      <div style={{ ...col, width: INNER_W, height: "100%", alignItems: "center" }}>
        {HEAD_IN_BAR ? null : <div style={{ display: "flex", marginTop: 24, fontSize: fit(s.heading, INNER_W, cap(72), MIN_FONT, "見出し"), fontWeight: 900, color: C.ink }}>{s.heading}</div>}
        <div style={{ ...row, width: INNER_W, marginTop: 40, alignItems: "center", justifyContent: "space-between" }}>
          {box(c.from, false)}
          <div style={{ display: "flex", fontSize: cap(96), fontWeight: 900, color: C.sub }}>→</div>
          {box(c.to, true)}
        </div>
        {it ? (
          <div style={{ ...row, alignItems: "flex-end", marginTop: 36, opacity: p, ...bump(s, "item:0") }}>
            <div style={{ display: "flex", fontSize: df, fontWeight: 900, color: C.red, lineHeight: 1.1, whiteSpace: "nowrap" }}>{it.value}</div>
            {it.unit ? <div style={{ display: "flex", fontSize: Math.round(df * 0.45), fontWeight: 900, color: C.ink, marginLeft: 6, marginBottom: Math.round(df * 0.1) }}>{it.unit}</div> : null}
          </div>
        ) : null}
        <Note text={s.note} />
      </div>
    );
  }
  return (
    <div style={{ ...col, width: INNER_W, height: "100%", alignItems: "center" }}>
      <div style={{ display: "flex", marginTop: 24, fontSize: fit(s.heading, INNER_W, cap(72), MIN_FONT, "見出し"), fontWeight: 900, color: C.ink }}>{s.heading}</div>
      {/* 下ぞろえ（ラベルのない項目があっても値の下の線がそろう） */}
      <div style={{ ...row, width: INNER_W, marginTop: 56, alignItems: "flex-end" }}>
        {s.items.map((it, i) => {
          const p = shown(reveal, `item:${i}`, t);
          return (
            <div key={i} style={{ ...col, width: colW, flexShrink: 0, alignItems: "center", opacity: p, borderLeft: i ? `3px solid ${C.line}` : "none", ...bump(s, `item:${i}`) }}>
              {it.label ? <div style={{ display: "flex", fontSize: labelFont, fontWeight: 500, color: C.sub, whiteSpace: "nowrap" }}>{it.label}</div> : null}
              <div style={{ ...row, alignItems: "flex-end", marginTop: 8 }}>
                <div style={{ display: "flex", fontSize: valueFont, fontWeight: 900, color: C.red, lineHeight: 1.1, whiteSpace: "nowrap" }}>{it.value}</div>
                {it.unit ? <div style={{ display: "flex", fontSize: unitFont, fontWeight: 900, color: C.ink, marginLeft: 6, marginBottom: Math.round(valueFont * 0.1) }}>{it.unit}</div> : null}
              </div>
            </div>
          );
        })}
      </div>
      <Note text={s.note} />
    </div>
  );
}

function Bars({ s, t, reveal }: { s: BarsScene; t: number; reveal: Record<string, number> }) {
  // wideLabel: 値の列が短い（293g など）ときに右の余白を詰め、機種名と札を大きくする（12/17）
  const WIDE = !!s.wideLabel;
  const LABEL = cap(WIDE ? 620 : 340), VALUE = cap(WIDE ? 190 : 300), GAP = 28, PICK = WIDE ? 200 : 190;
  const track = INNER_W - LABEL - VALUE - GAP * 2;
  const max = axisMax(s.rows.flatMap((r) => [r.median, r.min ?? 0]));
  const rowH = Math.min(cap(150), Math.floor(bodyH(s.heading, s.note) / s.rows.length));
  // 1行 100px 未満か、補足が2行（sub に改行）の行があれば行の間を詰める（10/24・10/25）。補足・在庫も本文なので MIN_FONT より小さくしない（10/29）
  const dense = rowH < 100 || s.rows.some((r) => r.sub?.includes("\n")) || (rowH < 150 && s.rows.some((r) => !!r.sub));
  const LH = dense ? 1.1 : 1.2;
  // 上限を広げた配置（scale > 1）でも、ラベル＋補足1行・値＋在庫が行の高さに入る大きさまで（legacy では 44・52・56 のまま）
  const fitRow = (px: number, lh: number) => (CARD.scale > 1 ? Math.max(MIN_FONT, Math.min(px, Math.floor((rowH - MIN_FONT * LH) / lh))) : px);
  const F = dense
    ? { label: fitRow(cap(44), LH), sub: MIN_FONT + 4, value: fitRow(cap(44), 1.1), small: MIN_FONT + 4 }
    : { label: fitRow(cap(WIDE ? 62 : 52), LH), sub: fitRow(cap(42), LH), value: fitRow(cap(56), 1.1), small: MIN_FONT + 4 };
  const DOT = 30;
  const MIN_H = MIN_FONT + 4;
  return (
    <div style={{ ...col, position: "relative", width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      {s.rows.map((r, i) => {
        const p = shown(reveal, `item:${i}`, t);
        const pm = r.min !== undefined ? shown(reveal, `min:${i}`, t) : 0;
        const g = (s as { grow?: Record<string, number> }).grow?.[`item:${i}`] ?? 1;
        const hidden = !!s.preview && p <= 0; // まだ話していない行は「？」
        const w = hidden ? 0 : Math.max(4, Math.round((track * r.median * p * g) / max));
        const shownValue = hidden ? `？${s.unit}` : money(r.median * g, s.unit);
        const subs = (r.sub ?? "").split("\n").filter(Boolean);
        const pickFs = WIDE ? MIN_FONT + 10 : MIN_FONT;
        const pickText = r.pickLabel ?? "おすすめ";
        const pickW = r.pick ? Math.ceil(textEm(pickText) * pickFs) + 52 : 10;
        const labelFont = fit(r.label, Math.max(80, LABEL - pickW), F.label, MIN_FONT, "棒のラベル");
        for (const line of subs) fit(line, LABEL - 10, F.sub, MIN_FONT, "棒の補足");
        // 縦: ラベル＋補足・値＋在庫・棒＋最安が行の高さに入るか
        const needH = Math.max(labelFont * LH + subs.length * F.sub * LH, F.value * 1.1 + (r.stock ? F.small * LH : 0), DOT + 8 + (r.min !== undefined ? MIN_H : 0));
        if (needH > rowH + 2) report(`棒の行「${r.label}」は高さ ${Math.round(needH)}px 要るが ${rowH}px しかない（行を減らすか補足を短く）`);
        return (
          <div key={i} style={{ ...row, width: INNER_W, height: rowH, opacity: p > 0 || s.preview ? focusOpacity(s.focus, s.rows.length, reveal, t, i, s) : 0, borderTop: i ? `2px solid ${C.line}` : "none", background: isMarked(s, `item:${i}`, t) ? MARK_BG : "transparent", borderRadius: 10, ...bump(s, `item:${i}`) }}>
            <div style={{ ...col, width: LABEL }}>
              <div style={{ ...row }}>
                <div style={{ display: "flex", fontSize: labelFont, fontWeight: 900, color: C.ink, lineHeight: LH, whiteSpace: "nowrap" }}>{r.label}</div>
                {r.pick ? <div style={{ display: "flex", flexShrink: 0, marginLeft: 12, padding: "0 18px", borderRadius: 8, background: C.red, color: C.white, fontSize: pickFs, fontWeight: 900, whiteSpace: "nowrap" }}>{pickText}</div> : null}
              </div>
              {subs.map((line, k) => (
                <div key={k} style={{ display: "flex", fontSize: F.sub, fontWeight: 500, color: C.sub, lineHeight: LH, whiteSpace: "nowrap", opacity: hidden ? 0 : 1 }}>{line}</div>
              ))}
            </div>
            {/* 最安は赤い点の下に（右の列に3行並べると、5行の表で次の行の罫線に重なった。10/25） */}
            <div style={{ display: "flex", position: "relative", width: track, height: DOT + 8 + (r.min !== undefined ? MIN_H : 0), marginLeft: GAP, alignItems: "flex-start" }}>
              <div style={{ display: "flex", position: "absolute", left: 0, top: 4, width: track, height: DOT, background: C.track, borderRadius: 8 }} />
              <div style={{ display: "flex", position: "absolute", left: 0, top: 4, width: w, height: DOT, background: C.barFill, borderRadius: 8 }} />
              {r.min !== undefined && pm > 0 ? (
                <div style={{ display: "flex", position: "absolute", left: Math.round((track * r.min) / max) - (DOT + 8) / 2, top: 0, width: DOT + 8, height: DOT + 8, borderRadius: 999, background: C.red, border: `5px solid ${C.white}`, opacity: pm }} />
              ) : null}
              {r.min !== undefined && pm > 0 ? (
                <div style={{ display: "flex", position: "absolute", left: Math.max(0, Math.round((track * r.min) / max) - 40), top: DOT + 10, fontSize: MIN_H - 4, fontWeight: 900, color: C.red, opacity: pm, whiteSpace: "nowrap" }}>{`最安 ${r.minLabel ?? money(r.min, s.unit)}`}</div>
              ) : null}
            </div>
            <div style={{ ...col, width: VALUE, marginLeft: GAP, opacity: hidden ? 0.45 : s.preview ? 1 : p, ...(s.motion ? { transform: `scale(${popScale(t - (reveal[`item:${i}`] ?? -99))})`, transformOrigin: "left center" } : {}) }}>
              <div style={{ display: "flex", fontSize: fit(money(r.median, s.unit), VALUE, F.value, MIN_FONT, "棒の値"), fontWeight: 900, color: (r.red && !hidden) || (s.motion && popScale(t - (reveal[`item:${i}`] ?? -99)) > 1.01) ? C.red : C.ink, lineHeight: 1.1, whiteSpace: "nowrap" }}>{shownValue}</div>
              {r.stock ? <div style={{ display: "flex", fontSize: F.small, fontWeight: 500, color: C.sub, lineHeight: LH }}>{r.stock}</div> : null}
            </div>
          </div>
        );
      })}
      {s.motion && s.diffs
        ? s.diffs.map((d, k) => {
            const u = t - (d.at ?? reveal[`diff:${k}`] ?? 1e9);
            if (u < 0) return null;
            const headH = headingH(s.heading);
            const y1 = headH + rowH * (d.from + 0.5), y2 = headH + rowH * (d.to + 0.5);
            const badgeY = d.pos === "top" ? headH + rowH * (d.from + 1) : d.pos === "bottom" ? headH + rowH * d.to : (y1 + y2) / 2;
            const sc = popScale(u, 1.25);
            const x = INNER_W - VALUE - GAP - 20;
            return (
              <div key={`d${k}`} style={{ display: "flex", position: "absolute", left: 0, top: 0, width: INNER_W, height: "100%" }}>
                {/* 2つの行をつなぐ括弧（右の値の手前） */}
                <div style={{ display: "flex", position: "absolute", left: x, top: y1, width: 18, height: y2 - y1, borderTop: `6px solid ${C.red}`, borderRight: `6px solid ${C.red}`, borderBottom: `6px solid ${C.red}`, borderRadius: 6, opacity: ease(u / 0.25) }} />
                <div style={{ display: "flex", position: "absolute", right: VALUE + GAP + 60, top: badgeY - 46, height: 92, alignItems: "center", padding: "0 28px", borderRadius: 18, background: C.red, color: C.white, fontSize: 52, fontWeight: 900, whiteSpace: "nowrap", boxShadow: "0 8px 24px rgba(0,0,0,0.25)", transform: `scale(${sc})`, transformOrigin: "right center" }}>{d.label}</div>
              </div>
            );
          })
        : null}
      <Note text={s.note} />
    </div>
  );
}

function Pairs({ s, t, reveal }: { s: PairsScene; t: number; reveal: Record<string, number> }) {
  // 12/12 ユーザー「1項目を縦に太く・金額を大きく」: 行は本文の高さいっぱいまで（上限 200）、棒と値はそれに合わせて大きく。ラベルは全行で同じ大きさ
  const LABEL = cap(270), DIFF = cap(250), VALUE = cap(300), GAP = 24;
  const track = INNER_W - LABEL - DIFF - VALUE - GAP * 2;
  const max = axisMax(s.rows.flatMap((r) => [r.a, r.b]));
  const rowH = Math.min(cap(200), Math.floor((bodyH(s.heading, s.note, 400) - 10) / s.rows.length));
  const barH = Math.min(cap(64), Math.floor((rowH - 28) / 2));
  const valueFont = Math.max(MIN_FONT, Math.min(cap(50), barH + 2, ...s.rows.flatMap((r) => [r.a, r.b].map((v) => Math.floor((VALUE - 14) / textEm(money(v, s.unit)))))));
  const labelFont = Math.min(...s.rows.map((r) => fit(r.label, LABEL - 10, cap(60), MIN_FONT, "2本の棒のラベル")));
  const diffFont = Math.min(...s.rows.map((r) => fit(r.diffLabel ?? signed(r.b - r.a, s.unit), DIFF, cap(56), MIN_FONT, "差")));
  if (barH + 6 < valueFont) report(`2本の棒の行が低すぎる（棒 ${barH}px・値は ${valueFont}px。行を減らす）`);
  const colors = s.colors.map((k) => SITE[k]);
  const LEG = MIN_FONT;
  const legendW = s.legend.reduce((w, l) => w + 28 + LEG + 10 + Math.ceil(textEm(l) * LEG), 0);
  const legend = (
    <div style={{ ...row }}>
      {s.legend.map((l, i) => (
        <div key={i} style={{ ...row, marginLeft: 28 }}>
          <div style={{ display: "flex", width: LEG, height: LEG, borderRadius: 6, background: colors[i] }} />
          <div style={{ display: "flex", marginLeft: 10, fontSize: LEG, fontWeight: 900, color: C.ink, whiteSpace: "nowrap" }}>{l}</div>
        </div>
      ))}
    </div>
  );
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} rightW={legendW + 20} right={legend} />
      {s.rows.map((r, i) => {
        const p = shown(reveal, `item:${i}`, t);
        const g = (s as { grow?: Record<string, number> }).grow?.[`item:${i}`] ?? p;
        const diff = r.diffLabel ?? signed(r.b - r.a, s.unit);
        return (
          <div key={i} style={{ ...row, width: INNER_W, height: rowH, opacity: p > 0 || s.preview ? focusOpacity(s.focus, s.rows.length, reveal, t, i, s) : 0, borderTop: i ? `2px solid ${C.line}` : "none", ...bump(s, `item:${i}`) }}>
            <div style={{ display: "flex", width: LABEL, fontSize: labelFont, fontWeight: 900, color: C.ink, whiteSpace: "nowrap" }}>{r.label}</div>
            <div style={{ ...col, width: track + VALUE, marginLeft: GAP }}>
              {s.preview && p <= 0 ? <div style={{ display: "flex", fontSize: labelFont, fontWeight: 900, color: C.sub, opacity: 0.6 }}>？</div> : [r.a, r.b].map((v, k) => (
                <div key={k} style={{ ...row, height: barH + 6 }}>
                  <div style={{ display: "flex", width: Math.max(4, Math.round((track * v * g) / max)), height: barH, background: colors[k], borderRadius: 6 }} />
                  <div style={{ display: "flex", marginLeft: 14, fontSize: valueFont, fontWeight: 900, color: C.ink, opacity: p, whiteSpace: "nowrap" }}>{money(v * g, s.unit)}</div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", width: DIFF, marginLeft: GAP, justifyContent: "flex-end", fontSize: diffFont, fontWeight: 900, color: C.red, opacity: p, whiteSpace: "nowrap" }}>{diff}</div>
          </div>
        );
      })}
      <Note text={s.note} />
    </div>
  );
}

/** 「○ 続投」のような印＋単語のセル */
const MARK_CELL = /^([○◯×△]) (.+)$/;
/** セルの幅（em）。印は 1.45em、1列目の絵は 1.5em に数える */
const cellEm = (r: TableScene["rows"][number], j: number) => { const v = r.cells[j] ?? ""; const m = v.match(MARK_CELL); return (m ? 1.6 + textEm(m[2]) : textEm(v)) + (j === 0 && r.icon ? 1.8 : 0) + (r.good?.includes(j) ? 0.75 : 0); };
/** 数字だけのセル（31台・約1.2万円・75%）。列の中身が全部これなら、見出しごと右揃えにする（1/1 ユーザー「数字がメインの表は右揃い」） */
const NUM_CELL = /^(約|\+|-|−)?[\d,.]+(万|千)?(円|台|%|時間|か月|年|倍|回|点|GB|g|mm|本|件)?$/;
function Table({ s, t, reveal }: { s: TableScene; t: number; reveal: Record<string, number> }) {
  // 列の幅は中身のいちばん長い文字に合わせて配る
  const ems = s.columns.map((c, j) => Math.max(textEm(c), ...s.rows.map((r) => cellEm(r, j)), 3));
  const sum = ems.reduce((a, b) => a + b, 0);
  // 印＋単語の表は行と左右の余白を広めに取る（12/31 ユーザー「ちょっと窮屈」）
  const roomy = s.rows.some((r) => r.cells.some((c) => MARK_CELL.test(c)));
  const fill = roomy ? 0.6 : 0.74;
  const PADX = roomy ? 56 : s.center ? 16 : s.large ? 36 : 24;
  // 見出しの行を低くした分を中身の行と文字に回す（12/31 ユーザー「もうちょっと大きく」）
  const headK = roomy || s.center ? 0.7 : 1;
  const numCol = s.columns.map((_, j) => j > 0 && s.rows.every((r) => NUM_CELL.test((r.cells[j] ?? "").trim())));
  const mid = (j: number) => (numCol[j] ? { justifyContent: "flex-end", paddingLeft: 0, paddingRight: PADX * (j === s.columns.length - 1 ? 2 : 1) } as const : s.center && j > 0 ? { justifyContent: "center", paddingLeft: 0 } as const : {});
  // 左の余白は列ごとに同じだけ取り、残りを文字の長さで分ける（幅だけを比で分けると、短い列ほど余白に食われて字が小さくなる）
  const textW = INNER_W - PADX * 2 * s.columns.length;
  const widths = ems.map((e) => PADX * 2 + Math.floor((textW * e) / sum));
  const rowH = Math.min(s.large ? cap(190) : cap(104), Math.floor(bodyH(s.heading, s.note) / (s.rows.length + headK)));
  // 文字の大きさは表の中でそろえる（いちばん窮屈なセルに合わせる。セルごとに縮めると大小がまざって読みにくい）。MIN_FONT に届かないセルは fontProblems が知らせる
  // 列の幅は文字の長さに比例するので、どのセルもほぼ textW / sum の大きさになる。届かなければ表ごとに1回だけ知らせる（各列のいちばん長いセルを添える）
  const need = Math.min(...s.columns.flatMap((_, j) => s.rows.map((r) => Math.floor((widths[j] - PADX * 2) / Math.max(0.1, cellEm(r, j) || 1)))));
  if (need < MIN_FONT) {
    const longest = s.columns.map((_, j) => s.rows.map((r) => r.cells[j] ?? "").reduce((a, b) => (textEm(b) > textEm(a) ? b : a), ""));
    report(`表の文字が ${need}px になる（最小 ${MIN_FONT}px）。列のいちばん長い文字の合計 ${sum.toFixed(1)}em、${s.columns.length}列なら ${(textW / MIN_FONT).toFixed(1)}em まで。長い順: ${longest.map((c, j) => `「${c || s.columns[j]}」${ems[j].toFixed(1)}em`).join("・")}`);
  }
  const cellFont = Math.max(MIN_FONT, Math.min(s.large ? cap(roomy ? 80 : 64) : cap(44), need, Math.floor(s.large ? rowH * fill : rowH / 1.2)));
  const firstFont = s.large ? Math.max(cellFont, Math.min(cap(roomy ? 88 : 76), Math.floor(rowH * fill), Math.floor((widths[0] - PADX * 2) / Math.max(...s.rows.map((r) => cellEm(r, 0) || 1))))) : cellFont;
  const headFont = Math.min(...s.columns.map((c, j) => fit(c || "　", widths[j] - PADX * 2, s.large ? Math.max(cap(36), Math.min(cellFont, Math.floor(rowH * (roomy ? 0.44 : 0.6)))) : cap(36), MIN_FONT, "表の見出し行")));
  if (cellFont * 1.2 > rowH) report(`表の行が低すぎる（${s.rows.length}行・1行 ${rowH}px に ${cellFont}px の文字。行を減らす）`);
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ ...row, width: INNER_W, height: Math.round(rowH * headK), background: C.bar, borderRadius: "12px 12px 0 0" }}>
        {s.columns.map((c, j) => (
          <div key={j} style={{ display: "flex", width: widths[j], paddingLeft: PADX, fontSize: headFont, fontWeight: 900, color: C.white, whiteSpace: "nowrap", ...mid(j) }}>{c}</div>
        ))}
      </div>
      {s.rows.map((r, i) => {
        const p = shown(reveal, `item:${i}`, t);
        return (
          <div key={i} style={{ ...row, width: INNER_W, height: rowH, background: isMarked(s, `item:${i}`, t) ? MARK_BG : i % 2 ? C.rowAlt : C.white, borderBottom: `2px solid ${C.line}`, opacity: (s.preview ? 1 : p) * focusOpacity(s.focus, s.rows.length, reveal, t, i, s), ...bump(s, `item:${i}`) }}>
            {s.columns.map((_, j) => {
              const v = r.cells[j] ?? "";
              // 最初から1列目を並べ、まだ話していない行は「？」（1/2）
              if (s.preview && p <= 0 && j > 0) return <div key={j} style={{ display: "flex", width: widths[j], paddingLeft: PADX, fontSize: cellFont, fontWeight: 900, color: C.sub, opacity: 0.6, ...mid(j) }}>？</div>;
              const em = (r.emphasis ?? s.emphasis)?.includes(j);
              // ○・△・× だけのセルは色つきの丸に。行が出た瞬間に少し大きく出る（揺れのコマを使う）
              if (/^[○◯×✓△]$/.test(v.trim())) {
                const k = (s as { pulse?: Record<string, number> }).pulse?.[`item:${i}`];
                const pop = k === undefined ? 1 : 1 + 0.35 * (1 - Math.min(1, k / 8));
                return <div key={j} style={{ display: "flex", width: widths[j], paddingLeft: PADX, ...mid(j) }}><Mark v={v.trim()} size={Math.round(s.large ? Math.max(cellFont * 1.15, Math.min(rowH * 0.46, widths[j] - PADX * 2)) : cellFont * 1.15)} pop={pop} /></div>;
              }
              if (r.good?.includes(j)) return (
                <div key={j} style={{ display: "flex", width: widths[j], paddingLeft: PADX, ...mid(j) }}>
                  <div style={{ display: "flex", height: Math.min(Math.round(cellFont * 1.65), rowH - 10), padding: `0 ${Math.round(cellFont * 0.24)}px`, borderRadius: 14, background: SITE.safe, color: C.white, fontSize: cellFont, fontWeight: 900, lineHeight: 1, alignItems: "center", whiteSpace: "nowrap" }}><div style={{ display: "flex", marginTop: -Math.round(cellFont * 0.1) }}>{v}</div></div>
                </div>
              );
              const mc = v.match(MARK_CELL);
              if (mc) {
                const k = (s as { pulse?: Record<string, number> }).pulse?.[`item:${i}`];
                const pop = k === undefined ? 1 : 1 + 0.35 * (1 - Math.min(1, k / 8));
                return (
                  <div key={j} style={{ ...row, width: widths[j], paddingLeft: PADX, gap: Math.round(cellFont * 0.45) }}>
                    <Mark v={mc[1]} size={Math.round(cellFont * 1.1)} pop={pop} />
                    <div style={{ display: "flex", fontSize: cellFont, fontWeight: 900, color: mc[1] === "○" || mc[1] === "◯" ? SITE.safe : mc[1] === "△" ? "#B45309" : C.red, whiteSpace: "nowrap" }}>{mc[2]}</div>
                  </div>
                );
              }
              if (j === 0 && r.icon) return (
                <div key={j} style={{ ...row, width: widths[j], paddingLeft: PADX, gap: Math.round(firstFont * 0.4) }}>
                  <IconDot name={r.icon} size={Math.round(firstFont * 1.3)} />
                  <div style={{ display: "flex", fontSize: firstFont, fontWeight: 900, color: C.ink, whiteSpace: "nowrap" }}>{v}</div>
                </div>
              );
              return (
                <div key={j} style={{ display: "flex", width: widths[j], paddingLeft: PADX, fontSize: j === 0 ? firstFont : cellFont, fontWeight: em || (s.large && j === 0) ? 900 : 500, color: em ? C.red : C.ink, whiteSpace: "nowrap", ...mid(j) }}>{j > 0 ? countUp(v, (s as { grow?: Record<string, number> }).grow?.[`item:${i}`] ?? 1) : v}</div>
              );
            })}
          </div>
        );
      })}
      <Note text={s.note} />
    </div>
  );
}

function Checklist({ s, t, reveal }: { s: ChecklistScene; t: number; reveal: Record<string, number> }) {
  if (s.columns === 2) return <Checklist2 s={s} t={t} reveal={reveal} />;
  // 行の高さはカードの残り（見出し・脚注を除く）で割る（d2 は脚注なし。11/23: 4行で下が切れた）
  const rowH = Math.min(cap(150), Math.floor(bodyH(s.heading, s.note) / s.items.length));
  const NUM = Math.min(cap(76), Math.floor(rowH * 0.62));
  const textW = INNER_W - NUM - 32;
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      {s.items.map((it, i) => {
        const p = shown(reveal, `item:${i}`, t);
        return (
          <div key={i} style={{ ...row, width: INNER_W, height: rowH, opacity: p, borderTop: i ? `2px solid ${C.line}` : "none", background: isMarked(s, `item:${i}`, t) ? MARK_BG : "transparent", borderRadius: 10, ...bump(s, `item:${i}`) }}>
            {(() => {
              // ✓（11/27〜 checks）: checkCue の秒か、項目に台詞が触れた最初の秒から。触れた瞬間に少し大きく
              const sc = s as ChecklistScene & { mention?: Record<string, number[]>; shake?: Record<string, number> };
              // 上から順に付ける（11/27 ユーザー）: 説明した秒を早い順に並べ、上の項目から当てる
              const at = reveal[`chk:${i}`];
              const checked = sc.checks !== false && at !== undefined && t >= at;
              const j = (sc as { pulse?: Record<string, number> }).pulse?.[`chk:${i}`];
              const pop = checked && j !== undefined ? 1 + 0.3 * (1 - Math.min(1, j / 8)) : 1;
              // ✓ は緑（赤の ✓ は日本では「まちがい」に見える。11/27 ユーザー）。✓ の前の番号は灰色
              return <div style={{ display: "flex", width: NUM, height: NUM, borderRadius: 999, background: checked ? SITE.safe : sc.checks !== false && Object.keys(reveal).some((k) => k.startsWith("chk:")) ? C.sub : SITE.safe, color: C.white, fontSize: Math.round(NUM * (checked ? 0.66 : 0.58)), lineHeight: 1, fontWeight: 900, alignItems: "center", justifyContent: "center", flexShrink: 0, transform: `scale(${pop})` }}>{checked ? <Mark v="✓" size={NUM} /> : <Digit n={i + 1} fs={Math.round(NUM * 0.58)} />}</div>;
            })()}
            <div style={{ ...col, width: textW - (it.icon ? Math.round(rowH * 0.8) : 0), marginLeft: 32 }}>
              <div style={{ display: "flex", fontSize: fit(it.text, textW - (it.icon ? Math.round(rowH * 0.8) : 0), Math.min(cap(56), Math.floor(rowH * 0.5)), MIN_FONT, "リストの行"), fontWeight: 900, color: C.ink, lineHeight: 1.2 }}>{it.text}</div>
              {it.sub ? <div style={{ display: "flex", marginTop: 4, fontSize: fit(it.sub, textW, Math.max(MIN_FONT + 6, Math.min(cap(44), Math.floor(rowH * 0.34))), MIN_FONT + 4, "リストの補足"), fontWeight: 500, color: C.sub, lineHeight: 1.2 }}>{it.sub}</div> : null}
            </div>
            {it.icon ? <IconDot name={it.icon} size={Math.round(rowH * 0.7)} /> : null}
          </div>
        );
      })}
      <Note text={s.note} />
    </div>
  );
}

/** 2列のチェックリスト（1,2 / 3,4 / 5,6・11/26 ユーザー「3x2にできない？」）。1つのマスは番号＋文字（1行）＋補足 */
function Checklist2({ s, t, reveal }: { s: ChecklistScene; t: number; reveal: Record<string, number> }) {
  const GAP = cap(40);
  const cellW = Math.floor((INNER_W - GAP) / 2);
  const rows = Math.ceil(s.items.length / 2);
  const rowH = Math.floor(bodyH(s.heading, s.note) / rows);
  const NUM = Math.min(cap(64), Math.floor(rowH * 0.36));
  const textW = cellW - NUM - 24;
  const size = Math.min(cap(46), Math.floor(rowH * 0.24));
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} style={{ ...row, width: INNER_W, height: rowH, borderTop: r ? `2px solid ${C.line}` : "none", alignItems: "center" }}>
          {[0, 1].map((c) => {
            const i = r * 2 + c;
            const it = s.items[i];
            if (!it) return <div key={c} style={{ display: "flex", width: cellW }} />;
            const p = shown(reveal, `item:${i}`, t);
            return (
              <div key={c} style={{ ...row, width: cellW, marginLeft: c ? GAP : 0, alignItems: "center", opacity: p, ...bump(s, `item:${i}`) }}>
                <div style={{ display: "flex", width: NUM, height: NUM, borderRadius: 999, background: SITE.safe, color: C.white, fontSize: Math.round(NUM * 0.58), lineHeight: 1, fontWeight: 900, alignItems: "center", justifyContent: "center", flexShrink: 0, paddingBottom: Math.round(NUM * 0.1), paddingLeft: Math.round(NUM * 0.06) }}>{String(i + 1)}</div>
                <div style={{ ...col, width: textW, marginLeft: 24 }}>
                  <div style={{ display: "flex", fontSize: fit(it.text, textW, size, MIN_FONT, "リストの行"), fontWeight: 900, color: C.ink, lineHeight: 1.2 }}>{it.text}</div>
                  {it.sub ? <div style={{ display: "flex", marginTop: 4, fontSize: fit(it.sub, textW, Math.max(MIN_FONT + 4, cap(32)), MIN_FONT, "リストの補足"), fontWeight: 500, color: C.sub, lineHeight: 1.2 }}>{it.sub}</div> : null}
                </div>
              </div>
            );
          })}
        </div>
      ))}
      <Note text={s.note} />
    </div>
  );
}

type Crop = { x: number; y: number; w: number; h: number };

/** 画像を data URI と大きさにする（PNG・JPEG の頭から幅と高さを読む。同じ画像は1回だけ読む） */
const IMAGES = new Map<string, { src: string; w: number; h: number }>();
function loadImage(path: string) {
  const hit = IMAGES.get(path);
  if (hit) return hit;
  const b = readFileSync(resolve(process.cwd(), path));
  let w = 0, h = 0, mime = "image/png";
  if (b[0] === 0x89 && b[1] === 0x50) { w = b.readUInt32BE(16); h = b.readUInt32BE(20); }
  else if (b[0] === 0xff && b[1] === 0xd8) {
    mime = "image/jpeg";
    for (let i = 2; i < b.length - 9;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1], len = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { h = b.readUInt16BE(i + 5); w = b.readUInt16BE(i + 7); break; }
      i += 2 + len;
    }
  }
  if (!w || !h) throw new Error(`画像の大きさが読めない（PNG か JPEG だけ）: ${path}`);
  const img = { src: `data:${mime};base64,${b.toString("base64")}`, w, h };
  IMAGES.set(path, img);
  return img;
}

/** 写真・公式のスクショ。points があれば左に画像・右に1つずつ出す行、なければ画像だけを大きく。画像の下に出典 */
function Photo({ s, t, reveal }: { s: PhotoScene; t: number; reveal: Record<string, number> }) {
  // images があれば、cue を過ぎたもののうち最後の1枚に差し替える（パラパラ。11/23〜）
  const slides: { src: string; credit: string; crop?: Crop }[] = [{ src: s.src, credit: s.credit, crop: s.crop }, ...(s.images ?? [])];
  let cur = 0;
  slides.forEach((_, i) => { if (i > 0 && t >= (reveal[`img:${i - 1}`] ?? Infinity)) cur = i; });
  const img = loadImage(slides[cur].src);
  const credit = slides[cur].credit;
  const points = s.points ?? [];
  const GAP = cap(24);
  const iconRows = points.some(isIconPoint);
  const boxW = points.length ? Math.round(INNER_W * (iconRows ? 0.34 : 0.54)) : INNER_W;
  const creditFont = MIN_FOOT;
  const boxH = bodyH(s.heading, s.note) + 32;
  // crop: 見せたい所だけを拡大（画像の幅・高さに対する割合。11/23）
  const cr0 = slides[cur].crop ?? { x: 0, y: 0, w: 1, h: 1 };
  const k0 = Math.min(boxW / (img.w * cr0.w), boxH / (img.h * cr0.h));
  const w = Math.round(img.w * cr0.w * k0), h = Math.round(img.h * cr0.h * k0);
  // 図解の寄り（11/27〜）: 丸の所を中心に zoom 倍へ、0.6 秒で寄る（枠の大きさは同じ）
  const zm = noteZoom(s, (s as { revealRaw?: Record<string, number> }).revealRaw ?? reveal, t, cur);
  let cr = cr0;
  if (zm) {
    const p = easeOut(zm.f / ZOOM_F);
    const tw = cr0.w / zm.n.zoom!, th = cr0.h / zm.n.zoom!;
    const tx = Math.min(Math.max(zm.n.x - tw / 2, 0), 1 - tw), ty = Math.min(Math.max(zm.n.y - th / 2, 0), 1 - th);
    cr = { x: cr0.x + (tx - cr0.x) * p, y: cr0.y + (ty - cr0.y) * p, w: cr0.w + (tw - cr0.w) * p, h: cr0.h + (th - cr0.h) * p };
  }
  const k = Math.min(w / (img.w * cr.w), h / (img.h * cr.h));
  // 画像の割合 → 枠の中の px
  const toBox = (fx: number, fy: number) => ({ x: (fx - cr.x) * img.w * k, y: (fy - cr.y) * img.h * k });
  const notesOn = (s.notes ?? []).map((n, i) => ({ n, i })).filter(({ n, i }) => (n.img ?? 0) === cur && reveal[`note:${i}`] !== undefined && t >= reveal[`note:${i}`]);
  // 入れ替わりは BURST コマで重ねて切り替える（12/22）: 前の写真が薄れ、次の写真が浮かぶ
  const swapK = cur > 0 ? (s as { pulse?: Record<string, number> }).pulse?.[`img:${cur - 1}`] : undefined;
  const swapP = swapK === undefined ? 1 : easeOut((swapK + 1) / (BURST + 1));
  const prev = swapP < 1 ? (() => {
    const sl = slides[cur - 1], im = loadImage(sl.src), c0 = sl.crop ?? { x: 0, y: 0, w: 1, h: 1 };
    const kk = Math.min(boxW / (im.w * c0.w), boxH / (im.h * c0.h));
    return { im, c0, kk, w: Math.round(im.w * c0.w * kk), h: Math.round(im.h * c0.h * kk) };
  })() : null;
  const textW = INNER_W - boxW - GAP;
  const rowH = points.length ? Math.min(cap(170), Math.floor(boxH / points.length)) : 0;
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ ...row, width: INNER_W, alignItems: "flex-start" }}>
        <div style={{ ...col, position: "relative", width: boxW, marginTop: -14, alignItems: "center" }}>
          <div style={{ display: "flex", position: "relative", width: boxW, height: boxH, alignItems: "center", justifyContent: "center" }}>
            {prev ? (
              <div style={{ display: "flex", position: "absolute", left: Math.round((boxW - prev.w) / 2), top: Math.round((boxH - prev.h) / 2), width: prev.w, height: prev.h, overflow: "hidden", borderRadius: 12, opacity: 1 - swapP }}>
                {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                <img src={prev.im.src} width={Math.round(prev.im.w * prev.kk)} height={Math.round(prev.im.h * prev.kk)} style={{ position: "absolute", left: -Math.round(prev.c0.x * prev.im.w * prev.kk), top: -Math.round(prev.c0.y * prev.im.h * prev.kk), width: Math.round(prev.im.w * prev.kk), height: Math.round(prev.im.h * prev.kk) }} />
              </div>
            ) : null}
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <div style={{ display: "flex", position: "relative", width: w, height: h, overflow: "hidden", borderRadius: 12, opacity: swapP }}>
              <img src={img.src} width={Math.round(img.w * k)} height={Math.round(img.h * k)} style={{ position: "absolute", left: -Math.round(cr.x * img.w * k), top: -Math.round(cr.y * img.h * k), width: Math.round(img.w * k), height: Math.round(img.h * k) }} />
              {notesOn.map(({ n, i }) => {
                const c = toBox(n.x, n.y);
                const r = Math.max(24, (n.r ?? 0.06) * img.w * k);
                const pk = (s as { pulse?: Record<string, number> }).pulse?.[`note:${i}`];
                const pop = pk === undefined ? 1 : 0.6 + 0.6 * easeOut(Math.min(1, pk / 8)) - 0.2 * Math.max(0, (pk - 4) / 4);
                // 札は丸の下（入らなければ上）。写真の枠は狭いので横には置かない
                const labelW = Math.min(w - 16, Math.round(MIN_FONT * 1.0 * n.label.length + 40));
                const lx = Math.min(w - labelW - 8, Math.max(8, c.x - labelW / 2));
                const ly = c.y + r + 14 + 68 <= h - 8 ? c.y + r + 14 : Math.max(8, c.y - r - 14 - 68);
                if (n.kind === "span") {
                  // ＜ーー＞: x から x2 まで（厚さ・幅）。両端に細い縦の線、間に両向きの矢印。札は矢印の下
                  const c2 = toBox(n.x2 ?? n.x, n.y);
                  const x1 = Math.min(c.x, c2.x), x2 = Math.max(c.x, c2.x);
                  const AW = Math.max(40, Math.round(x2 - x1)), AHt = 34;
                  const spanW = n.label.length * MIN_FONT + 40;
                  const sx = Math.min(w - spanW - 8, Math.max(8, (x1 + x2) / 2 - spanW / 2));
                  const guide = { display: "flex", position: "absolute", top: Math.round(c.y - 60), width: 5, height: 120, background: C.red } as const;
                  return (
                    <div key={`n${i}`} style={{ display: "flex", position: "absolute", left: 0, top: 0, width: w, height: h, opacity: Math.min(1, pop) }}>
                      <div style={{ ...guide, left: Math.round(x1 - 2) }} />
                      <div style={{ ...guide, left: Math.round(x2 - 3) }} />
                      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                      <img src={arrowSvg(AW, AHt, "both", C.red)} width={AW} height={AHt} style={{ position: "absolute", left: Math.round((x1 + x2) / 2 - AW / 2), top: Math.round(c.y - AHt / 2), width: AW, height: AHt }} />
                      <div style={{ display: "flex", position: "absolute", left: Math.round(sx), top: Math.round(Math.min(h - 76, c.y + 76)), height: 68, alignItems: "center", padding: "0 18px", borderRadius: 14, background: C.red, color: C.white, fontSize: MIN_FONT, fontWeight: 900, whiteSpace: "nowrap", boxShadow: "0 6px 16px rgba(0,0,0,0.3)", transform: `scale(${pop})` }}>{n.label}</div>
                    </div>
                  );
                }
                return (
                  <div key={`n${i}`} style={{ display: "flex", position: "absolute", left: 0, top: 0, width: w, height: h }}>
                    <div style={{ display: "flex", position: "absolute", left: Math.round(c.x - r), top: Math.round(c.y - r), width: Math.round(r * 2), height: Math.round(r * 2), borderRadius: 999, border: `7px solid ${C.red}`, transform: `scale(${pop})` }} />
                    <div style={{ display: "flex", position: "absolute", left: Math.round(lx), top: Math.round(ly), height: 68, alignItems: "center", padding: "0 18px", borderRadius: 14, background: C.red, color: C.white, fontSize: MIN_FONT, fontWeight: 900, whiteSpace: "nowrap", boxShadow: "0 6px 16px rgba(0,0,0,0.3)", transform: `scale(${pop})` }}>{n.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
          {credit ? <div style={{ display: "flex", position: "absolute", bottom: -26, left: 0, width: boxW, justifyContent: "center", fontSize: creditFont, fontWeight: 500, color: "rgba(100,116,139,0.55)", whiteSpace: "nowrap" }}>{credit}</div> : null}
        </div>
        {iconRows ? <div style={{ display: "flex", marginLeft: GAP + 28 }}><IconRows s={s} t={t} reveal={reveal} w={textW - 48} h={boxH - 20} /></div> : points.length ? (() => {
          const hasVal = points.some((p) => !!p.value);
          const maxValEm = hasVal ? Math.max(...points.filter((p) => p.value).map((p) => textEm(p.value!)), 1) : 1;
          const valFs = hasVal ? Math.max(MIN_FONT, Math.min(cap(54), Math.floor(rowH * 0.56), Math.floor((textW * 0.50) / maxValEm))) : 0;
          const valW = hasVal ? Math.ceil(maxValEm * valFs) + 16 : 0;
          const labelW = hasVal ? textW - valW - 18 : textW;
          const labelMax = Math.min(cap(38), Math.floor(rowH * 0.36));
          const labelFs = hasVal ? Math.min(labelMax, ...points.map((p) => { const bad = p.text.startsWith("× "); return fit(bad ? p.text.slice(2) : p.text, bad ? labelW - 56 : labelW, labelMax, MIN_FONT, "写真の横の行"); })) : 0;
          return (
            <div style={{ ...col, width: textW, marginLeft: GAP }}>
              {points.map((it, i) => {
                const isBad = it.text.startsWith("× ");
                const labelText = isBad ? it.text.slice(2) : it.text;
                const fs = hasVal ? labelFs : fit(labelText, isBad ? textW - 60 : textW, Math.min(cap(56), Math.floor(rowH * 0.5)), MIN_FONT, "写真の横の行");
                const isMinus = !!it.value && (it.value.startsWith("−") || it.value.startsWith("-"));
                return (
                  <div key={i} style={{ ...col, width: textW, height: rowH, justifyContent: "center", opacity: shown(reveal, `item:${i}`, t), borderTop: i ? `2px solid ${C.line}` : "none", ...bump(s, `item:${i}`) }}>
                    <div style={{ display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: textW }}>
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: fs, fontWeight: 900, color: isBad ? C.red : C.ink, lineHeight: 1.15, whiteSpace: "nowrap" }}>
                          {isBad ? <Mark v="×" size={44} /> : null}
                          <div style={{ display: "flex" }}>{labelText}</div>
                        </div>
                        {it.sub ? <div style={{ display: "flex", marginTop: 4, fontSize: fit(it.sub, hasVal ? labelW : textW, Math.max(MIN_FONT + 2, Math.min(cap(36), Math.floor(rowH * 0.30))), MIN_FONT, "写真の横の補足"), fontWeight: 500, color: C.sub, lineHeight: 1.15 }}>{it.sub}</div> : null}
                      </div>
                      {it.value ? <div style={{ display: "flex", fontSize: valFs, fontWeight: 900, color: isMinus ? C.red : C.ink, lineHeight: 1.1, whiteSpace: "nowrap", marginLeft: 18 }}>{it.value}</div> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })() : null}
      </div>
      <Note text={s.note} />
    </div>
  );
}

/**
 * 終了画面のカードの中身（見出しと注記だけ）。要素を置く枠は EndScreenSlots が画面の座標で上に重ねる
 */
function EndScreen({ s }: { s: EndScreenScene }) {
  const oy = CARD.y + CARD.pad;
  return (
    <div style={{ display: "flex", position: "relative", width: INNER_W, height: CARD.h - CARD.pad * 2 }}>
      <div style={{ display: "flex", position: "absolute", left: 0, top: 10, width: INNER_W, fontSize: fit(s.heading, INNER_W, cap(52), MIN_FONT, "見出し"), fontWeight: 900, color: C.ink }}>{s.heading}</div>
      {s.note ? (
        <div style={{ display: "flex", position: "absolute", left: 0, top: END_SCREEN.videos[0].y - oy + END_SCREEN.videos[0].h + 22, width: INNER_W, fontSize: Math.max(MIN_FOOT, Math.min(28, Math.floor(INNER_W / textEm(s.note)))), fontWeight: 500, color: C.sub }}>{s.note}</div>
      ) : null}
    </div>
  );
}

/**
 * 終了画面の要素を置く枠（END_SCREEN・画面の座標）。カードと立ち絵の上に重ねて、動画の題とチャンネル登録の丸を描く
 * （Studio で要素をこの枠に合わせて置く。終了画面が出ない環境でも何の動画かわかる）
 */
function EndScreenSlots({ s, t = 0 }: { s: EndScreenScene; t?: number }) {
  const sub = END_SCREEN.subscribe;
  const phase = Math.floor(((Math.max(0, t) % 1.2) / 1.2) * 12) / 12;
  const rings = [phase, (phase + 0.5) % 1];
  return (
    <>
      {s.videos.map((v, i) => {
        const b = END_SCREEN.videos[i];
        return (
          <div key={i} style={{ ...col, position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, padding: "26px 30px", background: C.bg, borderRadius: 16, border: `4px dashed ${C.url}` }}>
            <div style={{ display: "flex", fontSize: MIN_FONT, fontWeight: 900, color: C.url }}>{i === 0 ? "次におすすめ" : "こちらもどうぞ"}</div>
            <div style={{ display: "flex", marginTop: 14, width: b.w - 68, fontSize: 38, lineHeight: 1.35, fontWeight: 900, color: C.white }}>{v.title}</div>
          </div>
        );
      })}
      {rings.map((p, idx) => {
        const grow = Math.round(12 + p * 84);
        const rSize = sub.size + grow;
        const op = Number(((1 - p) * 0.72).toFixed(2));
        return (
          <div key={`r${idx}`} style={{ display: "flex", position: "absolute", left: sub.x - Math.round(grow / 2), top: sub.y - Math.round(grow / 2), width: rSize, height: rSize, borderRadius: 999, border: `6px solid ${C.red}`, opacity: op }} />
        );
      })}
      <div style={{ display: "flex", position: "absolute", left: sub.x, top: sub.y, width: sub.size, height: sub.size, borderRadius: 999, background: C.barFill, border: `6px dashed ${C.line}`, alignItems: "center", justifyContent: "center", color: C.white, fontSize: 56, fontWeight: 900 }}>登録</div>
      <div style={{ display: "flex", position: "absolute", left: sub.x - 40, top: sub.y + sub.size + 16, width: sub.size + 80, justifyContent: "center", fontSize: 40, fontWeight: 900, color: C.red }}>チャンネル登録</div>
    </>
  );
}


/** 電池の形のゲージ（11/27〜・図解）。cue で1本ずつ、下から値まで満ちる（横棒と同じ伸び方・値も数え上がる） */
function Gauges({ s, t, reveal }: { s: GaugesScene; t: number; reveal: Record<string, number> }) {
  const n = s.items.length;
  const max = s.max ?? Math.max(...s.items.map((it) => it.value)) * 1.1;
  const areaH = bodyH(s.heading, s.note);
  const colW = Math.floor(INNER_W / n);
  const bodyW = Math.min(170, Math.floor(colW * 0.5));
  const capH = 22, labelH = cap(84), valueH = cap(70);
  const bodyHt = areaH - labelH - valueH - capH - 40;
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ ...row, width: INNER_W, height: areaH, alignItems: "flex-end" }}>
        {s.items.map((it, i) => {
          const p = shown(reveal, `item:${i}`, t);
          const g = (s as { grow?: Record<string, number> }).grow?.[`item:${i}`] ?? 1;
          const v = it.value * (p > 0 ? g : 0);
          const fillH = Math.round((bodyHt - 28) * Math.min(1, v / max));
          const color = it.pick ? C.red : SITE.safe;
          return (
            <div key={i} style={{ ...col, width: colW, height: areaH, alignItems: "center", justifyContent: "flex-end", opacity: p > 0 ? 1 : 0.25, ...bump(s, `item:${i}`) }}>
              <div style={{ display: "flex", height: valueH, alignItems: "flex-end", fontSize: cap(60), fontWeight: 900, color: it.pick ? C.red : C.ink, lineHeight: 1 }}>{p > 0 ? `${Math.round(v)}${s.unit}` : ""}</div>
              <div style={{ display: "flex", width: Math.round(bodyW * 0.4), height: capH, marginTop: 12, background: C.ink, borderRadius: "8px 8px 0 0" }} />
              <div style={{ display: "flex", width: bodyW, height: bodyHt, border: `8px solid ${C.ink}`, borderRadius: 20, alignItems: "flex-end", justifyContent: "center", padding: 6 }}>
                <div style={{ display: "flex", width: bodyW - 28, height: Math.max(0, fillH), background: color, borderRadius: 10 }} />
              </div>
              <div style={{ ...col, height: labelH, marginTop: 14, alignItems: "center", justifyContent: "flex-start" }}>
                <div style={{ display: "flex", fontSize: fit(it.label, colW - 16, cap(40), MIN_FONT, "ゲージの名前"), fontWeight: 900, color: C.ink, lineHeight: 1.15, whiteSpace: "nowrap" }}>{it.label}</div>
                {it.sub ? <div style={{ display: "flex", marginTop: 6, fontSize: MIN_FONT, fontWeight: 500, color: C.sub, lineHeight: 1.1, whiteSpace: "nowrap" }}>{it.sub}</div> : null}
              </div>
            </div>
          );
        })}
      </div>
      <Note text={s.note} />
    </div>
  );
}

/** スマホの画面の絵（11/27〜・図解）。左にスマホの枠と行、cue でその行に赤い枠と矢印、右に説明 */
function Screen({ s, t, reveal }: { s: ScreenScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  // 縦長のスマホ（11/27 ユーザー「横幅を小さく、もっと縦長に」）
  const phoneH = areaH - 10, phoneW = Math.round(phoneH * 0.74);
  const HEAD = 150;
  const rowH = Math.min(120, Math.floor((phoneH - HEAD - 40) / Math.max(1, s.rows.length)));
  const points = s.points ?? [];
  const on = points.map((pt, i) => ({ pt, i, p: shown(reveal, `item:${i}`, t) })).filter((x) => x.p > 0);
  const last = on[on.length - 1];
  const PX = 20, BORDER = 12;
  const textX = PX + phoneW + 190;
  const textW = INNER_W - textX;
  const rowTop = (r: number) => BORDER + HEAD + r * rowH;
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ display: "flex", position: "relative", width: INNER_W, height: areaH }}>
        <div style={{ ...col, position: "absolute", left: PX, top: 0, width: phoneW, height: phoneH, background: "#F2F2F7", border: `${BORDER}px solid ${C.ink}`, borderRadius: 48, overflow: "hidden" }}>
          <div style={{ display: "flex", alignSelf: "center", width: 110, height: 26, marginTop: 12, background: C.ink, borderRadius: 20 }} />
          <div style={{ display: "flex", height: HEAD - 38, alignItems: "center", padding: "0 24px", fontSize: Math.min(36, Math.floor((phoneW - BORDER * 2 - 48) / textEm(s.title))), fontWeight: 900, color: C.ink, whiteSpace: "nowrap" }}>{s.title}</div>
          {s.rows.map((r, j) => {
            const vf = 30, vw = r.value ? textEm(r.value) * vf + 14 : 0;
            const lf = Math.min(30, Math.floor((phoneW - BORDER * 2 - 64 - vw) / textEm(r.label)));
            return (
              <div key={j} style={{ ...row, height: rowH, margin: "0 14px", padding: "0 18px", background: C.white, borderTop: j ? `1px solid ${C.line}` : "none", justifyContent: "space-between" }}>
                <div style={{ ...col }}>
                  <div style={{ display: "flex", fontSize: lf, fontWeight: 500, color: C.ink, whiteSpace: "nowrap" }}>{r.label}</div>
                  {r.sub ? <div style={{ display: "flex", fontSize: 20, color: C.sub, whiteSpace: "nowrap" }}>{r.sub}</div> : null}
                </div>
                {r.value ? <div style={{ display: "flex", fontSize: vf, fontWeight: 700, color: C.sub, whiteSpace: "nowrap" }}>{r.value}</div> : null}
              </div>
            );
          })}
        </div>
        {on.map(({ pt, i, p }) => (
          <div key={`m${i}`} style={{ display: "flex", position: "absolute", left: PX + BORDER + 6, top: rowTop(pt.row) - 6, width: phoneW - BORDER * 2 - 12, height: rowH + 12, border: `6px solid ${C.red}`, borderRadius: 16, opacity: p }} />
        ))}
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        {last ? <img src={arrowSvg(190, 48, "left", C.red)} width={190} height={48} style={{ position: "absolute", left: PX + phoneW - 14, top: Math.round(rowTop(last.pt.row) + rowH / 2 - 24), width: 190, height: 48, opacity: last.p }} /> : null}
        <div style={{ ...col, position: "absolute", left: textX, top: 40, width: textW }}>
          {on.map(({ pt, i, p }) => (
            <div key={`t${i}`} style={{ ...col, marginBottom: 28, opacity: p, ...bump(s, `item:${i}`) }}>
              <div style={{ display: "flex", fontSize: fit(pt.text, textW, cap(56), MIN_FONT, "画面の説明"), fontWeight: 900, color: i === last?.i ? C.red : C.ink, lineHeight: 1.2 }}>{pt.text}</div>
              {pt.sub ? <div style={{ display: "flex", fontSize: fit(pt.sub, textW, Math.max(MIN_FONT + 4, cap(36)), MIN_FONT, "画面の説明の補足"), fontWeight: 500, color: C.sub, lineHeight: 1.2 }}>{pt.sub}</div> : null}
            </div>
          ))}
        </div>
      </div>
      <Note text={s.note} />
    </div>
  );
}


/** 2択のカード（11/27〜）。左右に1枚ずつ cue で出る。真ん中に VS。win の cue で勝った方に札と太い枠 */
function Versus({ s, t, reveal }: { s: VersusScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const GAP = 140;
  const cardW = Math.floor((INNER_W - GAP) / 2);
  const winOn = s.win && reveal.win !== undefined && t >= reveal.win;
  const wk = (s as { pulse?: Record<string, number> }).pulse?.win;
  const winPop = wk === undefined ? 1 : 0.5 + 0.7 * easeOut(Math.min(1, wk / 8)) - 0.2 * Math.max(0, (wk - 4) / 4);
  const card = (c: VersusScene["left"], i: number, side: "left" | "right") => {
    const p = shown(reveal, `item:${i}`, t);
    const won = winOn && s.win!.side === side;
    const lost = winOn && s.win!.side !== side;
    const img = c.src ? loadImage(c.src) : null;
    const imgH = img ? Math.round(areaH * 0.22) : 0;
    const imgW = img ? Math.round((img.w * imgH) / img.h) : 0;
    if (c.art && img) {
      // 絵と札（12/22 ユーザー「文字を減らして、バッジや図で」）
      const ah = Math.round((areaH - 36) * 0.72), aw = Math.round((img.w * ah) / img.h);
      const bw = cardW - aw - 90;
      // 札の文字の大きさは、いちばん長い札に合わせてそろえる
      const fs = Math.min(...(c.details ?? []).map((d) => fit(typeof d === "string" ? d : d.text, bw - 60, cap(46), MIN_FONT + 4, "絵の札")));
      return (
        <div style={{ ...col, width: cardW, height: areaH - 36, alignItems: "center", justifyContent: "center", background: C.rowAlt, border: `4px solid ${C.line}`, borderRadius: 28, opacity: p, ...bump(s, `item:${i}`) }}>
          <div style={{ display: "flex", fontSize: fit(c.title, cardW - 60, cap(56), MIN_FONT, "2択の題"), fontWeight: 900, color: C.ink, whiteSpace: "nowrap" }}>{c.title}</div>
          <div style={{ ...row, marginTop: 14, alignItems: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={img.src} width={aw} height={ah} style={{ width: aw, height: ah }} />
            <div style={{ ...col, width: bw, marginLeft: 30, gap: 22, alignItems: "flex-start" }}>
              {c.sub ? <div style={{ display: "flex", fontSize: cap(40), fontWeight: 700, color: C.sub }}>{c.sub}</div> : null}
              {(c.details ?? []).map((d, k) => {
                const item: Exclude<typeof d, string> = typeof d === "string" ? { text: d } : d;
                const dKey = `detail:${side}:${k}`;
                const bg = item.red ? C.red : item.ok ? SITE.safe : C.bar;
                return <div key={k} style={{ display: "flex", padding: "10px 24px", borderRadius: 16, background: bg, color: C.white, fontSize: fs, fontWeight: 900, whiteSpace: "nowrap", opacity: item.cue ? shown(reveal, dKey, t) : 1, ...bump(s, dKey) }}>{item.text}</div>;
              })}
            </div>
          </div>
        </div>
      );
    }
    return (
      <div style={{ ...col, position: "relative", width: cardW, height: areaH - 36, alignItems: "center", justifyContent: "center", paddingTop: c.crosses?.length ? 10 : 24, paddingBottom: 24, background: won ? "#FFF5F5" : C.rowAlt, border: `4px solid ${won ? C.red : C.line}`, boxShadow: won ? `0 0 0 6px ${C.red}` : "none", borderRadius: 28, opacity: p * (lost ? 0.55 : 1), ...bump(s, `item:${i}`) }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        {img ? <img src={img.src} width={imgW} height={imgH} style={{ width: imgW, height: imgH, borderRadius: 12, marginBottom: 10 }} /> : null}
        <div style={{ display: "flex", fontSize: fit(c.title, cardW - 60, cap(52), MIN_FONT, "2択の題"), fontWeight: 900, color: C.ink }}>{c.title}</div>
        <div style={{ display: "flex", marginTop: 8, fontSize: fit(c.value, cardW - 60, cap(c.details?.length ? 84 : 104), MIN_FONT, "2択の値"), fontWeight: 900, color: won ? C.red : C.ink, lineHeight: 1.18, ...bump(s, `value:${side}`) }}>{c.valueCue && t < (reveal[`value:${side}`] ?? 0) ? c.valueHide ?? "？" : c.value}</div>
        {c.sub ? <div style={{ display: "flex", marginTop: 26, fontSize: fit(c.sub, cardW - 60, cap(42), MIN_FONT + 4, "2択の補足"), fontWeight: 700, color: C.sub, lineHeight: 1.25 }}>{c.sub}</div> : null}
        {c.details?.length ? (
          <div style={{ ...col, marginTop: 24, gap: 14, alignItems: "center" }}>
            {c.details.map((d, k) => {
              const item = typeof d === "string" ? { text: d } : d;
              const dKey = `detail:${side}:${k}`;
              const dp = item.cue ? shown(reveal, dKey, t) : 1;
              const bg = item.red ? "#FEE2E2" : item.ok ? "#DCFCE7" : C.white;
              const fg = item.red ? C.red : item.ok ? SITE.safe : C.ink;
              const bd = item.red ? "#FCA5A5" : item.ok ? "#86EFAC" : C.line;
              return (
                <div key={k} style={{ display: "flex", fontSize: fit(item.text, cardW - 110, cap(36), MIN_FONT, "2択の詳細"), fontWeight: 900, color: fg, background: bg, border: `2px solid ${bd}`, padding: "6px 24px", borderRadius: 14, lineHeight: 1.2, opacity: dp, ...bump(s, dKey) }}>{item.text}</div>
              );
            })}
          </div>
        ) : null}
        {c.crosses?.length ? (
          <div style={{ ...row, marginTop: 14, gap: 14, flexWrap: "wrap", justifyContent: "center", width: cardW - 40 }}>
            {c.crosses.map((x, k) => {
              // 場所は最初から取っておき、cue で ✕ つきの言葉を出す（それまでは見せない・11/27 ユーザー）
              const at = reveal[`cross:${side}:${k}`];
              const on = at !== undefined && t >= at;
              const f = on ? Math.min(1, (t - at!) / 0.25) : 0;
              const fs = cap(40);
              const ww = Math.round(fs * textEm(x.text) + 30), hh = Math.round(fs * 1.4);
              const len = Math.round(Math.hypot(ww, hh) * 0.92);
              const bar = (deg: number) => ({ display: "flex", position: "absolute", left: Math.round(ww / 2 - len / 2), top: Math.round(hh / 2 - 6), width: len, height: 12, borderRadius: 6, background: C.red, transform: `rotate(${deg}deg) scale(${0.4 + 0.6 * easeOut(f)})` }) as const;
              return (
                <div key={k} style={{ display: "flex", position: "relative", width: ww, height: hh, alignItems: "center", justifyContent: "center", background: C.white, border: `3px solid ${C.line}`, borderRadius: 14, opacity: on ? 1 : 0 }}>
                  <div style={{ display: "flex", fontSize: fs, fontWeight: 900, color: C.sub }}>{x.text}</div>
                  {on ? <div style={bar(Math.atan2(hh, ww) * 180 / Math.PI)} /> : null}
                  {on ? <div style={bar(-Math.atan2(hh, ww) * 180 / Math.PI)} /> : null}
                </div>
              );
            })}
          </div>
        ) : null}
        {won ? <div style={{ display: "flex", position: "absolute", top: -36, padding: "4px 38px", borderRadius: 999, background: C.red, color: C.white, fontSize: cap(42), fontWeight: 900, transform: `scale(${winPop})` }}>{s.win!.label}</div> : null}
      </div>
    );
  };
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ ...row, position: "relative", width: INNER_W, height: areaH, alignItems: "flex-end" }}>
        {card(s.left, 0, "left")}
        <div style={{ display: "flex", width: GAP, justifyContent: "center", alignSelf: "center" }}>
          <div style={{ display: "flex", width: 110, height: 110, borderRadius: 999, background: C.bar, color: C.white, fontSize: 52, fontWeight: 900, alignItems: "center", justifyContent: "center", opacity: shown(reveal, "item:1", t) > 0 ? 1 : 0.3 }}>VS</div>
        </div>
        {card(s.right, 1, "right")}
      </div>
      <Note text={s.note} />
    </div>
  );
}

/** 並べる（11/27〜）。cue で1枚ずつ。出たばかりの1枚は真ん中に大きく（次の1枚が出るか LINEUP_BIG 秒たつまで）、ほかは下に並ぶ */
export const LINEUP_BIG = 2.2;
/** 大きく出した1枚が自分の場所へ戻るスライドの秒（video.tsx はこの間を毎コマ書き出す） */
export const LINEUP_SLIDE = 0.45;
function Lineup({ s, t, reveal }: { s: LineupScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const n = s.items.length;
  const GAP = 24;
  const cellW = Math.floor((INNER_W - GAP * (n - 1)) / n);
  const shownIdx = s.items.map((_, i) => i).filter((i) => shown(reveal, `item:${i}`, t) > 0);
  const latest = shownIdx[shownIdx.length - 1];
  const raw = (s as { revealRaw?: Record<string, number> }).revealRaw ?? reveal;
  const big = latest !== undefined && t - (raw[`item:${latest}`] ?? -99) < LINEUP_BIG ? latest : undefined;
  const cell = (it: LineupScene["items"][number], i: number, w: number, h: number, scale: number) => {
    const img = it.src ? loadImage(it.src) : null;
    const imgH = img ? Math.round(h * (scale > 1 ? 0.38 : 0.3)) : 0;
    const imgW = img ? Math.round((img.w * imgH) / img.h) : 0;
    return (
      <div style={{ ...col, width: w, height: h, alignItems: "center", justifyContent: "center", background: it.pick ? "#FFF5F5" : C.white, border: `${it.pick ? 8 : 4}px solid ${it.pick ? C.red : C.line}`, borderRadius: 24 }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        {img ? <img src={img.src} width={imgW} height={imgH} style={{ width: imgW, height: imgH, borderRadius: 12 }} /> : null}
        <div style={{ display: "flex", marginTop: 10, fontSize: fit(it.title, w - 30, Math.round(cap(46) * scale), MIN_FONT, "並べる題"), fontWeight: 900, color: C.ink, whiteSpace: "nowrap" }}>{it.title}</div>
        <div style={{ display: "flex", fontSize: fit(it.value, w - 30, Math.round(cap(54) * scale), MIN_FONT, "並べる値"), fontWeight: 900, color: it.pick ? C.red : C.ink, whiteSpace: "nowrap" }}>{it.value}</div>
        {it.sub ? <div style={{ display: "flex", fontSize: fit(it.sub, w - 30, Math.max(MIN_FONT + 4, Math.round(cap(32) * scale)), MIN_FONT, "並べる補足"), fontWeight: 500, color: C.sub, whiteSpace: "nowrap" }}>{it.sub}</div> : null}
      </div>
    );
  };
  const smallH = Math.round(areaH * 0.62);
  const bk = big !== undefined ? (s as { pulse?: Record<string, number> }).pulse?.[`item:${big}`] : undefined;
  const bigPop = bk === undefined ? 1 : 0.7 + 0.3 * easeOut(Math.min(1, bk / 8));
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ display: "flex", position: "relative", width: INNER_W, height: areaH }}>
        <div style={{ ...row, position: "absolute", left: 0, top: areaH - smallH, width: INNER_W, height: smallH, alignItems: "flex-end" }}>
          {s.items.map((it, i) => (
            <div key={i} style={{ display: "flex", marginLeft: i ? GAP : 0, opacity: shown(reveal, `item:${i}`, t) > 0 && i !== big ? 1 : i === big ? 0.15 : 0.12 }}>
              {cell(it, i, cellW, smallH, 1)}
            </div>
          ))}
        </div>
        {big !== undefined ? (
          <div style={{ display: "flex", position: "absolute", left: Math.round(INNER_W * 0.2), top: 0, width: Math.round(INNER_W * 0.6), height: areaH - 10, transform: `scale(${bigPop})`, boxShadow: "0 18px 40px rgba(0,0,0,0.25)", borderRadius: 24 }}>
            {cell(s.items[big], big, Math.round(INNER_W * 0.6), areaH - 10, 1.6)}
          </div>
        ) : null}
      </div>
      <Note text={s.note} />
    </div>
  );
}

/** 要点コールアウト札（12/22〜・ポジティブクライム流）: 現在表示中の callout の添字（なければ -1） */
/** 札の文字（12/22 ユーザー「もうちょっと大きく」・36→56）。下に出す章は、札の分だけ中身を縮めて重ならないようにする（calloutShrink） */
const CALLOUT_FONT = 56;
const calloutShrink = (ch: TimelineChapter) => ch.scene.type !== "until" && (ch.scene.callouts ?? []).some((c) => c.pos !== "top");
/** 札が消える秒（章の頭から）。dur だけでなく、該当するセリフを言い終わるまで確実に残す（12/28 ユーザー） */
export function calloutEnd(ch: TimelineChapter, k: number): number | null {
  const list = ch.scene.callouts;
  if (!list?.[k]) return null;
  const at = (ch.scene as { revealRaw?: Record<string, number> }).revealRaw ?? ch.scene.reveal;
  const t0 = at[`callout:${k}`];
  if (t0 === undefined) return null;
  const next = k + 1 < list.length ? at[`callout:${k + 1}`] : undefined;
  const line = ch.lines.find((l) => l.text.includes(list[k].cue)) ?? ch.lines.find((l) => t0 >= l.start - ch.start - 0.05 && t0 <= l.end - ch.start + 0.05);
  const lineEnd = line ? line.end - ch.start : t0;
  const minEnd = Math.max(t0 + (list[k].dur ?? 5.0), lineEnd + 0.35);
  return Math.min(next !== undefined && next > t0 ? next : Infinity, minEnd, ch.end - ch.start);
}
/** いま出ている札と、消える秒（章の頭から） */
function calloutNow(ch: TimelineChapter, local: number): { k: number; end: number } | null {
  const list = ch.scene.callouts;
  if (!list?.length) return null;
  // 書き出し（instant）の reveal は ±1000 に置き換わっている。消える時刻の計算には元の秒（revealRaw）を使う
  const at = (ch.scene as { revealRaw?: Record<string, number> }).revealRaw ?? ch.scene.reveal;
  for (let k = 0; k < list.length; k++) {
    const t0 = at[`callout:${k}`];
    if (t0 === undefined) continue;
    const end = calloutEnd(ch, k);
    if (end !== null && local >= t0 - 0.002 && local < end) return { k, end };
  }
  return null;
}
export const calloutAt = (ch: TimelineChapter, local: number): number => calloutNow(ch, local)?.k ?? -1;
/** 札が消える動き（12/22 ユーザー）: 終わりの CALLOUT_OUT コマで、縮みながら画面の端へずれて薄れる。0＝まだ・1…＝何コマ目か */
export const CALLOUT_OUT = 10;
export function calloutOut(ch: TimelineChapter, local: number): number {
  const c = calloutNow(ch, local);
  return c ? Math.max(0, CALLOUT_OUT - Math.floor((c.end - local) * FPS + 1e-3)) : 0;
}

/** カードの上に重ねるもの（11/27〜）: 出典カード（右下）・はんこ（右上に斜め）・要点コールアウト札（下部中央） */
function Overlays({ ch, t }: { ch: TimelineChapter; t: number }) {
  const s = ch.scene as typeof ch.scene & { pulse?: Record<string, number> };
  const r = s.reveal;
  const src = s.source && r.source !== undefined && t >= r.source ? s.source : null;
  const stp = s.stamp && r.stamp !== undefined && t >= r.stamp ? s.stamp : null;
  const coIdx = calloutAt(ch, t);
  const co = coIdx >= 0 ? s.callouts![coIdx] : null;
  const sk = s.pulse?.stamp;
  // はんこ: 大きく出て 0.27 秒で押される（2.2 倍 → 1 倍）
  const stampScale = sk === undefined ? 1 : 2.2 - 1.2 * easeOut(Math.min(1, sk / 8));
  const srcK = s.pulse?.source;
  const srcDy = srcK === undefined ? 0 : Math.round(40 * (1 - easeOut(Math.min(1, srcK / 8))));
  const coK = coIdx >= 0 ? s.pulse?.[`callout:${coIdx}`] : undefined;
  const coOut = Math.pow(Math.min(1, calloutOut(ch, t) / CALLOUT_OUT), 2);
  const coScale = (coK === undefined ? 1 : 0.88 + 0.12 * easeOut(Math.min(1, coK / 6))) * (1 - 0.15 * coOut);
  if (!src && !stp && !co) return null;
  const coBorder = co?.color === "cyan" ? "#38BDF8" : co?.color === "red" ? "#EF4444" : "#F59E0B";
  const coAccent = co?.color === "cyan" ? "#7DD3FC" : co?.color === "red" ? "#FCA5A5" : "#FDE047";
  return (
    <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: CARD.w, height: CARD.h }}>
      {co ? (() => {
        const idx = co.accent ? co.text.indexOf(co.accent) : -1;
        const parts = idx >= 0 && co.accent
          ? [
              { s: co.text.slice(0, idx), hi: false },
              { s: co.accent, hi: true },
              { s: co.text.slice(idx + co.accent.length), hi: false },
            ].filter((x) => x.s)
          : [{ s: co.text, hi: false }];
        const isTop = co.pos === "top" || (!co.pos && ch.scene.type === "until");
        return (
          <div style={{ display: "flex", position: "absolute", left: 0, ...(isTop ? { top: 14, paddingLeft: 28, justifyContent: "flex-start" } : { bottom: 8, justifyContent: "center" }), width: CARD.w }}>
            <div style={{ display: "flex", alignItems: "center", padding: "10px 30px", borderRadius: 999, background: "rgba(15,23,42,0.93)", border: `4px solid ${coBorder}`, boxShadow: "0 10px 28px rgba(15,23,42,0.38)", fontSize: Math.min(CALLOUT_FONT, Math.floor((CARD.w - 140) / textEm(co.text))), fontWeight: 900, lineHeight: 1.1, whiteSpace: "nowrap", opacity: (1 - coOut) * (coK === undefined ? 1 : Math.min(1, (coK + 1) / 5)), transform: `translateY(${Math.round((isTop ? -30 : 30) * coOut)}px) scale(${coScale})` }}>
              {parts.map((pt, k) => (
                <div key={k} style={{ display: "flex", whiteSpace: "pre", color: pt.hi ? coAccent : "#FFFFFF" }}>{pt.s}</div>
              ))}
            </div>
          </div>
        );
      })() : null}
      {src ? (
        <div style={{ ...col, position: "absolute", left: src.x !== undefined ? Math.round(CARD.w * src.x) : CARD.w - Math.round(CARD.w * 0.42) - 30, top: src.y !== undefined ? Math.round(CARD.h * src.y) : CARD.h - 150, width: Math.round(CARD.w * 0.42), padding: "14px 24px", background: C.white, border: `4px solid ${C.bar}`, borderRadius: 18, boxShadow: "0 10px 26px rgba(0,0,0,0.22)", transform: `translateY(${srcDy}px)` }}>
          <div style={{ display: "flex", fontSize: MIN_FONT, fontWeight: 900, color: C.ink, lineHeight: 1.25 }}>{src.text}</div>
          <div style={{ display: "flex", marginTop: 6, fontSize: MIN_FOOT, fontWeight: 500, color: C.sub }}>{`出典：${src.from}`}</div>
        </div>
      ) : null}
      {stp ? (() => {
        const size = stp.size ?? 250;
        const left = stp.x !== undefined ? Math.round(CARD.w * stp.x) : CARD.w - size - 70;
        const top = stp.y !== undefined ? Math.round(CARD.h * stp.y) : 110;
        const lines = stp.text.split("／");
        const longest = Math.max(...lines.map((x) => textEm(x)));
        if (stp.style === "square") {
          const w = Math.round(size * 1.25), h = Math.round(size * 0.78);
          return (
            <div style={{ display: "flex", position: "absolute", left, top, width: w, height: h, border: `${Math.round(size / 18)}px solid ${C.red}`, borderRadius: 18, background: "rgba(255,255,255,0.88)", alignItems: "center", justifyContent: "center", flexDirection: "column", transform: `rotate(-8deg) scale(${stampScale})`, color: C.red, fontSize: Math.min(76, Math.floor((w - 50) / longest)), fontWeight: 900, lineHeight: 1.08 }}>
              {lines.map((x, k) => <div key={k} style={{ display: "flex" }}>{x}</div>)}
            </div>
          );
        }
        if (stp.style === "ribbon") {
          const fs = Math.min(64, Math.round(size / 3.6));
          return (
            <div style={{ display: "flex", position: "absolute", left, top, alignItems: "center", padding: `${Math.round(fs * 0.35)}px ${Math.round(fs * 1.1)}px`, borderRadius: 999, background: C.red, color: C.white, fontSize: fs, fontWeight: 900, boxShadow: "0 10px 22px rgba(160,20,20,0.35)", transform: `rotate(-4deg) scale(${stampScale})`, whiteSpace: "nowrap" }}>
              <div style={{ display: "flex", marginRight: Math.round(fs * 0.3) }}>★</div>
              {lines.join("")}
            </div>
          );
        }
        const stampFs = Math.min(44, Math.max(20, Math.floor((size * 0.72) / Math.max(3, longest * 0.78))));
        const stampStroke = "-2px -2px 0 #fff, 2px -2px 0 #fff, -2px 2px 0 #fff, 2px 2px 0 #fff, 0 -2px 0 #fff, 0 2px 0 #fff, -2px 0 0 #fff, 2px 0 0 #fff";
        return (
          <div style={{ display: "flex", position: "absolute", left, top, width: size, height: size, borderRadius: 999, border: `${Math.round(size / 16)}px solid ${C.red}`, background: "rgba(255,255,255,0.94)", alignItems: "center", justifyContent: "center", transform: `rotate(-14deg) scale(${stampScale})` }}>
            <div style={{ display: "flex", width: Math.round(size * 0.8), height: Math.round(size * 0.8), borderRadius: 999, border: `5px solid ${C.red}`, alignItems: "center", justifyContent: "center", textAlign: "center", padding: 4, color: C.red, fontSize: stampFs, fontWeight: 900, lineHeight: 1.08, textShadow: stampStroke, whiteSpace: "nowrap", flexDirection: "column" }}>{lines.map((x, k) => <div key={k} style={{ display: "flex" }}>{x}</div>)}</div>
          </div>
        );
      })() : null}
    </div>
  );
}

/** 思考の吹き出し（11/27〜）: 話し手の立ち絵の上に、もこもこの吹き出し（丸を重ねる）と小さい丸2つ。cue から、その台詞が終わるまで */
export function thinkOn(ch: TimelineChapter, local: number): boolean {
  const s = ch.scene;
  if (!s.think || s.reveal.think === undefined || local < s.reveal.think) return false;
  const l = ch.lines.find((x) => x.start - ch.start <= s.reveal.think! + 0.01 && x.end - ch.start > s.reveal.think!);
  return l ? local < l.end - ch.start + 0.6 : local < s.reveal.think + 3;
}
function ThinkBubble({ ch, t }: { ch: TimelineChapter; t: number }) {
  const s = ch.scene;
  if (!s.think || !thinkOn(ch, t)) return null;
  const left = (s.think.who ?? "ずんだもん") === "ずんだもん";
  const W0 = 760, H0 = 220;
  const x = left ? 40 : W - W0 - 40;
  const y = L.art.y - H0 - 70;
  const puff = [[0.08, 0.42, 0.34], [0.26, 0.2, 0.42], [0.5, 0.16, 0.44], [0.74, 0.22, 0.4], [0.9, 0.46, 0.32], [0.5, 0.62, 0.5], [0.24, 0.66, 0.36], [0.76, 0.66, 0.36]];
  return (
    <div style={{ display: "flex", position: "absolute", left: x, top: y, width: W0, height: H0 + 70 }}>
      {puff.map(([px, py, pr], k) => (
        <div key={k} style={{ display: "flex", position: "absolute", left: Math.round(px * W0 - pr * H0), top: Math.round(py * H0 - pr * H0), width: Math.round(pr * H0 * 2), height: Math.round(pr * H0 * 2), borderRadius: 999, background: C.white, border: `5px solid ${C.ink}` }} />
      ))}
      {puff.map(([px, py, pr], k) => (
        <div key={`f${k}`} style={{ display: "flex", position: "absolute", left: Math.round(px * W0 - pr * H0) + 5, top: Math.round(py * H0 - pr * H0) + 5, width: Math.round(pr * H0 * 2) - 10, height: Math.round(pr * H0 * 2) - 10, borderRadius: 999, background: C.white }} />
      ))}
      <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: W0, height: H0, alignItems: "center", justifyContent: "center", paddingTop: 10 }}><div style={{ display: "flex", padding: "4px 18px", background: C.white, borderRadius: 16, fontSize: s.think.text.length > 12 ? 40 : 48, fontWeight: 900, color: C.ink }}>{s.think.text}</div></div>
      <div style={{ display: "flex", position: "absolute", left: left ? 90 : W0 - 130, top: H0 + 6, width: 40, height: 40, borderRadius: 999, background: C.white, border: `5px solid ${C.ink}` }} />
      <div style={{ display: "flex", position: "absolute", left: left ? 60 : W0 - 84, top: H0 + 46, width: 24, height: 24, borderRadius: 999, background: C.white, border: `4px solid ${C.ink}` }} />
    </div>
  );
}


/** 線グラフが左から描かれる（11/27〜・図解）。draw の cue から TREND_SEC 秒で右端まで。先頭の点に今の値 */
export const TREND_SEC = 2.4;
function Trend({ s, t, reveal }: { s: TrendScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const raw = (s as { revealRaw?: Record<string, number> }).revealRaw ?? reveal;
  const t0 = raw.draw ?? 0;
  const prog = Math.max(0, Math.min(1, (t - t0) / TREND_SEC));
  const pe = easeOut(prog);
  const all = s.series.flatMap((x) => x.points.map((p) => p[1]));
  const lo = Math.min(...all), hi = Math.max(...all);
  const pad = (hi - lo) * 0.25 || hi * 0.05;
  // 縦軸（12/12 ユーザー「縦軸も書いて」）: 1・2・5 の切りのいい目盛りに広げ、左に値を出す
  const rough = (hi - lo + pad * 2) / 4;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= rough) ?? 10 * mag;
  const vmin = Math.floor((lo - pad * 0.5) / step) * step, vmax = Math.ceil((hi + pad * 0.5) / step) * step;
  const ticks: number[] = []; for (let v = vmin; v <= vmax + step / 2; v += step) ticks.push(v);
  const tickLabel = (v: number) => (s.unit === "円" && v >= 10000 ? `${+(v / 10000).toFixed(2)}万円` : `${v.toLocaleString("ja-JP")}${s.unit}`);
  const AXIS_FS = cap(36), DATE_FS = cap(40);
  const AXIS_W = Math.max(...ticks.map((v) => Math.ceil(textEm(tickLabel(v)) * AXIS_FS))) + 24;
  const W0 = INNER_W - 260 - AXIS_W, H0 = areaH - 90, X0 = 20, Y0 = 20;
  const n = s.series[0].points.length;
  const xAt = (i: number) => X0 + (W0 * i) / Math.max(1, n - 1);
  const yAt = (v: number) => Y0 + H0 * (1 - (v - vmin) / (vmax - vmin));
  const colors = [C.barFill, C.red, SITE.safe];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W0 + 40}" height="${H0 + 40}" viewBox="0 0 ${W0 + 40} ${H0 + 40}">`;
  for (const v of ticks) { const y = yAt(v); svg += `<line x1="${X0}" y1="${y}" x2="${X0 + W0}" y2="${y}" stroke="#E2E5EE" stroke-width="2"/>`; }
  const heads: { x: number; y: number; v: number; c: string; label: string }[] = [];
  s.series.forEach((ser, k) => {
    const upto = pe * (n - 1);
    const pts: string[] = [];
    for (let i = 0; i <= Math.floor(upto); i++) pts.push(`${xAt(i).toFixed(1)},${yAt(ser.points[i][1]).toFixed(1)}`);
    let hx = xAt(Math.floor(upto)), hv = ser.points[Math.floor(upto)][1];
    if (upto < n - 1) {
      const i = Math.floor(upto), f = upto - i;
      hv = ser.points[i][1] + (ser.points[i + 1][1] - ser.points[i][1]) * f;
      hx = xAt(i) + (xAt(i + 1) - xAt(i)) * f;
      pts.push(`${hx.toFixed(1)},${yAt(hv).toFixed(1)}`);
    }
    const c = ser.color ?? colors[k % colors.length];
    if (pts.length > 1) svg += `<polyline points="${pts.join(" ")}" fill="none" stroke="${c}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>`;
    svg += `<circle cx="${hx}" cy="${yAt(hv)}" r="14" fill="${c}" stroke="#fff" stroke-width="5"/>`;
    heads.push({ x: hx, y: yAt(hv), v: hv, c, label: ser.label });
  });
  svg += `</svg>`;
  const uri = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ display: "flex", position: "relative", width: INNER_W, height: areaH }}>
        {ticks.map((v) => (
          <div key={v} style={{ display: "flex", position: "absolute", left: 0, width: AXIS_W - 16, justifyContent: "flex-end", top: Math.round(yAt(v) - AXIS_FS * 0.62), fontSize: AXIS_FS, color: C.sub, fontWeight: 700, whiteSpace: "nowrap" }}>{tickLabel(v)}</div>
        ))}
        <div style={{ display: "flex", position: "absolute", left: AXIS_W, top: 0, width: INNER_W - AXIS_W, height: areaH }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={uri} width={W0 + 40} height={H0 + 40} style={{ position: "absolute", left: 0, top: 0, width: W0 + 40, height: H0 + 40 }} />
        {/* 下の日付（12/12 ユーザー「大きく」）: 全部の点に出す */}
        {s.series[0].points.map((pt, i) => (
          <div key={i} style={{ display: "flex", position: "absolute", left: Math.round(xAt(i) - DATE_FS * 1.3), width: Math.round(DATE_FS * 2.6), justifyContent: i === 0 ? "flex-start" : i === n - 1 ? "flex-end" : "center", top: H0 + 34, fontSize: DATE_FS, color: C.sub, fontWeight: 700, whiteSpace: "nowrap" }}>{pt[0]}</div>
        ))}
        {prog > 0 ? heads.map((h, k) => (
          <div key={k} style={{ ...col, position: "absolute", left: Math.min(INNER_W - AXIS_W - 320, h.x + 26), top: Math.round(h.y - 46), padding: "6px 16px", borderRadius: 12, background: h.c, color: C.white }}>
            {s.series.length > 1 ? <div style={{ display: "flex", fontSize: cap(38), fontWeight: 700 }}>{h.label}</div> : null}
            <div style={{ display: "flex", fontSize: cap(44), fontWeight: 900, lineHeight: 1.05 }}>{`${Math.round(h.v).toLocaleString("ja-JP")}${s.unit}`}</div>
          </div>
        )) : null}
        {prog > 0 ? (
          <div style={{ display: "flex", position: "absolute", left: X0 + 4, top: Math.round(yAt(s.series[0].points[0][1]) - 64), padding: "4px 14px", borderRadius: 10, background: C.white, border: `3px solid ${C.line}`, fontSize: cap(34), fontWeight: 900, color: C.sub }}>{`${s.series[0].points[0][1].toLocaleString("ja-JP")}${s.unit}`}</div>
        ) : null}
        {(s.pins ?? []).map((m, k) => {
          const i = s.series[0].points.findIndex((pt) => pt[0] === m.at);
          if (i < 0 || pe * (n - 1) < i) return null;
          const v = s.series[0].points[i][1];
          const fs = cap(44);
          const w = Math.ceil(textEm(m.text) * fs) + 36;
          return (
            <div key={`m${k}`} style={{ display: "flex", position: "absolute", left: Math.round(xAt(i) - w / 2), top: Math.round(m.below ? yAt(v) + 26 : yAt(v) - fs * 1.4 - 30), padding: "4px 18px", borderRadius: 12, background: C.white, border: `4px solid ${C.red}`, fontSize: fs, fontWeight: 900, color: C.red, whiteSpace: "nowrap" }}>{m.text}</div>
          );
        })}
        {s.callout && prog >= 1 ? (
          <div style={{ display: "flex", position: "absolute", left: Math.round(W0 * 0.32), top: s.callout.at === undefined ? 10 : Math.round(yAt(s.callout.at) - cap(48) * 0.75 - 10), padding: "10px 26px", borderRadius: 16, background: C.red, color: C.white, fontSize: cap(48), fontWeight: 900, transform: `scale(${(() => { const k = (s as { pulse?: Record<string, number> }).pulse?.callout; return k === undefined ? 1 : 0.6 + 0.4 * easeOut(Math.min(1, k / 8)); })()})` }}>{s.callout.text}</div>
        ) : null}
        </div>
      </div>
      <Note text={s.note} />
    </div>
  );
}

/** 分かれ道（11/27〜・図解）: 上に問いの箱、cue で下の答えへ矢印が1本ずつ伸びる */
function Flow({ s, t, reveal }: { s: FlowScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const n = s.branches.length;
  const qW = Math.round(INNER_W * 0.5), qH = 120;
  const GAP = 40;
  const bW = Math.floor((INNER_W - GAP * (n - 1)) / n), bH = Math.round(areaH * (s.branches.some((b) => b.mark) ? 0.5 : 0.42));
  // 答えと補足の文字の大きさは全部のカードでそろえる（いちばん長い答えに合わせる・12/6 ユーザー）
  const ansFs = Math.min(...s.branches.map((b) => fit(b.answer, bW - (b.mark ? 96 : 40), cap(b.mark ? 68 : 64), MIN_FONT, "分かれ道の答え")));
  const subFs = Math.min(...s.branches.map((b) => (b.sub ? fit(b.sub, bW - 40, Math.max(MIN_FONT + 4, cap(36)), MIN_FONT, "分かれ道の補足") : 999)));
  const bY = areaH - bH - 10;
  const qX = Math.round((INNER_W - qW) / 2);
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ display: "flex", position: "relative", width: INNER_W, height: areaH }}>
        <div style={{ display: "flex", position: "absolute", left: qX, top: 0, width: qW, height: qH, borderRadius: 24, background: C.bar, color: C.white, alignItems: "center", justifyContent: "center", fontSize: fit(s.q, qW - 40, cap(56), MIN_FONT, "分かれ道の問い"), fontWeight: 900 }}><div style={{ display: "flex", marginLeft: optShift(s.q, fit(s.q, qW - 40, cap(56), MIN_FONT, "分かれ道の問い")) * 2 }}>{s.q}</div></div>
        {s.branches.map((b, i) => {
          const p = shown(reveal, `item:${i}`, t);
          const bx = i * (bW + GAP);
          const cx = bx + bW / 2;
          // 矢印が問いから答えへ伸び（前半）、着いたら札とカードが出る（後半）。最初から出ている枝は動かさない（12/22）
          const rawAt = ((s as { revealRaw?: Record<string, number> }).revealRaw ?? reveal)[`item:${i}`] ?? 0;
          const u = rawAt > 0 ? clamp01(((t - rawAt) * FPS + 1) / GROW) : 1;
          const cardP = easeOut(clamp01((u - 0.35) / 0.65)), arrowP = s.preview ? 1 : Math.max(0.08, easeOut(clamp01(u / 0.55)));
          const wait = !!s.preview && p <= 0, boxP = s.preview ? 1 : cardP; // preview: 分かれ先の名前を最初から出し、答えは「？」（1/2）
          const later = s.keepAll ? 0 : Math.max(0, ...s.branches.map((_, j) => (j > i ? shown(reveal, `item:${j}`, t) : 0)));
          // 問いの箱の下から答えの箱の上へ、斜めの線（SVG）
          const x1 = qX + qW / 2 + (i - (n - 1) / 2) * 60, y1 = qH;
          const x2 = cx, y2 = bY - 4;
          const minX = Math.min(x1, x2) - 30, wS = Math.abs(x2 - x1) + 60, hS = y2 - y1;
          const len = Math.hypot(x2 - x1, hS);
          const ang = Math.atan2(hS, x2 - x1);
          const ex = x1 + (x2 - x1) * arrowP - minX, ey = hS * arrowP;
          const ah = 30;
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${wS}" height="${hS}" viewBox="0 0 ${wS} ${hS}"><line x1="${x1 - minX}" y1="0" x2="${ex - Math.cos(ang) * ah * 0.8}" y2="${ey - Math.sin(ang) * ah * 0.8}" stroke="${C.red}" stroke-width="10" stroke-linecap="round"/><path d="M${ex},${ey} L${ex - Math.cos(ang - 0.45) * ah},${ey - Math.sin(ang - 0.45) * ah} L${ex - Math.cos(ang + 0.45) * ah},${ey - Math.sin(ang + 0.45) * ah} Z" fill="${C.red}"/></svg>`;
          void len;
          return (
            <div key={i} style={{ display: "flex", position: "absolute", left: 0, top: 0, width: INNER_W, height: areaH, opacity: (p > 0 || s.preview ? 1 : 0) * (1 - 0.65 * later) }}>
              {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
              <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} width={wS} height={hS} style={{ position: "absolute", left: Math.round(minX), top: y1, width: wS, height: hS }} />
              <div style={{ display: "flex", position: "absolute", left: Math.round(x1 + (x2 - x1) * 0.8 - pillW(b.label) / 2), top: Math.round(y1 + (y2 - y1) * 0.8 - 44), width: pillW(b.label), height: 72, opacity: boxP, borderRadius: 999, background: C.white, border: `4px solid ${C.red}`, color: C.red, alignItems: "center", justifyContent: "center", fontSize: PILL_FONT, fontWeight: 900 }}>{b.label}</div>
              <div style={{ ...col, position: "absolute", left: bx, top: bY, width: bW, height: bH, borderRadius: 24, border: `6px solid ${b.pick ? C.red : C.line}`, background: b.pick ? "#FFF5F5" : C.rowAlt, alignItems: "center", justifyContent: "center", opacity: boxP, transform: `translateY(${Math.round((1 - boxP) * ITEM_Y)}px)`, ...((s as { shake?: Record<string, number> }).shake?.[`item:${i}`] === undefined ? {} : bump(s, `item:${i}`)) }}>
                {b.mark && !wait ? <div style={{ display: "flex", marginBottom: 26 }}><Mark v={b.mark} size={Math.round(bH * 0.32)} /></div> : null}
                <div style={{ display: "flex", fontSize: wait ? cap(90) : ansFs, fontWeight: 900, color: wait ? C.sub : b.pick ? C.red : C.ink }}>{wait ? "？" : b.answer}</div>
                {b.sub && !wait ? <div style={{ display: "flex", marginTop: 10, fontSize: subFs, fontWeight: 500, color: C.sub }}>{b.sub}</div> : null}
              </div>
            </div>
          );
        })}
      </div>
      <Note text={s.note} />
    </div>
  );
}


/** 困りごとのカード（11/27〜・タコの冒頭の型）: 左に人（いらすとや）と名札、右に困りごとが cue で1つずつ */
function Problems({ s, t, reveal }: { s: ProblemsScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const leftW = Math.round(INNER_W * 0.36);
  const img = s.img ? loadImage(s.img) : null;
  const ih = Math.round(areaH * 0.7);
  const iw = img ? Math.round((img.w * ih) / img.h) : 0;
  const textW = INNER_W - leftW - 40;
  const rowH = Math.min(cap(130), Math.floor((areaH - 20) / Math.max(1, s.items.length)));
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ ...row, width: INNER_W, height: areaH, alignItems: "flex-start" }}>
        <div style={{ ...col, width: leftW, height: areaH, alignItems: "center", justifyContent: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          {img ? <img src={img.src} width={iw} height={ih} style={{ width: iw, height: ih }} /> : null}
          {(() => { const fs = fit(s.who, leftW - 20, cap(40), MIN_FONT, "困りごとの名札"); const sh = optShift(s.who, fs); return <div style={{ display: "flex", marginTop: 10, padding: `8px ${34 + Math.max(0, -sh)}px 8px ${34 + Math.max(0, sh) * 2}px`, borderRadius: 999, background: C.bar, color: C.white, fontSize: fs, fontWeight: 900, whiteSpace: "nowrap" }}>{s.who}</div>; })()}
        </div>
        <div style={{ ...col, width: textW, marginLeft: 40, height: areaH, justifyContent: "center" }}>
          {s.items.map((it, i) => {
            const p = shown(reveal, `item:${i}`, t);
            return (
              <div key={i} style={{ ...row, width: textW, height: rowH, opacity: p, ...bump(s, `item:${i}`) }}>
                <div style={{ ...col, width: 78, height: 78, borderRadius: 999, background: C.red, alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <div style={{ display: "flex", width: 11, height: 32, borderRadius: 6, background: C.white }} />
                  <div style={{ display: "flex", width: 11, height: 11, marginTop: 6, borderRadius: 999, background: C.white }} />
                </div>
                <div style={{ display: "flex", marginLeft: 26, fontSize: fit(it.text, textW - 110, Math.min(cap(60), Math.floor(rowH * 0.55)), MIN_FONT, "困りごと"), fontWeight: 900, color: C.ink, whiteSpace: "nowrap" }}>{it.text}</div>
              </div>
            );
          })}
        </div>
      </div>
      <Note text={s.note} />
    </div>
  );
}

/** 積み上げの総額（11/27〜・タコの「2年でいくら？」）: 縦の棒を部分ごとに積む。minus は斜線（下取り・売って戻る分）。diff の cue で2本の差に点線と札 */
function Costs({ s, t, reveal }: { s: CostsScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const n = s.items.length;
  const colW = Math.floor(INNER_W / n);
  const barW = Math.min(260, Math.floor(colW * 0.5));
  const labelH = cap(60), topPad = 80;
  const plotH = areaH - labelH - topPad - 10;
  const total = (it: CostsScene["items"][number]) => it.parts.filter((p) => !p.minus).reduce((a, p) => a + p.value, 0);
  const max = Math.max(...s.items.map(total)) * 1.05;
  const yOf = (v: number) => topPad + plotH * (1 - v / max);
  const colors = [C.barFill, "#E08A1E", SITE.safe, "#7A5AF8"];
  // 斜線（satori はくり返しのグラデーションを読めないので SVG の模様で）
  const hatchImg = (w: number, h: number, c: string) => {
    const W1 = Math.max(1, Math.round(w)), H1 = Math.max(1, Math.round(h));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W1}" height="${H1}"><defs><pattern id="p" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="20" fill="${c}"/></pattern></defs><rect width="${W1}" height="${H1}" fill="#ffffff"/><rect width="${W1}" height="${H1}" fill="url(#p)"/></svg>`;
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  };
  const diffOn = s.diff && reveal.diff !== undefined && t >= reveal.diff;
  const dk = (s as { pulse?: Record<string, number> }).pulse?.diff;
  const dPop = dk === undefined ? 1 : 0.6 + 0.4 * easeOut(Math.min(1, dk / 8));
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ display: "flex", position: "relative", width: INNER_W, height: areaH }}>
        {s.items.map((it, i) => {
          const p = shown(reveal, `item:${i}`, t);
          const g = (s as { grow?: Record<string, number> }).grow?.[`item:${i}`] ?? 1;
          const cx = colW * i + colW / 2;
          let acc = 0;
          const segs = it.parts.filter((q) => !q.minus).map((q, k) => {
            const y1 = yOf((acc + q.value) * g), y0 = yOf(acc * g);
            acc += q.value;
            return <div key={k} style={{ display: "flex", position: "absolute", left: Math.round(cx - barW / 2), top: Math.round(y1), width: barW, height: Math.max(0, Math.round(y0 - y1)), background: q.color ?? colors[k % colors.length], borderTop: "3px solid #fff" }} />;
          });
          const tot = total(it);
          const minus = it.parts.filter((q) => q.minus);
          let macc = tot;
          const msegs = minus.map((q, k) => {
            const y0 = yOf(macc * g), y1 = yOf((macc - q.value) * g);
            macc -= q.value;
            const hh = Math.max(1, Math.round(y1 - y0));
            // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
            return <img key={`m${k}`} src={hatchImg(barW - 16, hh, q.color ?? SITE.safe)} width={barW - 16} height={hh} style={{ position: "absolute", left: Math.round(cx - barW / 2) + 8, top: Math.round(y0), width: barW - 16, height: hh }} />;
          });
          return (
            <div key={i} style={{ display: "flex", position: "absolute", left: 0, top: 0, width: INNER_W, height: areaH, opacity: p > 0 ? 1 : 0.18 }}>
              {segs}
              {msegs}
              <div style={{ display: "flex", position: "absolute", left: Math.round(cx - 160), top: Math.round(yOf(tot * g)) - 78, width: 320, justifyContent: "center", fontSize: cap(48), fontWeight: 900, color: it.pick ? C.red : C.ink, whiteSpace: "nowrap" }}>{p > 0 ? `${Math.round(tot * g).toLocaleString("ja-JP")}${s.unit}` : ""}</div>
              <div style={{ display: "flex", position: "absolute", left: Math.round(cx - colW / 2), top: areaH - labelH, width: colW, justifyContent: "center", fontSize: fit(it.label, colW - 20, cap(44), MIN_FONT, "総額の名前"), fontWeight: 900, color: C.ink }}>{it.label}</div>
            </div>
          );
        })}
        {diffOn ? (() => {
          const a = s.items[s.diff!.from], b = s.items[s.diff!.to];
          const ya = yOf(total(a)), yb = yOf(total(b));
          const xa = colW * s.diff!.from + colW / 2 + barW / 2 + 20, xb = colW * s.diff!.to + colW / 2 - barW / 2 - 20;
          const yTop = Math.min(ya, yb), yBot = Math.max(ya, yb);
          return (
            <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: INNER_W, height: areaH }}>
              <div style={{ display: "flex", position: "absolute", left: Math.round(Math.min(xa, xb)), top: Math.round(ya), width: Math.round(Math.abs(xb - xa)), height: 0, borderTop: `5px dashed ${C.red}` }} />
              <div style={{ display: "flex", position: "absolute", left: Math.round(xb - 4), top: Math.round(yTop), width: 0, height: Math.round(yBot - yTop), borderLeft: `5px dashed ${C.red}` }} />
              <div style={{ display: "flex", position: "absolute", left: Math.round(colW * s.diff!.to + colW / 2 - (s.diff!.label.length * cap(46) * 0.62 + 44) / 2), top: Math.round(Math.max(yTop + 30, (yTop + yBot) / 2 - 36)), whiteSpace: "nowrap", padding: "8px 22px", borderRadius: 14, background: C.red, color: C.white, fontSize: cap(46), fontWeight: 900, transform: `scale(${dPop})` }}>{s.diff!.label}</div>
            </div>
          );
        })() : null}
        {s.legend ? (
          <div style={{ ...row, position: "absolute", left: 0, top: 0, width: INNER_W, justifyContent: "flex-end" }}>
            {s.legend.map((lg, k) => (
              <div key={k} style={{ ...row, marginLeft: 28 }}>
                {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                {lg.minus ? <img src={hatchImg(30, 30, lg.color)} width={30} height={30} style={{ width: 30, height: 30, borderRadius: 6 }} /> : <div style={{ display: "flex", width: 30, height: 30, borderRadius: 6, background: lg.color }} />}
                <div style={{ display: "flex", marginLeft: 10, fontSize: MIN_FOOT, fontWeight: 700, color: C.sub }}>{lg.label}</div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      <Note text={s.note} />
    </div>
  );
}


/** 年表（11/27〜・タコの年表の型）: 機種ごとの横の帯（from 年 → to 年）。sweep の cue で「今日」の縦線が左から右へ進み、各行に「◯年目」の札 */
export const YEARS_SEC = 2.0;
export const YEARS_EXT_SEC = 0.7;
function Years({ s, t, reveal }: { s: YearsScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const raw = (s as { revealRaw?: Record<string, number> }).revealRaw ?? reveal;
  const LABEL = 300, R = 40, axisH = 56;
  const W0 = INNER_W - LABEL - R;
  const rowH = Math.min(cap(110), Math.floor((areaH - axisH - 20) / s.rows.length));
  const xOf = (y: number) => LABEL + (W0 * (y - s.start)) / (s.end - s.start);
  const sw = raw.sweep !== undefined ? Math.max(0, Math.min(1, (t - raw.sweep) / YEARS_SEC)) : 0;
  const ext = raw.sweep !== undefined ? Math.max(0, Math.min(1, (t - (raw.sweep + YEARS_SEC)) / 0.7)) : 0;
  const nowY = s.start + (s.today - s.start) * easeOut(sw);
  const years: number[] = [];
  for (let y = Math.ceil(s.start); y <= s.end; y++) years.push(y);
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ display: "flex", position: "relative", width: INNER_W, height: areaH }}>
        {years.map((y) => (
          <div key={y} style={{ display: "flex", position: "absolute", left: Math.round(xOf(y)) - 1, top: 0, width: 2, height: areaH - axisH, background: C.line }} />
        ))}
        {years.map((y) => (
          <div key={`l${y}`} style={{ display: "flex", position: "absolute", left: Math.round(xOf(y)) - 40, top: areaH - axisH + 8, width: 80, justifyContent: "center", fontSize: MIN_FOOT, fontWeight: 700, color: C.sub }}>{String(y)}</div>
        ))}
        {s.rows.map((r, i) => {
          const p = shown(reveal, `item:${i}`, t);
          const y0 = 10 + i * rowH;
          const x0 = xOf(r.from), x1 = xOf(Math.min(r.to ?? s.today, nowY > r.from ? Math.max(r.from, nowY) : r.from));
          const xEnd = r.to && r.to > s.today ? xOf(Math.min(s.end, r.to)) : x1;
          const xExt = x1 + (xEnd - x1) * easeOut(ext);
          const age = Math.max(0, Math.floor(nowY - r.from) + 1);
          const badge = r.after ? `${age}年目・${r.after}` : `${age}年目`;
          return (
            <div key={i} style={{ display: "flex", position: "absolute", left: 0, top: y0, width: INNER_W, height: rowH, opacity: p > 0 ? 1 : 0.15 }}>
              <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: LABEL - 20, height: rowH, alignItems: "center", fontSize: fit(r.label, LABEL - 30, cap(44), MIN_FONT, "年表の名前"), fontWeight: 900, color: r.pick ? C.red : C.ink, whiteSpace: "nowrap" }}>{r.label}</div>
              {r.to && r.to > s.today && ext > 0 ? (
                <div style={{ display: "flex", position: "absolute", left: Math.round(x1), top: Math.round(rowH * 0.25), width: Math.max(4, Math.round(xExt - x1)), height: Math.round(rowH * 0.5), borderRadius: "0 10px 10px 0", background: r.pick ? "#FCA5A5" : "#BFDBFE" }} />
              ) : null}
              <div style={{ display: "flex", position: "absolute", left: Math.round(x0), top: Math.round(rowH * 0.25), width: Math.max(8, Math.round(x1 - x0)), height: Math.round(rowH * 0.5), borderRadius: r.to && r.to > s.today && ext > 0 ? "10px 0 0 10px" : 10, background: r.pick ? C.red : C.barFill }} />
              {sw > 0 && nowY > r.from ? (
                <div style={{ display: "flex", position: "absolute", left: Math.round(sw >= 1 ? xExt : x1) + 14, top: Math.round(rowH * 0.2), height: Math.round(rowH * 0.6), alignItems: "center", padding: "0 14px", borderRadius: 10, background: C.white, border: `3px solid ${r.pick ? C.red : C.bar}`, fontSize: MIN_FONT, fontWeight: 900, color: r.pick ? C.red : C.ink, whiteSpace: "nowrap" }}>{ext >= 0.4 ? badge : `${age}年目`}</div>
              ) : null}
            </div>
          );
        })}
        {s.divider && (!s.divider.cue || shown(reveal, "divider", t) > 0) ? (() => {
          const yd = 10 + (s.divider.after + 1) * rowH;
          return (
            <div style={{ display: "flex", position: "absolute", left: 0, top: yd - 3, width: INNER_W, height: 0, borderTop: `6px dashed ${C.red}` }}>
              {s.divider.label ? <div style={{ display: "flex", position: "absolute", left: 0, top: -Math.round(MIN_FONT * 0.75) - 3, padding: "2px 30px", borderRadius: 999, background: C.red, color: C.white, fontSize: MIN_FONT, fontWeight: 900, whiteSpace: "nowrap" }}>{s.divider.label}</div> : null}
            </div>
          );
        })() : null}
        {sw > 0 ? (
          <div style={{ display: "flex", position: "absolute", left: Math.round(xOf(nowY)) - 4, top: 0, width: 8, height: areaH - axisH, background: "#F4B400", boxShadow: "0 0 18px rgba(244,180,0,0.8)" }} />
        ) : null}
        {sw > 0 ? (
          <div style={{ display: "flex", position: "absolute", left: Math.round(xOf(nowY)) - Math.round((MIN_FOOT * textEm(s.todayLabel ?? "") + 48) / 2), top: -6, width: Math.round(MIN_FOOT * textEm(s.todayLabel ?? "") + 48), justifyContent: "center", padding: "2px 0", borderRadius: 999, background: "#F4B400", color: C.ink, fontSize: MIN_FOOT, fontWeight: 900 }}>{sw >= 1 ? s.todayLabel ?? "今日" : String(Math.floor(nowY))}</div>
        ) : null}
      </div>
      <Note text={s.note} />
    </div>
  );
}


/** 大きさを重ねる（12/22〜）: 灰色の本体（base）に、色の輪郭（other）を下と左をそろえて重ねる。はみ出た分・足りない分が見える */
const OVERLAP_COLORS = [C.red, C.barFill];
const OVERLAP_FILLS = ["rgba(200,30,30,0.16)", "rgba(79,70,229,0.16)"];
function Overlap({ s, t, reveal }: { s: OverlapScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const n = s.others.length, GAP = 40;
  const panelW = Math.floor((INNER_W - GAP * (n - 1)) / n);
  const all = [s.base, ...s.others];
  const k = (areaH - 12) / Math.max(...all.map((p) => p.h)); // px / mm（全部の機種で同じ）
  const maxW = Math.ceil(Math.max(...all.map((p) => p.w)) * k);
  const LEFT = 8, textX = LEFT + maxW + 48, textW = panelW - textX - 16;
  const lineFs = Math.min(...s.others.flatMap((o) => o.lines.map((l) => fit(`${l.text}　`, textW, 68, MIN_FONT, "重ねる機種の行"))));
  const B = s.base;
  const bw = Math.round(B.w * k), bh = Math.round(B.h * k), sw = Math.round(B.screen.w * k), sh = Math.round(B.screen.h * k);
  const homeD = Math.round(11 * k), chin = (bh - sh) / 2;
  const grow = (s as { grow?: Record<string, number> }).grow;
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ ...row, width: INNER_W, height: areaH, alignItems: "flex-start" }}>
        {s.others.map((o, i) => {
          const p = shown(reveal, `item:${i}`, t);
          const g = grow?.[`item:${i}`] ?? 1;
          const ow = Math.round(o.w * k), oh = Math.round(o.h * k);
          const osw = Math.round(o.screen.w * k), osh = Math.round(o.screen.h * k);
          const color = OVERLAP_COLORS[i % 2];
          return (
            <div key={i} style={{ display: "flex", position: "relative", width: panelW, height: areaH, marginLeft: i ? GAP : 0 }}>
              <div style={{ display: "flex", position: "absolute", left: LEFT, top: areaH - 4 - bh, width: bw, height: bh, borderRadius: Math.round(10 * k), background: "#B6BFCC" }}>
                <div style={{ ...col, position: "absolute", left: Math.round((bw - sw) / 2), top: Math.round(chin), width: sw, height: sh, background: "#EEF1F5", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ display: "flex", fontSize: Math.min(60, Math.floor((sw - 24) / textEm(B.label))), fontWeight: 900, color: C.sub, whiteSpace: "nowrap" }}>{B.label}</div>
                  {B.sub ? <div style={{ display: "flex", fontSize: 44, fontWeight: 700, color: C.sub, whiteSpace: "nowrap" }}>{B.sub}</div> : null}
                </div>
                {B.home ? <div style={{ display: "flex", position: "absolute", left: Math.round((bw - homeD) / 2), top: Math.round(bh - chin / 2 - homeD / 2), width: homeD, height: homeD, borderRadius: 999, border: "5px solid #EEF1F5" }} /> : null}
              </div>
              {p > 0 ? (
                <div style={{ display: "flex", position: "absolute", left: LEFT + Math.round((1 - g) * 260), top: areaH - 4 - oh, width: ow, height: oh, borderRadius: Math.round(11 * k), border: `8px solid ${color}`, opacity: p }}>
                  {o.screenCue && shown(reveal, `screen:${i}`, t) > 0 ? <div style={{ display: "flex", position: "absolute", left: Math.round((ow - osw) / 2) - 8, top: Math.round((oh - osh) / 2) - 8, width: osw, height: osh, borderRadius: Math.round(8 * k), background: OVERLAP_FILLS[i % 2] }} /> : null}
                </div>
              ) : null}
              <div style={{ ...col, position: "absolute", left: textX, top: 0, width: textW, height: areaH, justifyContent: "center" }}>
                <div style={{ display: "flex", marginBottom: 20, fontSize: fit(o.label, textW, 104, MIN_FONT, "重ねる機種名"), fontWeight: 900, color, lineHeight: 1.2, whiteSpace: "nowrap", opacity: p }}>{o.label}</div>
                {o.lines.map((l, j) => {
                  // 「高さ −7mm」は最初の空白で分け、項目は左・値は右にそろえる（12/22 ユーザー）
                  const sp = l.text.indexOf(" ");
                  const cells = sp > 0 ? [l.text.slice(0, sp), l.text.slice(sp + 1)] : [l.text];
                  return (
                    <div key={j} style={{ ...row, width: textW, justifyContent: "space-between", marginBottom: 14, fontSize: lineFs, fontWeight: 900, color: C.ink, lineHeight: 1.25, whiteSpace: "nowrap", opacity: shown(reveal, `line:${i}:${j}`, t), ...bump(s, `line:${i}:${j}`) }}>
                      {cells.map((c, m) => <div key={m} style={{ display: "flex" }}>{c}</div>)}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <Note text={s.note} />
    </div>
  );
}

/** いつまで使えるかの年表（12/22〜） */
function Until({ s, t, reveal }: { s: UntilScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const LABEL = 420, TOP = 58, AXIS = 60;
  const chartW = INNER_W - LABEL;
  const rowH = Math.floor((areaH - TOP - AXIS) / s.rows.length);
  const barH = Math.round(rowH * 0.62);
  const xOf = (y: number) => Math.round(LABEL + (chartW * (y - s.start)) / (s.end - s.start));
  const years = Array.from({ length: Math.floor(s.end - s.start) }, (_, i) => Math.ceil(s.start) + i);
  const yearW = chartW / (s.end - s.start);
  const grow = (s as { grow?: Record<string, number> }).grow;
  const xNow = xOf(s.today);
  const barTop = (i: number) => TOP + i * rowH + Math.round((rowH - barH) / 2);
  const inFont = Math.min(56, ...s.rows.map((r) => Math.floor(((s.textAfter ? xOf(r.to) - xNow : xNow - xOf(r.from)) - 36) / textEm(r.text))));
  if (inFont < MIN_FONT) report(`年表の帯の文字が ${inFont}px になる（最小 ${MIN_FONT}px）`);
  const gainP = s.gain ? shown(reveal, "gain", t) : 0, sameP = s.same ? shown(reveal, "same", t) : 0;
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ display: "flex", position: "relative", width: INNER_W, height: areaH }}>
        {years.map((y, i) => (
          <div key={y} style={{ display: "flex", position: "absolute", left: xOf(y), top: TOP, width: Math.ceil(yearW), height: areaH - TOP - AXIS, background: i % 2 ? C.white : C.rowAlt }} />
        ))}
        {years.filter((y) => yearW >= MIN_FONT * 2.7 || (y - Math.floor(s.today)) % 2 === 0).map((y) => (
          <div key={`l${y}`} style={{ display: "flex", position: "absolute", left: xOf(y) - 40, top: areaH - AXIS + 2, width: Math.round(yearW) + 80, justifyContent: "center", fontSize: MIN_FONT, fontWeight: 700, color: C.sub }}>{String(y)}</div>
        ))}
        {s.rows.map((r, i) => {
          const p = shown(reveal, `item:${i}`, t);
          const g = p > 0 ? grow?.[`item:${i}`] ?? 1 : 0;
          const x0 = xOf(r.from), x1 = r.open ? INNER_W : xOf(r.to);
          const main = r.pick ? C.red : C.barFill;
          return (
            <div key={i} style={{ display: "flex", position: "absolute", left: 0, top: 0, width: INNER_W, height: areaH }}>
              <div style={{ ...col, position: "absolute", left: 0, top: TOP + i * rowH, width: LABEL - 16, height: rowH, justifyContent: "center" }}>
                <div style={{ ...row, width: LABEL - 32, justifyContent: "space-between" }}>
                  <div style={{ display: "flex", fontSize: fit(r.label, r.chip ? LABEL - 146 : LABEL - 20, 72, MIN_FONT, "年表の機種名"), fontWeight: 900, color: C.ink, whiteSpace: "nowrap", lineHeight: 1.15 }}>{r.label}</div>
                  {r.chip ? <div style={{ display: "flex", marginLeft: 14, padding: "4px 16px", borderRadius: 12, background: C.bar, color: C.white, fontSize: MIN_FONT, fontWeight: 900, whiteSpace: "nowrap", opacity: shown(reveal, `chip:${i}`, t), ...bump(s, `chip:${i}`) }}>{r.chip}</div> : null}
                </div>
              </div>
              {g > 0 ? <div style={{ display: "flex", position: "absolute", left: xNow - 2, top: barTop(i), width: Math.max(4, Math.round((x1 - xNow) * g)), height: barH, borderRadius: r.open ? 0 : "0 12px 12px 0", background: r.open ? "linear-gradient(90deg, #A5B4FC 0%, #A5B4FC 55%, rgba(165,180,252,0) 100%)" : r.pick ? "#FCA5A5" : "#A5B4FC", ...(s.textAfter ? { alignItems: "center", justifyContent: "flex-start", paddingLeft: 22, overflow: "hidden", fontSize: inFont, fontWeight: 900, color: C.ink, whiteSpace: "nowrap" } : {}) }}>{s.textAfter ? r.text : ""}</div> : null}
              <div style={{ display: "flex", position: "absolute", left: x0, top: barTop(i), width: xNow - x0, height: barH, borderRadius: "12px 0 0 12px", background: main, alignItems: "center", justifyContent: "flex-end", paddingRight: 18, fontSize: inFont, fontWeight: 900, color: C.white, whiteSpace: "nowrap" }}>{p > 0 && !s.textAfter ? r.text : ""}</div>
            </div>
          );
        })}
        <div style={{ display: "flex", position: "absolute", left: xNow - 4, top: TOP - 8, width: 8, height: areaH - TOP - AXIS + 8, background: "#F4B400" }} />
        <div style={{ display: "flex", position: "absolute", left: xNow - 50, top: 0, width: 100, height: 52, alignItems: "center", justifyContent: "center", borderRadius: 999, background: "#F4B400", color: C.ink, fontSize: MIN_FONT, fontWeight: 900 }}>今</div>
        {s.gain && gainP > 0 ? (() => {
          const xa = xOf(s.rows[s.gain.row].to) + 6, w = xOf(s.gain.to) - xa, y = barTop(s.gain.row);
          return (
            <div style={{ display: "flex", position: "absolute", left: xa, top: y, width: INNER_W - xa, height: barH, alignItems: "center", opacity: gainP, ...bump(s, "gain") }}>
              <div style={{ display: "flex", width: w, height: barH, border: `6px dashed ${C.red}`, borderRadius: 12 }} />
              <div style={{ display: "flex", marginLeft: 16, fontSize: Math.min(64, Math.floor((INNER_W - xa - w - 20) / textEm(s.gain.label))), fontWeight: 900, color: C.red, whiteSpace: "nowrap" }}>{s.gain.label}</div>
            </div>
          );
        })() : null}
        {s.same && sameP > 0 ? (() => {
          const x = xOf(s.rows[s.same.from].to) + 14, y = barTop(s.same.from), h = barTop(s.same.to) + barH - y;
          return (
            <div style={{ ...row, position: "absolute", left: x, top: y, width: INNER_W - x, height: h, opacity: sameP, ...bump(s, "same") }}>
              <div style={{ display: "flex", width: 24, height: h, borderTop: `8px solid ${C.red}`, borderRight: `8px solid ${C.red}`, borderBottom: `8px solid ${C.red}` }} />
              <div style={{ display: "flex", marginLeft: 16, fontSize: Math.min(64, Math.floor((INNER_W - x - 44) / textEm(s.same.label))), fontWeight: 900, color: C.red, whiteSpace: "nowrap" }}>{s.same.label}</div>
            </div>
          );
        })() : null}
      </div>
      <Note text={s.note} />
    </div>
  );
}

/* ---------- 11/28 デザインの案（積み上げ・並べる） ---------- */
const costNet = (it: CostsScene["items"][number]) => it.parts.reduce((a, p) => a + (p.minus ? -p.value : p.value), 0);
const costGross = (it: CostsScene["items"][number]) => it.parts.filter((p) => !p.minus).reduce((a, p) => a + p.value, 0);
const yen = (v: number) => Math.round(v).toLocaleString("ja-JP");
const COST_COLORS = [SITE.safe, C.barFill, "#5B6475", "#7A5AF8"];
const hatchSrc = (w: number, h: number, c: string) => {
  const W1 = Math.max(1, Math.round(w)), H1 = Math.max(1, Math.round(h));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W1}" height="${H1}"><defs><pattern id="p" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="18" fill="${c}"/></pattern></defs><rect width="${W1}" height="${H1}" fill="#ffffff"/><rect width="${W1}" height="${H1}" fill="url(#p)"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
};

/** 案A（net）: 縦棒は「実際に払う額」。売って戻る分は棒の上に点線の枠＋斜線で「−11,550」。棒の上に払う額を大きく。差は右上の札 */
function CostsNet({ s, t, reveal }: { s: CostsScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const n = s.items.length;
  const colW = Math.floor(INNER_W / n);
  const barW = Math.min(240, Math.floor(colW * 0.42));
  const labelH = cap(64), topPad = 150;
  const plotH = areaH - labelH - topPad - 16;
  const max = Math.max(...s.items.map(costGross));
  const hOf = (v: number) => (plotH * v) / max;
  const base = topPad + plotH;
  const diffOn = s.diff && reveal.diff !== undefined && t >= reveal.diff;
  const dk = (s as { pulse?: Record<string, number> }).pulse?.diff;
  const dPop = dk === undefined ? 1 : 0.6 + 0.4 * easeOut(Math.min(1, dk / 8));
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ display: "flex", position: "relative", width: INNER_W, height: areaH }}>
        <div style={{ display: "flex", position: "absolute", left: 0, top: base, width: INNER_W, height: 4, background: C.line }} />
        {s.items.map((it, i) => {
          const p = shown(reveal, `item:${i}`, t);
          const g = (s as { grow?: Record<string, number> }).grow?.[`item:${i}`] ?? 1;
          const cx = colW * i + colW / 2;
          const net = costNet(it), minus = costGross(it) - net;
          const color = it.pick ? SITE.safe : COST_COLORS[1 + ((i + 1) % 2)];
          const hn = hOf(net * g), hm = hOf(minus * g);
          return (
            <div key={i} style={{ display: "flex", position: "absolute", left: 0, top: 0, width: INNER_W, height: areaH, opacity: p > 0 ? 1 : 0.15 }}>
              <div style={{ display: "flex", position: "absolute", left: Math.round(cx - barW / 2), top: Math.round(base - hn), width: barW, height: Math.round(hn), background: color, borderRadius: "14px 14px 0 0" }} />
              {minus > 0 ? (
                <div style={{ display: "flex", position: "absolute", left: Math.round(cx - barW / 2), top: Math.round(base - hn - hm), width: barW, height: Math.max(4, Math.round(hm)), border: `4px dashed ${color}`, borderBottom: "none", borderRadius: "14px 14px 0 0", overflow: "hidden" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                  <img src={hatchSrc(barW, Math.max(4, hm), "#D7DBE3")} width={barW} height={Math.max(4, Math.round(hm))} style={{ width: barW, height: Math.max(4, Math.round(hm)) }} />
                </div>
              ) : null}
              {minus > 0 && p > 0 ? (
                <div style={{ display: "flex", position: "absolute", left: Math.round(cx + barW / 2 + 12), top: Math.round(base - hn - hm / 2 - 22), fontSize: MIN_FOOT + 4, fontWeight: 900, color: C.sub, whiteSpace: "nowrap" }}>{`売る −${yen(minus)}`}</div>
              ) : null}
              <div style={{ ...col, position: "absolute", left: Math.round(cx - colW / 2), top: Math.round(base - hn - hm) - cap(100), width: colW, alignItems: "center" }}>
                <div style={{ display: "flex", fontSize: MIN_FOOT + 2, fontWeight: 700, color: C.sub }}>{p > 0 ? (minus > 0 ? "払うのは" : "払う") : ""}</div>
                <div style={{ display: "flex", fontSize: cap(56), fontWeight: 900, color: it.pick ? SITE.safe : C.ink, whiteSpace: "nowrap", lineHeight: 1 }}>{p > 0 ? `${yen(net * g)}${s.unit}` : ""}</div>
              </div>
              <div style={{ display: "flex", position: "absolute", left: Math.round(cx - colW / 2), top: base + 14, width: colW, justifyContent: "center", fontSize: fit(it.label, colW - 20, cap(46), MIN_FONT, "総額の名前"), fontWeight: 900, color: C.ink }}>{it.label}</div>
            </div>
          );
        })}
        {diffOn ? (() => {
          const a = s.items[s.diff!.from], b = s.items[s.diff!.to];
          const ya = base - hOf(costNet(a)), yb = base - hOf(costNet(b));
          const xb = colW * s.diff!.to + colW / 2 - barW / 2 - 26;
          const xa = colW * s.diff!.from + colW / 2 + barW / 2 + 10;
          return (
            <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: INNER_W, height: areaH }}>
              <div style={{ display: "flex", position: "absolute", left: Math.round(xa), top: Math.round(ya), width: Math.round(xb - xa + 16), height: 0, borderTop: `4px dashed ${C.red}` }} />
              <div style={{ display: "flex", position: "absolute", left: Math.round(xb), top: Math.round(yb), width: 16, height: Math.round(ya - yb), borderTop: `5px solid ${C.red}`, borderBottom: `5px solid ${C.red}`, borderLeft: `5px solid ${C.red}` }} />
              <div style={{ display: "flex", position: "absolute", left: 20, top: 20, whiteSpace: "nowrap", padding: "8px 22px", borderRadius: 14, background: C.red, color: C.white, fontSize: cap(44), fontWeight: 900, transform: `scale(${dPop})` }}>{s.diff!.label}</div>
            </div>
          );
        })() : null}
      </div>
      <Note text={s.note} />
    </div>
  );
}

/** 案B（rows）: 横棒。左に名前、棒は払う額（濃い色）＋売って戻る分（斜線）。右に払う額と内訳 */
function CostsRows({ s, t, reveal }: { s: CostsScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const n = s.items.length;
  const LABEL = s.partsInside ? 400 : 330, VAL = 430;
  const barMax = INNER_W - LABEL - VAL - 30;
  const rowH = Math.min(cap(170), Math.floor((areaH - 90) / n));
  const max = Math.max(...s.items.map(costGross));
  // 内訳を棒の中に（12/15 ユーザー）。入らない幅は出さない（棒の下の右の行に出る）
  const inLabel = (txt: string, wFull: number) => {
    const fs = Math.min(cap(48), Math.floor((wFull - 20) / textEm(txt)));
    return fs >= MIN_FONT ? <div style={{ display: "flex", fontSize: fs, fontWeight: 900, color: C.white, whiteSpace: "nowrap" }}>{txt}</div> : null;
  };
  const diffOn = s.diff && reveal.diff !== undefined && t >= reveal.diff;
  const dk = (s as { pulse?: Record<string, number> }).pulse?.diff;
  const dPop = dk === undefined ? 1 : 0.6 + 0.4 * easeOut(Math.min(1, dk / 8));
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ display: "flex", position: "relative", width: INNER_W, height: areaH }}>
        {s.items.map((it, i) => {
          const p = shown(reveal, `item:${i}`, t);
          const g = (s as { grow?: Record<string, number> }).grow?.[`item:${i}`] ?? 1;
          const net = costNet(it), gross = costGross(it), minus = gross - net;
          const color = it.pick ? SITE.safe : COST_COLORS[1 + ((i + 1) % 2)];
          const wn = Math.max(8, (barMax * net * g) / max), wm = (barMax * minus * g) / max;
          const y0 = 20 + i * rowH;
          const bh = Math.round(rowH * 0.5);
          return (
            <div key={i} style={{ display: "flex", position: "absolute", left: 0, top: y0, width: INNER_W, height: rowH, opacity: p > 0 ? 1 : 0.15, background: it.pick ? "#ECF8F3" : "transparent", borderRadius: 18 }}>
              <div style={{ ...col, position: "absolute", left: 24, top: 0, height: rowH, width: LABEL - 30, justifyContent: "center", fontSize: fit([...it.label.split("\n")].sort((x, y) => textEm(y) - textEm(x))[0], LABEL - 40, cap(s.partsInside ? 64 : 48), MIN_FONT, "総額の名前"), fontWeight: 900, color: C.ink, lineHeight: 1.15 }}>{it.label.split("\n").map((x, k) => <div key={k} style={{ display: "flex" }}>{x}</div>)}</div>
              {minus === 0 && it.parts.length >= 2 ? (
                // 足し算（本体＋電池交換など）は部品ごとに色を分けて横に積む（12/11〜）
                (() => {
                  let acc = 0;
                  return it.parts.map((q, k) => {
                    const w0 = (barMax * acc * g) / max, w1 = (barMax * q.value * g) / max;
                    acc += q.value;
                    const last = k === it.parts.length - 1;
                    return <div key={k} style={{ display: "flex", position: "absolute", left: LABEL + Math.round(w0), top: Math.round((rowH - bh) / 2), width: Math.max(4, Math.round(w1)), height: bh, background: q.color ?? (k === 0 ? C.barFill : color), borderRadius: k === 0 ? (last ? 10 : "10px 0 0 10px") : last ? "0 10px 10px 0" : 0, borderLeft: k > 0 ? "3px solid #fff" : "none", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>{s.partsInside && p > 0 ? inLabel(`${q.label} ${yen(q.value)}`, (barMax * q.value) / max) : null}</div>;
                  });
                })()
              ) : (
                <div style={{ display: "flex", position: "absolute", left: LABEL, top: Math.round((rowH - bh) / 2), width: Math.round(wn), height: bh, background: it.parts.length === 1 && it.parts[0].color ? it.parts[0].color : color, borderRadius: minus > 0 ? "10px 0 0 10px" : 10, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>{s.partsInside && minus === 0 && p > 0 ? inLabel(`${it.parts[0].label} ${yen(it.parts[0].value)}`, (barMax * net) / max) : null}</div>
              )}
              {minus > 0 ? (
                <div style={{ display: "flex", position: "absolute", left: LABEL + Math.round(wn), top: Math.round((rowH - bh) / 2), width: Math.max(4, Math.round(wm)), height: bh, border: `4px dashed ${color}`, borderLeft: "none", borderRadius: "0 10px 10px 0", overflow: "hidden" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                  <img src={hatchSrc(wm, bh, "#D7DBE3")} width={Math.max(4, Math.round(wm))} height={bh} style={{ width: Math.max(4, Math.round(wm)), height: bh }} />
                </div>
              ) : null}
              <div style={{ ...col, position: "absolute", left: LABEL + Math.round(wn + wm) + 24, top: 0, height: rowH, justifyContent: "center" }}>
                <div style={{ display: "flex", fontSize: cap(56), fontWeight: 900, color: it.pick ? SITE.safe : C.ink, whiteSpace: "nowrap", lineHeight: 1.05 }}>{p > 0 ? `${yen(net * g)}${s.unit}` : ""}</div>
                {minus > 0 && p > 0 ? <div style={{ display: "flex", marginTop: 16, fontSize: MIN_FONT, fontWeight: 700, color: C.sub, whiteSpace: "nowrap" }}>{`${yen(gross)} − 売る ${yen(minus)}`}</div> : null}
                {minus === 0 && it.parts.length >= 2 && p > 0 && !s.partsInside ? <div style={{ display: "flex", marginTop: 16, fontSize: MIN_FONT, fontWeight: 700, color: C.sub, whiteSpace: "nowrap" }}>{it.parts.map((q, k) => `${k ? `＋ ${q.label} ` : ""}${yen(q.value)}`).join(" ")}</div> : null}
              </div>
            </div>
          );
        })}
        {diffOn ? (
          <div style={{ display: "flex", position: "absolute", left: 0, top: areaH - 92, width: INNER_W, justifyContent: "center" }}><div style={{ display: "flex", whiteSpace: "nowrap", padding: "8px 26px", borderRadius: 14, background: C.red, color: C.white, fontSize: cap(46), fontWeight: 900, transform: `scale(${dPop})` }}>{s.diff!.label}</div></div>
        ) : null}
      </div>
      <Note text={s.note} />
    </div>
  );
}

/** 案C（cards）: 機種ごとのカード。上に払う額を大きく、下にレシートの内訳（本体 ＋／売る −）。差はカードの間の札 */
function CostsCards({ s, t, reveal }: { s: CostsScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const n = s.items.length;
  const GAP = 36;
  const cw = Math.floor((INNER_W - GAP * (n - 1)) / n);
  const ch = areaH - 120;
  const diffOn = s.diff && reveal.diff !== undefined && t >= reveal.diff;
  const dk = (s as { pulse?: Record<string, number> }).pulse?.diff;
  const dPop = dk === undefined ? 1 : 0.6 + 0.4 * easeOut(Math.min(1, dk / 8));
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ display: "flex", position: "relative", width: INNER_W, height: areaH }}>
        {s.items.map((it, i) => {
          const p = shown(reveal, `item:${i}`, t);
          const g = (s as { grow?: Record<string, number> }).grow?.[`item:${i}`] ?? 1;
          const net = costNet(it);
          const color = it.pick ? SITE.safe : COST_COLORS[1 + ((i + 1) % 2)];
          return (
            <div key={i} style={{ ...col, position: "absolute", left: i * (cw + GAP), top: 10, width: cw, height: ch, borderRadius: 24, border: `${it.pick ? 7 : 4}px solid ${it.pick ? SITE.safe : C.line}`, background: C.white, overflow: "hidden", opacity: p > 0 ? 1 : 0.15 }}>
              <div style={{ display: "flex", height: cap(84), alignItems: "center", justifyContent: "center", background: color, color: C.white, fontSize: fit(it.label, cw - 30, cap(46), MIN_FONT, "総額の名前"), fontWeight: 900 }}>{it.label}</div>
              <div style={{ ...col, alignItems: "center", marginTop: 18 }}>
                <div style={{ display: "flex", fontSize: MIN_FOOT + 2, fontWeight: 700, color: C.sub }}>2年で払うのは</div>
                <div style={{ display: "flex", fontSize: fit(`${yen(net)}${s.unit}`, cw - 30, cap(72), MIN_FONT, "総額"), fontWeight: 900, color: it.pick ? SITE.safe : C.ink, lineHeight: 1.1 }}>{`${yen(net * g)}${s.unit}`}</div>
              </div>
              <div style={{ ...col, marginTop: 14, marginLeft: 30, marginRight: 30, borderTop: `3px dashed ${C.line}`, paddingTop: 10 }}>
                {it.parts.map((q, k) => (
                  <div key={k} style={{ ...row, justifyContent: "space-between", fontSize: MIN_FONT, fontWeight: 700, color: q.minus ? SITE.safe : C.ink, marginTop: 4 }}>
                    <div style={{ display: "flex" }}>{q.label}</div>
                    <div style={{ display: "flex" }}>{`${q.minus ? "−" : ""}${yen(q.value)}`}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        {diffOn ? (() => {
          const xa = s.diff!.from * (cw + GAP) + cw, xb = s.diff!.to * (cw + GAP);
          const w = Math.max(xb - xa, 0);
          return (
            <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: INNER_W, height: areaH }}>
              <div style={{ display: "flex", position: "absolute", left: Math.round((xa + xb) / 2 - 260 + (w > 0 ? 0 : 0)), top: areaH - 96, width: 520, justifyContent: "center" }}>
                <div style={{ display: "flex", whiteSpace: "nowrap", padding: "10px 28px", borderRadius: 14, background: C.red, color: C.white, fontSize: cap(48), fontWeight: 900, boxShadow: "0 10px 24px rgba(0,0,0,0.25)", transform: `scale(${dPop})` }}>{s.diff!.label}</div>
              </div>
            </div>
          );
        })() : null}
      </div>
      <Note text={s.note} />
    </div>
  );
}

/** 並べるの案。title が「4万円：iPhone 12」なら「：」の前を札（tag）に */
const splitTag = (it: LineupScene["items"][number]) => {
  if (it.tag) return { tag: it.tag, name: it.title };
  const m = it.title.split("：");
  return m.length > 1 ? { tag: m[0], name: m.slice(1).join("：") } : { tag: "", name: it.title };
};
/** カプセル（丸い札）の幅: 文字の幅＋左右に 36px ずつ（最小 220・12/6 ユーザー「左右にもう少し余裕」） */
const PILL_FONT = MIN_FONT; // 分かれ道の札の文字（12/6 ユーザー「もう少し大きく」・34→44）
const pillW = (text: string) => Math.max(220, Math.round(PILL_FONT * textEm(text) + 72));
/** 案A（tab）: カードの頭に色の帯（予算）。中は 名前→大きい値→補足。選んだ1枚は赤い帯で少し大きく */
/** 全角の「）」「？」などで終わる文字は右に余白があるぶん左に寄って見える。その分だけ右へずらす量（px・11/27） */
const optShift = (text: string, fs: number) => (/[）」？！。、]$/.test(text) ? Math.round(fs * 0.22) : 0) - (/^[（「]/.test(text) ? Math.round(fs * 0.22) : 0);
/** 言葉の上に赤い ✕（ない機能。11/27〜） */
function crossWord(text: string, fs: number, key: number) {
  const ww = Math.round(fs * textEm(text) + 26), hh = Math.round(fs * 1.4);
  const len = Math.round(Math.hypot(ww, hh) * 0.92), th = Math.max(6, Math.round(fs / 5));
  const deg = (Math.atan2(hh, ww) * 180) / Math.PI;
  const bar = (d: number) => ({ display: "flex", position: "absolute", left: Math.round(ww / 2 - len / 2), top: Math.round(hh / 2 - th / 2), width: len, height: th, borderRadius: th, background: C.red, transform: `rotate(${d}deg)` }) as const;
  return (
    <div key={key} style={{ display: "flex", position: "relative", width: ww, height: hh, alignItems: "center", justifyContent: "center", background: C.white, border: `2px solid ${C.line}`, borderRadius: 10 }}>
      <div style={{ display: "flex", fontSize: fs, fontWeight: 900, color: C.sub }}>{text}</div>
      <div style={bar(deg)} />
      <div style={bar(-deg)} />
    </div>
  );
}
function lineupTabCell(it: LineupScene["items"][number], w: number, h: number, scale: number) {
  const { tag, name } = splitTag(it);
  const img = it.src ? loadImage(it.src) : null;
  const hd = Math.round(cap(76) * Math.min(scale, 1.4));
  const imgH = img ? Math.round(h * 0.22) : 0;
  const imgW = img ? Math.round((img.w * imgH) / img.h) : 0;
  return (
    <div style={{ ...col, width: w, height: h, background: C.white, border: `${it.pick ? 7 : 4}px solid ${it.pick ? C.red : C.line}`, borderRadius: 24, overflow: "hidden", boxShadow: it.pick ? "0 14px 30px rgba(200,30,30,0.25)" : "none" }}>
      {tag ? <div style={{ display: "flex", height: hd, alignItems: "center", justifyContent: "center", background: it.pick ? C.red : C.bar, color: C.white, fontSize: Math.round(cap(46) * Math.min(scale, 1.4)), fontWeight: 900 }}>{tag}</div> : null}
      <div style={{ ...col, flex: 1, alignItems: "center", justifyContent: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        {img ? <img src={img.src} width={imgW} height={imgH} style={{ width: imgW, height: imgH, borderRadius: 12, marginBottom: 6 }} /> : null}
        <div style={{ display: "flex", fontSize: fit(name, w - 40, Math.round(cap(44) * scale), MIN_FONT, "並べる題"), fontWeight: 900, color: C.ink, whiteSpace: "nowrap" }}>{name}</div>
        <div style={{ display: "flex", fontSize: fit(it.value, w - 40, Math.round(cap(76) * scale), MIN_FONT, "並べる値"), fontWeight: 900, color: it.pick ? C.red : C.ink, whiteSpace: "nowrap", lineHeight: 1.1 }}>{it.value}</div>
        {it.crosses?.length ? <div style={{ ...row, marginTop: 8, gap: 14 }}>{it.crosses.map((x, k) => crossWord(x, Math.round(MIN_FONT * Math.min(scale, 1.3)), k))}</div> : it.sub ? <div style={{ display: "flex", marginTop: 4, fontSize: fit(it.sub, w - 40, Math.max(MIN_FONT + 4, Math.round(cap(32) * scale)), MIN_FONT, "並べる補足"), fontWeight: 700, color: C.sub, whiteSpace: "nowrap" }}>{it.sub}</div> : null}
      </div>
    </div>
  );
}
/** 案B（steps）: 階段。右へ行くほどカードが高い（予算が上がるほど伸びる）。札は丸いバッジ */
function lineupStepCell(it: LineupScene["items"][number], w: number, h: number, scale: number) {
  const { tag, name } = splitTag(it);
  const img = it.src ? loadImage(it.src) : null;
  const imgH = img ? Math.min(Math.round(h * 0.2), 110) : 0;
  const imgW = img ? Math.round((img.w * imgH) / img.h) : 0;
  return (
    <div style={{ ...col, width: w, height: h, alignItems: "center", justifyContent: "flex-start", paddingTop: Math.round(cap(24) * scale), background: it.pick ? "#FFF3F1" : C.rowAlt, borderTop: `${Math.round(10 * Math.min(scale, 1.4))}px solid ${it.pick ? C.red : C.barFill}`, borderRadius: "20px 20px 0 0" }}>
      {tag ? <div style={{ display: "flex", padding: "4px 34px", borderRadius: 999, background: it.pick ? C.red : C.barFill, color: C.white, fontSize: Math.round(cap(40) * Math.min(scale, 1.4)), fontWeight: 900 }}>{tag}</div> : null}
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      {img ? <img src={img.src} width={imgW} height={imgH} style={{ width: imgW, height: imgH, borderRadius: 12, marginTop: 8 }} /> : null}
      <div style={{ display: "flex", marginTop: 8, fontSize: fit(name, w - 30, Math.round(cap(42) * scale), MIN_FONT, "並べる題"), fontWeight: 900, color: C.ink, whiteSpace: "nowrap" }}>{name}</div>
      <div style={{ display: "flex", fontSize: fit(it.value, w - 30, Math.round(cap(72) * scale), MIN_FONT, "並べる値"), fontWeight: 900, color: it.pick ? C.red : C.ink, whiteSpace: "nowrap", lineHeight: 1.1 }}>{it.value}</div>
      {it.sub ? <div style={{ display: "flex", fontSize: fit(it.sub, w - 30, Math.max(MIN_FONT + 4, Math.round(cap(30) * scale)), MIN_FONT, "並べる補足"), fontWeight: 700, color: C.sub, whiteSpace: "nowrap" }}>{it.sub}</div> : null}
    </div>
  );
}
/** 案C（rows）: 横長の行。左に札、名前、右端に大きい値 */
function lineupRowCell(it: LineupScene["items"][number], w: number, h: number, scale: number) {
  const { tag, name } = splitTag(it);
  const img = it.src ? loadImage(it.src) : null;
  const imgH = img ? Math.round(h * 0.78) : 0;
  const imgW = img ? Math.round((img.w * imgH) / img.h) : 0;
  const tagW = Math.round(210 * Math.min(scale, 1.3));
  return (
    <div style={{ ...row, width: w, height: h, background: C.white, border: `${it.pick ? 7 : 4}px solid ${it.pick ? C.red : C.line}`, borderRadius: 20, overflow: "hidden" }}>
      {tag ? <div style={{ display: "flex", width: tagW, height: "100%", alignItems: "center", justifyContent: "center", background: it.pick ? C.red : C.bar, color: C.white, fontSize: fit(tag, tagW - 20, Math.round(cap(44) * scale), MIN_FONT, "並べる札"), fontWeight: 900 }}>{tag}</div> : null}
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      {img ? <img src={img.src} width={imgW} height={imgH} style={{ width: imgW, height: imgH, borderRadius: 10, marginLeft: 18 }} /> : null}
      <div style={{ ...col, marginLeft: 26, flex: 1 }}>
        <div style={{ display: "flex", fontSize: fit(name, w * 0.4, Math.round(cap(46) * scale), MIN_FONT, "並べる題"), fontWeight: 900, color: C.ink, whiteSpace: "nowrap" }}>{name}</div>
        {it.sub ? <div style={{ display: "flex", fontSize: fit(it.sub, w * 0.4, Math.max(MIN_FONT + 4, Math.round(cap(30) * scale)), MIN_FONT, "並べる補足"), fontWeight: 700, color: C.sub, whiteSpace: "nowrap" }}>{it.sub}</div> : null}
      </div>
      <div style={{ display: "flex", marginRight: 34, fontSize: fit(it.value, w * 0.32, Math.round(cap(72) * scale), MIN_FONT, "並べる値"), fontWeight: 900, color: it.pick ? C.red : C.ink, whiteSpace: "nowrap" }}>{it.value}</div>
    </div>
  );
}
function LineupStyled({ s, t, reveal }: { s: LineupScene; t: number; reveal: Record<string, number> }) {
  const areaH = bodyH(s.heading, s.note);
  const n = s.items.length;
  const style = s.style ?? "tab";
  const shownIdx = s.items.map((_, i) => i).filter((i) => shown(reveal, `item:${i}`, t) > 0);
  const latest = shownIdx[shownIdx.length - 1];
  const raw = (s as { revealRaw?: Record<string, number> }).revealRaw ?? reveal;
  // rows（縦に並べる行）は大きく出さず、その場で1行ずつ出す（真ん中に出す大きいカードが行の文字を隠すため・12/6 ユーザー）
  const big = style !== "rows" && latest !== undefined && t - (raw[`item:${latest}`] ?? -99) < LINEUP_BIG ? latest : undefined;
  const bk = big !== undefined ? (s as { pulse?: Record<string, number> }).pulse?.[`item:${big}`] : undefined;
  const bigPop = bk === undefined ? 1 : 0.7 + 0.3 * easeOut(Math.min(1, bk / 8));
  // 大きく出したあと、自分の場所へ SLIDE 秒でスライド（11/27 ユーザー）。終わり＝LINEUP_BIG 秒か次の1枚が出たときの早い方
  const SLIDE = LINEUP_SLIDE;
  const bigEnd = (i: number) => { const st = raw[`item:${i}`]; if (st === undefined) return undefined; const nx = raw[`item:${i + 1}`]; return Math.min(st + LINEUP_BIG, nx ?? Infinity); };
  const sliding = style === "rows" ? [] : shownIdx.filter((i) => { const e = bigEnd(i); return i !== big && e !== undefined && t >= e && t < e + SLIDE; });
  // スライド中は後ろの薄いカードを少しずつ消す（動くカードの縁から二重に見えないように・11/27）
  const op = (i: number) => (sliding.includes(i) ? 0.12 * Math.max(0, 1 - (t - bigEnd(i)!) / (SLIDE * 0.5)) : shown(reveal, `item:${i}`, t) > 0 && i !== big ? 1 : 0.12);
  const TAB_H = 0.72;
  const slot = (i: number): { l: number; t: number; w: number; h: number; cell: (w: number, h: number, sc: number) => React.ReactNode } => {
    // まだ話していないカードの数字は薄くても読めてしまうので「？」にしておく（12/25）
    const it = shownIdx.includes(i) ? s.items[i] : { ...s.items[i], value: "？", sub: s.items[i].sub ? "　" : undefined };
    if (style === "rows") { const GAP = 18; const rh = Math.min(cap(170), Math.floor((areaH - 20 - GAP * (n - 1)) / n)); return { l: 0, t: 10 + i * (rh + GAP), w: INNER_W, h: rh, cell: (w, h, sc) => lineupTabCell(it, w, h, sc) }; }
    if (style === "steps") { const GAP = 20; const cw = Math.floor((INNER_W - GAP * (n - 1)) / n); const hh = Math.round(areaH * (0.74 + (0.24 * i) / Math.max(1, n - 1))); return { l: i * (cw + GAP), t: areaH - 6 - hh, w: cw, h: hh, cell: (w, h, sc) => lineupStepCell(it, w, h, sc) }; }
    // 並んだカードは低め（大きく出すときに同じ形のまま 1.5 倍にできるように。11/27）。縦は真ん中
    const GAP = 28; const cw = Math.floor((INNER_W - GAP * (n - 1)) / n); const h = Math.round(areaH * TAB_H);
    return { l: i * (cw + GAP), t: Math.round((areaH - h) / 2), w: cw, h, cell: (w, h, sc) => lineupTabCell(it, w, h, sc) };
  };
  let body: React.ReactNode;
  if (style === "rows") {
    const GAP = 18;
    const rh = Math.min(cap(170), Math.floor((areaH - 20 - GAP * (n - 1)) / n));
    body = s.items.map((it, i) => (
      <div key={i} style={{ display: "flex", position: "absolute", left: 0, top: 10 + i * (rh + GAP), opacity: op(i) }}>{lineupRowCell(it, INNER_W, rh, 1)}</div>
    ));
  } else if (style === "steps") {
    const GAP = 20;
    const cw = Math.floor((INNER_W - GAP * (n - 1)) / n);
    body = (
      <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: INNER_W, height: areaH }}>
        <div style={{ display: "flex", position: "absolute", left: 0, top: areaH - 6, width: INNER_W, height: 6, background: C.ink }} />
        {s.items.map((it, i) => {
          const hh = Math.round(areaH * (0.74 + (0.24 * i) / Math.max(1, n - 1)));
          return <div key={i} style={{ display: "flex", position: "absolute", left: i * (cw + GAP), top: areaH - 6 - hh, opacity: op(i) }}>{lineupStepCell(it, cw, hh, 1)}</div>;
        })}
      </div>
    );
  } else {
    body = s.items.map((it, i) => { const sl = slot(i); return (
      <div key={i} style={{ display: "flex", position: "absolute", left: sl.l, top: sl.t, opacity: op(i) }}>{sl.cell(sl.w, sl.h, 1)}</div>
    ); });
  }
  const BL = Math.round(INNER_W * 0.22), BW = Math.round(INNER_W * 0.56), BH = areaH - 10;
  // tab: 大きいカード＝並んだカードと同じ絵を 1.5 倍（真ん中）。スライドは場所と倍率だけ変える（形が変わらない）
  const tabK = (i: number) => { const sl = slot(i); return Math.min(1.5, (areaH - 10) / sl.h, (INNER_W * 0.62) / sl.w); };
  const tabCard = (i: number, cx: number, cy: number, k: number, shadow: number) => {
    const sl = slot(i);
    return <div key={`t${i}`} style={{ display: "flex", position: "absolute", left: Math.round(cx - sl.w / 2), top: Math.round(cy - sl.h / 2), width: sl.w, height: sl.h, transform: `scale(${k})`, boxShadow: `0 12px 28px rgba(0,0,0,${shadow})`, borderRadius: 24 }}>{sl.cell(sl.w, sl.h, 1)}</div>;
  };
  const isTab = style !== "rows" && style !== "steps";
  const slides = sliding.map((i) => {
    const sl = slot(i);
    if (isTab) {
      const p = easeOut(Math.min(1, (t - bigEnd(i)!) / SLIDE));
      const k0 = tabK(i);
      return tabCard(i, INNER_W / 2 + (sl.l + sl.w / 2 - INNER_W / 2) * p, areaH / 2 + (sl.t + sl.h / 2 - areaH / 2) * p, k0 + (1 - k0) * p, 0.28 * (1 - p));
    }
    const p = easeOut(Math.min(1, (t - bigEnd(i)!) / SLIDE));
    // 大きいカードと同じ絵のまま、場所・幅・高さ・文字の倍率を少しずつ変える（途中で形が跳ばない）
    const L = BL + (sl.l - BL) * p, T = (sl.t - 0) * p, Wd = Math.round(BW + (sl.w - BW) * p), Hd = Math.round(BH + (sl.h - BH) * p);
    const sc = 1.5 + (1 - 1.5) * p;
    return (
      <div key={`s${i}`} style={{ display: "flex", position: "absolute", left: Math.round(L), top: Math.round(T), width: Wd, height: Hd, boxShadow: `0 18px 40px rgba(0,0,0,${0.28 * (1 - p)})`, borderRadius: 24 }}>{sl.cell(Wd, Hd, sc)}</div>
    );
  });
  const bigCell = (it: LineupScene["items"][number], w: number, h: number) => (style === "steps" ? lineupStepCell(it, w, h, 1.5) : style === "rows" ? lineupTabCell(it, w, h, 1.5) : lineupTabCell(it, w, h, 1.5));
  return (
    <div style={{ ...col, width: INNER_W, height: "100%" }}>
      <Heading text={s.heading} />
      <div style={{ display: "flex", position: "relative", width: INNER_W, height: areaH }}>
        {body}
        {slides}
        {big !== undefined && isTab ? tabCard(big, INNER_W / 2, areaH / 2, tabK(big), 0.28) : null}
        {big !== undefined && !isTab ? (
          <div style={{ display: "flex", position: "absolute", left: Math.round(INNER_W * 0.22), top: 0, width: Math.round(INNER_W * 0.56), height: areaH - 10, transform: `scale(${bigPop})`, boxShadow: "0 18px 40px rgba(0,0,0,0.28)", borderRadius: 24 }}>
            {bigCell(s.items[big], Math.round(INNER_W * 0.56), areaH - 10)}
          </div>
        ) : null}
      </div>
      <Note text={s.note} />
    </div>
  );
}

function SceneBody({ ch, t }: { ch: TimelineChapter; t: number }) {
  const s = ch.scene;
  const reveal = s.reveal;
  switch (s.type) {
    case "bigNumber":
      return <BigNumber s={s} t={t} reveal={reveal} />;
    case "bars":
      return <Bars s={s} t={t} reveal={reveal} />;
    case "pairs":
      return <Pairs s={s} t={t} reveal={reveal} />;
    case "table":
      return <Table s={s} t={t} reveal={reveal} />;
    case "checklist":
      return <Checklist s={s} t={t} reveal={reveal} />;
    case "photo":
      return <Photo s={s} t={t} reveal={reveal} />;
    case "endScreen":
      return <EndScreen s={s} />;
    case "gauges":
      return <Gauges s={s} t={t} reveal={reveal} />;
    case "screen":
      return <Screen s={s} t={t} reveal={reveal} />;
    case "versus":
      return <Versus s={s} t={t} reveal={reveal} />;
    case "lineup":
      return s.style === "plain" ? <Lineup s={s} t={t} reveal={reveal} /> : <LineupStyled s={{ ...s, style: s.style ?? "tab" }} t={t} reveal={reveal} />;
    case "trend":
      return <Trend s={s} t={t} reveal={reveal} />;
    case "flow":
      return <Flow s={s} t={t} reveal={reveal} />;
    case "problems":
      return <Problems s={s} t={t} reveal={reveal} />;
    case "costs":
      return s.style === "net" ? <CostsNet s={s} t={t} reveal={reveal} /> : s.style === "rows" ? <CostsRows s={s} t={t} reveal={reveal} /> : s.style === "cards" ? <CostsCards s={s} t={t} reveal={reveal} /> : s.style === "stack" ? <Costs s={s} t={t} reveal={reveal} /> : <CostsRows s={s} t={t} reveal={reveal} />;
    case "years":
      return <Years s={s} t={t} reveal={reveal} />;
    case "overlap":
      return <Overlap s={s} t={t} reveal={reveal} />;
    case "until":
      return <Until s={s} t={t} reveal={reveal} />;
  }
}

// ───────── いつも出ている枠 ─────────


/** 立ち絵（longform/assets/chara/。video.tsx の loadCharaArt が読む）。src は data URI、w・h は元の画像の大きさ */
export type ArtImage = { src: string; w: number; h: number };
export type CharaArt = Partial<Record<Who, { closed: ArtImage; talk?: ArtImage; /** 母音ごとの口（11/27〜） */ mouth?: Partial<Record<string, ArtImage>>; /** 表情違い（11/27〜・chara-video-expr.py） */ expr?: Partial<Record<Expr, { closed: ArtImage; talk?: ArtImage }>> }>>;
export type Expr = "surprised" | "shock" | "wink";
/**
 * 台詞から表情を決める（11/27〜・競合の調査: 合成音声の動画は表情・ポーズの切り替えがいちばん多い）。
 * ずんだもん: 「！」・「え、」で驚き、困る言葉で青ざめ。つむぎ: 「！」で驚き、勧める・締める言葉で得意げ
 */
export function lineExpr(who: Who, text: string): Expr | undefined {
  if (who === "ずんだもん") {
    if (/^(え[、っ]|ええ|えっ)|！|びっくり|すごい/.test(text)) return "surprised";
    if (/(高い|高くなる|足りない|困る|止まる|割れ|損|使えない|ないのだ)/.test(text)) return "shock";
    return undefined;
  }
  if (/！/.test(text)) return "surprised";
  if (/(いいね|安心だよ|おすすめ|選んでね|見てね|だね。$)/.test(text)) return "wink";
  return undefined;
}

/** 話し手の名前の札（話している人は塗り、もう1人は線だけ） */
function NamePlate({ who, active, style }: { who: Who; active: boolean; style?: CSSProperties }) {
  const color = SPEAKER_COLOR[who];
  return (
    <div
      style={{
        display: "flex", width: L.plate.w, marginBottom: 14, padding: "14px 0", justifyContent: "center", borderRadius: 14,
        background: active ? color : C.bg, border: `3px solid ${active ? color : C.onDarkSub}`,
        color: active ? C.white : C.onDarkSub, fontSize: Math.min(L.plate.font, Math.floor((L.plate.w - 32) / textEm(SPEAKER_NAME[who]))), fontWeight: 900,
        ...style,
      }}
    >
      {SPEAKER_NAME[who]}
    </div>
  );
}

/**
 * 話し手の枠。立ち絵があれば高さ art.imgH で下ぞろえ（枠からはみ出た左右は切る）、名前の札は絵の下に重ねる。
 * 話している人は濃く、もう1人は 0.92 倍・暗く。口の開いた絵（*-talk.png）があり mouthOpen なら、話している人はそちらを使う。
 * 立ち絵がなければ名前の札だけ
 */
/** 立ち絵の枠（絵だけ）。ox・oy は描く紙の左上（video.tsx が話している人の絵だけを小さな紙に描くときに使う） */
function SpeakerArt({ x, active, art, mouthOpen, dy = 0, ox = 0, oy = 0 }: { x: number; active: boolean; art: NonNullable<CharaArt[Who]>; mouthOpen?: boolean; dy?: number; ox?: number; oy?: number }) {
  const A = L.art;
  const img = active && mouthOpen && art.talk ? art.talk : art.closed;
  // バストアップ（bust）: 絵の上から bust 割を枠の高さに合わせて拡大し、上ぞろえで切る
  const bust = x === SLOT.left ? A.bust : (A.bustRight ?? A.bust);
  const h = bust ? Math.round((A.h / bust) * (active ? 1 : 0.94)) : Math.round(A.imgH * (active ? 1 : 0.92));
  const w = Math.round((img.w * h) / img.h);
  const left = x === SLOT.left ? A.left : A.right;
  const top = A.bust ? Math.round(A.h * (active ? 0 : 0.06)) + (x === SLOT.left ? 0 : (A.topRight ?? 0)) : A.h - h;
  return (
    <div style={{ ...col, position: "absolute", left: left - ox, top: A.y + dy - oy, width: A.w, height: A.h, justifyContent: "flex-end", alignItems: "center", overflow: "hidden", borderRadius: A.bust ? 20 : 0 }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={img.src} width={w} height={h} style={{ position: "absolute", left: Math.round((A.w - w) / 2) + (x === SLOT.left ? 0 : (A.dxRight ?? 0)), top, width: w, height: h, opacity: active ? 1 : 0.5 }} />
    </div>
  );
}

function SpeakerSlot({ who, x, active, art, mouthOpen, plate, dy = 0, hideArt = false }: { who: Who; x: number; active: boolean; art?: CharaArt[Who]; mouthOpen?: boolean; plate: number; dy?: number; hideArt?: boolean }) {
  const color = SPEAKER_COLOR[who];
  const A = L.art;
  if (art) {
    const left = x === SLOT.left ? A.left : A.right;
    // 名前の札は立ち絵の上に出す（絵に重ねない。11/23 ユーザー）
    const plateTop = A.y - Math.ceil(L.plate.font * 1.45) - 28 - 8;
    return (
      <>
        {hideArt ? null : <SpeakerArt x={x} active={active} art={art} mouthOpen={mouthOpen} dy={dy} />}
        {plate > 0 ? <NamePlate who={who} active={active} style={{ position: "absolute", left: left + Math.round((A.w - L.plate.w) / 2), top: plateTop, marginBottom: 0, opacity: plate }} /> : null}
      </>
    );
  }
  return (
    <div style={{ ...col, position: "absolute", left: x, top: SLOT.y, width: SLOT.w, height: SLOT.h, justifyContent: "flex-end", alignItems: "center", border: `3px dashed ${active ? color : C.bar}`, borderRadius: 20 }}>
      <NamePlate who={who} active={active} />
    </div>
  );
}

/**
 * 字幕の1行。edge のときは白い文字を話し手の色で縁取る（袋文字: 縁取りした文字の上に、縁なしの白い文字を重ねる。
 * WebkitTextStroke は線の中心が字の輪郭で内側にも食い込むので、外へ出す太さの2倍の縁の層と、白の層を2枚重ねる）
 */
function SubLine({ text, who }: { text: string; who: Who | null }) {
  const base: CSSProperties = { display: "flex", fontSize: SUB.font, lineHeight: SUB.lineHeight, fontWeight: 900, whiteSpace: "nowrap" };
  if (!SUB.edge) return <div style={{ ...base, color: C.ink }}>{text}</div>;
  const edge = who ? SPEAKER_COLOR[who] : C.bar;
  return (
    <div style={{ display: "flex", position: "relative" }}>
      <div style={{ ...base, color: edge, WebkitTextStroke: `${SUB.edge * 2}px ${edge}` }}>{text}</div>
      <div style={{ ...base, position: "absolute", left: 0, top: 0, color: C.white }}>{text}</div>
    </div>
  );
}

/**
 * 字幕の残り時間（11/23〜）: そのページが替わるまでを、話し手の色の線が帯の上辺を左から右へ等速で伸びて表す。
 * prog は 0〜1（SUB_STEPS 段）。video.tsx は線だけの小さな絵（ringSprite）を毎コマ重ねる
 */
const RING = 10;
export const SUB_STEPS = 240;
/** 字幕の縁の線の長さ（px）。0 なら描かない */
export const ringPx = (who: Who | null, prog: number) => (!who || prog <= 0 ? 0 : Math.round(prog * SUB.w));
function SubRing({ who, prog, dy, ox = 0, oy = 0 }: { who: Who | null; prog: number; dy: number; ox?: number; oy?: number }) {
  const px = ringPx(who, prog);
  if (!who || !px) return null;
  const w = SUB.w, h = SUB.h, color = SPEAKER_COLOR[who];
  // 上辺だけを左から右へ（11/23 ユーザー「上辺だけにして」）
  const seg: CSSProperties[] = [{ left: 0, top: 0, width: px, height: RING }];
  return (
    <div style={{ display: "flex", position: "absolute", left: SUB.x - ox, top: SUB.y + dy - oy, width: w, height: h, borderRadius: 20, overflow: "hidden" }}>
      {seg.map((st, i) => <div key={i} style={{ display: "flex", position: "absolute", background: color, ...st }} />)}
    </div>
  );
}
/** t 秒の字幕の縁の進み（0〜1・SUB_STEPS 段） */
export function subProgress(tl: Timeline, t: number): number {
  const { page } = stateAt(tl, t);
  if (!page || !(page.end > page.start)) return 0;
  return Math.min(1, Math.floor(((t - page.start) / (page.end - page.start)) * SUB_STEPS + 1e-6) / SUB_STEPS);
}

function Subtitle({ who, text, dy = 0 }: { who: Who | null; text: string; dy?: number }) {
  // 帯の端の線は見えない色にして字の位置だけ残す（色の線は SubRing が縁を一周させる。11/23）
  const right = SUB.edgeSide === "speaker" && who === "つむぎ";
  const edgeLine = `14px solid ${C.white}`;
  const tag = SUB.tag === "always";
  return (
    <div style={{ ...row, position: "absolute", left: SUB.x, top: SUB.y, width: SUB.w, height: SUB.h, background: C.white, borderRadius: 20, borderLeft: right ? "none" : edgeLine, borderRight: right ? edgeLine : "none" }}>
      {tag ? (
        <div style={{ ...row, width: SUB.tagW, justifyContent: "center", marginLeft: SUB.padX - 14 }}>
          {who ? (
            <div style={{ display: "flex", padding: "10px 18px", borderRadius: 12, background: SPEAKER_COLOR[who], color: C.white, fontSize: Math.min(32, Math.floor((SUB.tagW - 36) / textEm(SPEAKER_NAME[who]))), fontWeight: 900 }}>{SPEAKER_NAME[who]}</div>
          ) : null}
        </div>
      ) : null}
      <div style={{ ...col, width: SUB_TEXT_W, marginLeft: tag ? SUB.gap : right ? SUB.padX : SUB.padX - 14, transform: `translateY(${dy}px)` }}>
        {wrapSubtitle(text).map((l, i) => (
          <SubLine key={i} text={l} who={who} />
        ))}
      </div>
    </div>
  );
}

/** 章の絵が出る秒（2章目からは声の CHAPTER_LEAD 秒前。章のジングルと同時。その間は字幕なし） */
export const chapterShownAt = (c: TimelineChapter) => (c.index > 1 ? c.start - CHAPTER_LEAD : c.start);
/** 章の頭（声の始まり）からの秒。章の絵が先に出ている間は 0（cue の秒 0 の項目は章の絵と一緒に出る） */
export const localAt = (c: TimelineChapter, t: number) => Math.max(0, t - c.start);

/** t 秒（動画の頭から）に映すもの: 章・台詞（行の間は直前の台詞を残す）・字幕のページ */
export function stateAt(tl: Timeline, t: number) {
  const ch = [...tl.chapters].reverse().find((c) => chapterShownAt(c) <= t) ?? tl.chapters[0];
  const li = ch.lines.findLastIndex((l) => l.start <= t);
  const line = li >= 0 ? ch.lines[li] : null;
  const pi = line ? Math.max(0, line.pages.findLastIndex((p) => p.start <= t)) : -1;
  return { ch, li, line, pi, page: line ? line.pages[pi] : null, talking: !!line && t < line.end };
}

export type FrameOpts = {
  /** 項目を 0.4 秒かけて出さず、出る秒で一度に出す（video.tsx。絵が変わるところだけ PNG にするため） */
  instant?: boolean;
  art?: CharaArt;
  /** 話している人の口を開いた絵にする（立ち絵に *-talk.png があるとき） */
  mouthOpen?: boolean;
  /** 声の大きさ（0〜3。video.tsx が声の波形から入れる）。話している人を上に弾ませる */
  level?: number;
  /**
   * "base": 毎コマ動くもの（話している人の立ち絵・字幕の縁の線）を描かない土台（11/24〜 video.tsx。動くものは
   * speakerSprite・ringSprite の小さな絵を ffmpeg で毎コマ重ねる）
   */
  layer?: "base";
  /** カメラ（11/27 動きの見本〜）: カードの中身を拡大・移動する。x・y は px（拡大の後） */
  camera?: { scale: number; x: number; y: number };
};

/** 話している人の立ち絵の y のずれ（話し始めの浮き上がり＋声の大きさ）。frameAt と video.tsx で同じ式 */
export const speakerDy = (spk: number | undefined, level = 0) => (spk === undefined ? 0 : settle(spk, SPK_UP)) - level * LEVEL_Y;
/** 字幕（と縁の線）の y のずれ（ページが替わったときの浮き上がり） */
export const subDy = (sub: number | undefined) => (sub === undefined ? 0 : settle(sub, SUB_Y));

/**
 * ffmpeg で重ねる小さな絵の場所（1920x1080 の座標・すべて偶数）。立ち絵は浮き上がり（最大 SPK_UP＋声 3段）の分だけ上に広く、
 * 縁の線は字幕の浮き上がり（SUB_Y）の分だけ下に広く取る
 */
const even = (v: number, up = false) => (up ? Math.ceil(v / 2) * 2 : Math.floor(v / 2) * 2);
export function spriteRegion(kind: Who | "ring"): { x: number; y: number; w: number; h: number } {
  if (kind === "ring") return { x: even(SUB.x), y: even(SUB.y), w: even(SUB.w + 2, true), h: even(RING + SUB_Y + 4, true) };
  const A = L.art;
  const left = kind === "ずんだもん" ? A.left : A.right;
  const x = Math.max(0, even(left - 2)), y = Math.max(0, even(A.y + SPK_UP - 3 * LEVEL_Y - 4));
  return { x, y, w: even(Math.min(W, left + A.w + 2) - x, true), h: even(Math.min(H, A.y + A.h + 2) - y, true) };
}
/** 話している人の立ち絵だけ（spriteRegion の大きさの透明な紙） */
export function speakerSprite(who: Who, art: NonNullable<CharaArt[Who]>, mouthOpen: boolean, dy: number, expr?: Expr, vowel?: string): ReactElement {
  const R = spriteRegion(who);
  // 母音の口（表情がないときだけ。表情のときは開く・閉じるの2つ）
  const vm = !expr && vowel && vowel !== "_" ? art.mouth?.[vowel] : undefined;
  const a = vm ? { closed: vm } : (expr && art.expr?.[expr]) || art;
  const pop = expr === "surprised" && dy < -1;
  return (
    <div style={{ display: "flex", position: "relative", width: R.w, height: R.h, ...(pop ? { transform: "scale(1.05)", transformOrigin: "center bottom" } : {}) }}>
      <SpeakerArt x={who === "ずんだもん" ? SLOT.left : SLOT.right} active art={a} mouthOpen={mouthOpen} dy={dy} ox={R.x} oy={R.y} />
    </div>
  );
}
/** 字幕の縁の線だけ（px の長さ。spriteRegion("ring") の大きさの透明な紙） */
export function ringSprite(who: Who, px: number, dy: number): ReactElement {
  const R = spriteRegion("ring");
  return (
    <div style={{ display: "flex", position: "relative", width: R.w, height: R.h }}>
      <SubRing who={who} prog={px / SUB.w} dy={dy} ox={R.x} oy={R.y} />
    </div>
  );
}
/** 何も描かない透明な紙 */
export const emptySprite = (w: number, h: number): ReactElement => <div style={{ display: "flex", width: w, height: h }} />;

/** 項目が出たか（instant のとき）。reveal は四捨五入してあるので 2ms の余裕を見る */
export const revealedAt = (reveal: Record<string, number>, local: number) => Object.keys(reveal).filter((k) => local >= reveal[k] - 0.002);

/** React の要素を、関数の部品を呼んで最後まで開く（描かずに fit の計算だけを走らせる） */
function expand(node: ReactNode): void {
  if (node == null || typeof node !== "object") return;
  if (Array.isArray(node)) return node.forEach(expand);
  const el = node as ReactElement<{ children?: ReactNode }>;
  if (typeof el.type === "function") return expand((el.type as (p: unknown) => ReactNode)(el.props));
  expand(el.props?.children);
}

/**
 * 本文が MIN_FONT に届かない所・行の高さに入らない所の一覧（「3章「…」: 表のセル（2列目）「…」は 28px …」）。
 * 空なら問題なし。render.ts stills・video.tsx はこれが空でなければ止まる（data.json の文字を短くする・行を減らす）
 */
export function fontProblems(tl: Timeline): string[] {
  const out: string[] = [];
  for (const ch of tl.chapters) {
    probe = [];
    try {
      expand(frameAt(tl, ch.stillAt, { instant: true }));
    } finally {
      for (const p of new Set(probe)) out.push(`${ch.index}章「${ch.title}」: ${p}`);
      probe = null;
    }
  }
  return out;
}

/** 右上に常駐させる「次」章の予告文。endScreen や次章が endScreen のときは null */
function nextHudLabel(tl: Timeline, ch: TimelineChapter): string | null {
  if (tl.showNextHud === false || ch.scene.type === "endScreen") return null;
  const nextCh = tl.chapters[ch.index];
  if (!nextCh || nextCh.scene.type === "endScreen") return null;
  if (nextCh.hud?.trim()) return nextCh.hud.trim();
  const short = nextCh.title.replace(/^[^：:]{1,8}[：:]/, "").trim() || nextCh.title;
  return Array.from(short).length > 14 ? `${Array.from(short).slice(0, 13).join("")}…` : short;
}

/** t 秒（動画の頭から）のコマ */
export function frameAt(tl: Timeline, t: number, opts: FrameOpts = {}): ReactElement {
  const { ch, line, page } = stateAt(tl, t);
  const local = localAt(ch, t);
  const who = line?.who ?? null;
  const date = tl.date.replace(/-/g, "/");
  // instant: 出た項目はずっと前に、まだの項目はずっと後に出ることにする（shown が 1 か 0 になる）
  const shownSet = opts.instant ? new Set(revealedAt(ch.scene.reveal, local)) : null;
  const anim = animAt(tl, t);
  const base = shownSet ? { ...ch, scene: { ...ch.scene, reveal: Object.fromEntries(Object.keys(ch.scene.reveal).map((k) => {
    if (!shownSet.has(k)) return [k, 1000];
    // 出てから BURST コマのあいだは「いま出ている途中」の秒にして、shown() が 0→1 になめらかに進むようにする（12/22 ユーザー「全体的にイージング」）。横棒は伸びる動きがあるので除く
    const j = anim.items[k];
    return [k, j === undefined || ch.scene.type === "bars" ? -1000 : local - (0.4 * (j + 1)) / BURST];
  })) } } : ch;
  const scene = { ...base, scene: { ...base.scene, pulse: anim.items, shake: anim.shake, grow: anim.grow, revealRaw: ch.scene.reveal } };
  const spkDy = speakerDy(anim.spk, opts.level ?? 0);
  // 土台（layer: "base"）では、話している人の立ち絵（立ち絵があるとき）と縁の線を描かない
  const base0 = opts.layer === "base";
  // 章の頭に出ている項目が1つもない表は、半透明で寄せると灰色の板に見える（12/9 ユーザー）。不透明のまま寄せる
  const blankStart = ch.scene.type === "table" && !Object.entries(ch.scene.reveal).some(([k, r]) => k.startsWith("item:") && r <= 0);
  const URL_W = 440;
  const HUD_FONT = MIN_FONT;
  const nextLabel = HEAD_IN_BAR ? nextHudLabel(tl, ch) : null;
  const hudW = nextLabel ? Math.min(620, Math.ceil(textEm(nextLabel) * HUD_FONT) + 104) : 0;
  const headMaxW = W - CARD.x * 2 - URL_W - 40 - (hudW ? hudW + 24 : 0);
  const showNext = !!nextLabel && (!ch.scene.heading || textEm(ch.scene.heading) * MIN_FONT <= headMaxW);
  const hudTextFs = nextLabel ? Math.min(HUD_FONT, Math.floor((hudW - 96) / Math.max(1, textEm(nextLabel)))) : HUD_FONT;
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H, background: C.bg, fontFamily: "Noto Sans JP" }}>
      {/* 左上: カードの見出し（12/6〜。章の帯の代わり。bigNumber・終了画面は自分の中に大きな見出しを持つので出さない） */}
      {HEAD_IN_BAR && (ch.scene.type !== "bigNumber" || ch.scene.change) && ch.scene.type !== "endScreen" && ch.scene.heading ? (
        <div style={{ display: "flex", position: "absolute", left: CARD.x + 8, top: HEADER.y - 4, height: HEADER.h, alignItems: "center", fontSize: fit(ch.scene.heading, showNext ? headMaxW : W - CARD.x * 2 - 420, showNext ? cap(44) : cap(52), MIN_FONT, "見出し"), fontWeight: 900, color: C.white }}>{ch.scene.heading}</div>
      ) : null}
      {showNext && nextLabel ? (
        <div style={{ ...row, position: "absolute", right: (L.headerX ?? 40) + URL_W + 22, top: HEADER.y - 4, height: HEADER.h, alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "#FFE100", color: C.bg, fontSize: 38, fontWeight: 900, borderRadius: 8, padding: "4px 12px", whiteSpace: "nowrap" }}>次</div>
          <div style={{ display: "flex", fontSize: hudTextFs, fontWeight: 900, color: C.white, whiteSpace: "nowrap" }}>{nextLabel}</div>
        </div>
      ) : null}
      <div style={{ display: "flex", position: "absolute", right: (L.headerX ?? 40) + 8, top: HEADER.y, height: HEADER.h - 8, alignItems: "center", fontSize: MIN_FONT, fontWeight: 900, color: C.url }}>used.gadelog.com</div>
      <div style={{ ...col, position: "absolute", left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, padding: CARD.pad, background: C.white, borderRadius: 24, ...(opts.camera ? { overflow: "hidden" } : {}), ...(() => { const f = slideFrame(ch, t); return f === undefined ? {} : { transform: `translateX(${Math.round(SLIDE_PX * (1 - easeOut(f / SLIDE_F)))}px)`, opacity: blankStart ? 1 : 0.35 + 0.65 * easeOut(f / SLIDE_F) }; })() }}>
        {opts.camera ? (
          <div style={{ ...col, width: "100%", height: "100%", transform: `translate(${opts.camera.x}px, ${opts.camera.y}px) scale(${opts.camera.scale})`, transformOrigin: "center center" }}>
            <SceneBody ch={scene} t={local} />
          </div>
        ) : calloutShrink(ch) ? (
          <div style={{ ...col, width: "100%", height: "100%", transform: `scale(${ch.scene.type === "photo" ? 0.87 : 0.92})`, transformOrigin: "center top" }}>
            <SceneBody ch={scene} t={local} />
          </div>
        ) : (
          <SceneBody ch={scene} t={local} />
        )}
        <Overlays ch={scene} t={local} />
        {burstOn(ch.scene.reveal, local) ? (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img src={burstImage(CARD.w, CARD.h)} width={CARD.w} height={CARD.h} style={{ position: "absolute", left: 0, top: 0, width: CARD.w, height: CARD.h, borderRadius: 24 }} />
        ) : null}
      </div>
      {ch.scene.type === "endScreen" ? <EndScreenSlots s={ch.scene} t={local} /> : null}
      <ThinkBubble ch={ch} t={local} />
      {/* 立ち絵はカードの上に描く（d2 では立ち絵がカードの下の角に少し重なる） */}
      <SpeakerSlot who="ずんだもん" x={SLOT.left} active={who === "ずんだもん"} art={opts.art?.ずんだもん} mouthOpen={opts.mouthOpen} plate={plateOpacity(t)} dy={who === "ずんだもん" ? spkDy : 0} hideArt={base0 && who === "ずんだもん"} />
      <SpeakerSlot who="つむぎ" x={SLOT.right} active={who === "つむぎ"} art={opts.art?.つむぎ} mouthOpen={opts.mouthOpen} plate={plateOpacity(t)} dy={who === "つむぎ" ? spkDy : 0} hideArt={base0 && who === "つむぎ"} />
      <Subtitle who={who} text={page?.text ?? ""} dy={subDy(anim.sub)} />
      {base0 ? null : <SubRing who={who} prog={subProgress(tl, t)} dy={0} />}
      {FOOT_Y === null ? null : <div style={{ display: "flex", position: "absolute", left: SUB.x + 8, top: FOOT_Y, fontSize: 26, fontWeight: 500, color: C.onDarkSub }}>{`${date} 時点・大手中古ショップ${tl.shops}店の在庫から`}</div>}
    </div>
  );
}
