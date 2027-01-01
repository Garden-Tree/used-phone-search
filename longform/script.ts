/**
 * 横動画の台本（<フォルダ>/script.md）を読む。voice-draft.ts（声の試作）と timeline.ts（映像の時間割）で共有する
 *
 * - 本文は最初の --- から次の --- まで
 * - 「## 0:00 章の名前」で章、「【画面】…」はその章で映すもの、「つむぎ: 」「ずんだもん: 」で始まる行が台詞
 */

export type Who = "つむぎ" | "ずんだもん";
export const SPEAKERS: Record<Who, string> = { つむぎ: "春日部つむぎ/ノーマル", ずんだもん: "ずんだもん/ノーマル" };
/** 行の間・章の間（秒）。voice-draft.m4a と同じ。章の間は章のジングル（video.tsx・約0.7秒）が入るよう 1.1 秒 */
export const LINE_GAP = 0.20;
export const CHAPTER_GAP = 1.1;
/** 2章目からは、章の絵（とジングル）を声の始まりの この秒数 前に出す（章の間の 0.2 秒目。前の台詞の余韻を残す） */
export const CHAPTER_LEAD = 0.9;
/** voice-draft の既定の速さ（キャッシュの鍵に入るので、同じ値でないと声のキャッシュに当たらない） */
export const DEFAULT_LONG_SPEED = 1.22;
/** 読点・句点の間の倍率。ショート（shorts/voice.ts の DEFAULT_PAUSE）と同じくエンジンの半分（10/24 ユーザーの指示で横動画も） */
export const LONG_PAUSE = 0.5;

/**
 * shorts の speakable が知らない語・記号を、台本のうちに読みへ直す。
 * 「7万件」「新しめ」などショートでも出る読み違いは shorts/voice.ts の READING_FIXES（speakable が合成の前に通す）
 */
const EN_NUM: Record<string, string> = { "1": "ワン", "2": "ツー", "3": "スリー", "4": "フォー", "5": "ファイブ", "6": "シックス", "7": "セブン", "8": "エイト", "9": "ナイン", "10": "テン", "11": "イレブン", "12": "トゥエルブ", "13": "サーティーン", "14": "フォーティーン", "15": "フィフティーン", "16": "シックスティーン", "17": "セブンティーン", "18": "エイティーン", "19": "ナインティーン", "20": "トゥエンティ" };
/**
 * 機種の数字は英語読み（12/28 ユーザー決定）。金額・台数・容量・iOS の数字は日本語のまま。
 * 機種名だけの 11〜18 は、後ろが助詞や Pro などのときだけ直す。1けたは「iPhone 8」「Pixel 8a」のように名前つきで書いたときだけ。iOS の話をしている台詞の数字だけの 11〜18 は直さない（iOS の番号と区別できない）
 */
export function modelEnglish(text: string): string {
  return text
    .replace(/(?<![A-Za-z0-9])A(1\d|20)(?![\dA-Za-z])/g, (m, n: string) => EN_NUM[n] ? `エー${EN_NUM[n]}` : m)
    .replace(/(?<![A-Za-z0-9])M([1-5])(?![\dA-Za-z])/g, (m, n: string) => EN_NUM[n] ? `エム${EN_NUM[n]}` : m)
    .replace(/SE\s?([23])(?!\d)/g, (_m, n: string) => `エスイー${n === "2" ? "ツー" : "スリー"}`)
    // 「6s」「5s」は名前だけでも英語読み（シックスエス。1/1 ユーザー指示）
    .replace(/(?<![\dA-Za-z.,])([56])s(?![A-Za-z])/g, (_m, n: string) => `${EN_NUM[n]}エス`)
    .replace(/(iPhone|Pixel) ?(\d{1,2})(?![\d.,%万円台店])(e|a)?/g, (m, b: string, n: string, e?: string) => EN_NUM[n] ? `${b} ${EN_NUM[n]}${e === "e" ? "イー" : e === "a" ? "エー" : ""}` : m)
    .replace(/(?<![\d.,/約第年月]|iOS ?|^.*iOS.*)(1[1-8])(e(?![a-z])|(?=\s?(?:Pro|Plus|mini|Air)|[のはがをともにでなだ、。・」？！…]|って|まで|から|より|みたい|以降|以上|以下|$))/g, (_m, n: string, e: string) => EN_NUM[n] + (e ? "イー" : ""));
}

export function forVoice(text: string): string {
  text = text.replace(/\\n|\r?\n/g, ""); // 改行（文字の \n も）は読まない（「かうならえぬ」・12/15）
  text = modelEnglish(text);
  const words: [RegExp, string | ((...a: string[]) => string)][] = [
    // 「18.7.7」を「ジュウハッテンナナ、ナナ」・SMTB を「エスエムテラ」と読む（銀行アプリの回・12/25）
    [/18\.7\.7/g, "ジュウハッテンナナテンナナ"], [/18\.7\.6/g, "ジュウハッテンナナテンロク"], [/SMTB/g, "エスエムティービー"],
    // Tensor を「テンソー」と読む（Pixel の回・11/6）
    [/Tensor G2/g, "テンサージーツー"], [/Tensor G3/g, "テンサージースリー"], [/Tensor G4/g, "テンサージーフォー"], [/G3/g, "ジースリー"],
    [/USB-C/g, "ユーエスビーシー"], [/MagSafe/g, "マグセーフ"], [/(\d+)Hz/g, "$1ヘルツ"], [/\bOS\b/g, "オーエス"],
    [/\bMac\b/g, "マック"], [/\bApple\b/g, "アップル"], [/\bOK\b/g, "オーケー"], [/〜/g, "ー"], [/あーし/g, "アーシ"], [/△/g, "サンカク"], [/×/g, "バツ"],
    // 「へたってる」の「へ」を助詞（エ）と読む・「3.0万円」は「サンテンゼロ」・「数字はね」は「ハネ」・「あと13は」は「アトジュウ／サンワ」（10/22）
    [/へた(?=っ)/g, "ヘタ"], [/(\d)\.0万/g, "$1万"], [/数字はね/g, "数字わね"], [/あと(\d)/g, "あと、$1"],
    // 「今日の分」を「ワケ」・「なんとなく強そう」を「キョウソウ」・「得って」を「エッテ」と読む（10/23）
    [/の分(?!かれ)/g, "のぶん"], [/強そう/g, "つよそう"], [/得って/g, "トクって"],
    // 「で十分」を「ジュップン」（10分）と読む（iPad・10/23）
    [/十分/g, "じゅうぶん"],
    // 「直す一択」（画面割れ回・12/22 ユーザー指示）
    [/一択/g, "イッタク"],
    // 「1年あたり」が「あなり」に聞こえる（イチネンア'タリと1語にまとまる）→ 2語に分ける（5万円の回・12/22 ユーザー指摘）
    [/1年あたり/g, "いち年当たり"],
    // 「その間」を「ソノカン」と読む（12/31 ユーザー指摘）
    [/その間/g, "そのあいだ"],
    // 「右上」を「ミギジョオ」と読む（SE の回・12/22 ユーザー指摘）
    [/右上/g, "みぎうえ"], [/左上/g, "ひだりうえ"],
    [/危うく/g, "あやうく"],
    // 銀行アプリの回（12/28 ユーザー指摘）: 「アケナイ」「イレナク」「ダイチガイ」「モットゴ」と読む
    [/思って、運営者/g, "思ってうんえいしゃ"],
    [/運営者/g, "うんえいしゃ"],
    [/開けない/g, "ひらけない"], [/解除すれば入れる/g, "解除すれば、はいれる"], [/入れなく/g, "はいれなく"], [/大違い/g, "おおちがい"], [/もっと後(?!半)/g, "もっとあと"],
    // 「4G」を「ヨン／ジイ」と読む（「4時」に聞こえる）→ フォージー。64GB・G4 は対象外（11の回・1/1 ユーザー指示）
    [/(?<![\dA-Za-z.])4G(?![A-Za-z\d])/g, "フォージー"],
    // 「293g」を「ジー」と読む → グラム（重さ比べ・12/17）。GB・5G などの大文字は対象外
    [/(\d)g(?![A-Za-z])/g, "$1グラム"],
    [/年(\d)/g, "ねん$1"],
    // 「安いほど損」の読みと、「年に約1.5万円」を「トシニ」と読むのを直す（12/9）
    [/安いほど損/g, "やすいほどそん"], [/(?<![来今昨毎])年に(?=約|\d)/g, "ねんに"],
    [/　/g, "、"],
    // 「最安が」を「サイアンガ」と読む（10/24・どこで買う）
    [/最安が/g, "さいやすが"],
    // 「絵を描く」を「エガク」と読む → 「かく」（お絵描き・描いて も同じ。10/23 ユーザー指示）
    [/描/g, "か"],
    // 「SIM」を「エスアイエム」と読む → 「シム」（eSIM も。10/24 ユーザー指示）
    [/eSIM/g, "イーシム"], [/SIM/g, "シム"],
    // 「LiDAR」を1字ずつ読まないように（Pro と無印・10/25）
    [/LiDAR/g, "ライダー"],
    // 何世代まで（10/25）: 「iOS」を1字ずつ読まない・iPhone X／XS／XR は Apple の読み（テン）・「Intelligence」をカナに。X（旧 Twitter）は台本に「エックス」と書く（X はテンになる）
    // 大きい画面（10/26）: 「39時間」を「サンジュウ／クジカン」と2つに切って読む（30と9時間に聞こえる）
    [/39時間/g, "サンジュウクジカン"], [/29時間/g, "ニジュウクジカン"],
    // 楽天モバイル（10/26）: 「iOS 14.4」がジュウ／ヨンテンヨンに切れる → 1つの数に
    [/iOS 14\.4/g, "アイオーエス ジュウヨンテンヨン"],
    [/iOS/g, "アイオーエス"], [/\bXS\b/g, "テンエス"], [/\bXR\b/g, "テンアール"], [/\bX\b/g, "テン"], [/Intelligence/g, "インテリジェンス"],
    // PROLED・MBP vs Air（10/29）: 「1,600ニト」がイチマンロクセン／ニト・「500ニト」がゴセン／ニトになる（ニを数字と読む）→ 数を漢数字に。
    // 「Adobe」をアドベ・「P3」をピーサン・「Thunderbolt 5」をサンダーボルトゴ・「3分の1」をサンプンノイチと読む
    [/(\d{1,2}),?(\d{3})ニト|(\d{1,3})ニト/g, (m: string) => `${kanjiNum(Number(m.replace(/[^\d]/g, "")))}ニト`],
    [/Adobe/g, "アドビ"], [/\bP3\b/g, "ピースリー"], [/Thunderbolt\s*5/g, "サンダーボルトファイブ"], [/Thunderbolt\s*4/g, "サンダーボルトフォー"],
    [/(\d)分の1/g, "$1ぶんのいち"],
    // 「約12.9万円」がヤクジュウ／ニイテン／キュウマンエンに切れて「約10、2.9万」に聞こえる → 1語に（初売りの回・12/24。11.x・14.x は切れても正しく聞こえる）
    [/12\.([1-9])万円/g, (_m: string, f: string) => `ジュウニーテン${DIGIT_KANA[f]}マンエン`],
    // 「最大24時間」がニジュウ／ヨジカン、「1.23キロ」がイッテンニイ／サンキロ、「35台のうち11台」がウチジュウ／イチダイに切れる（10/29）
    [/(\d{2})時間/g, (_m: string, n: string) => `${hourKana(Number(n))}ジカン`],
    [/(\d)\.(\d+)キロ/g, (_m: string, i: string, f: string) => `${INT_TEN[i] ?? i + "テン"}${[...f.replace(/0+$/, "")].map((c) => DIGIT_KANA[c]).join("")}キロ`],
    // 「102台のうちランクBが」がウチランク／ビー／ガ、「メモリ16GB」がメモリジュウ／ロクギガに切れる（10/29）→ 読点を足す
    // 「来そう」を「キタソウ」と読む（12/28 ユーザー指示）
    [/来そう/g, "きそう"],
    [/のうち(?![、に])/g, "のうち、"] /* 「今のうちに」は切らない（11/23「今のうち、に」と読んだ） */, [/メモリ(\d)/g, "メモリ、$1"],
    // 「PROLED」を「プロエルイーディー」と読む（字幕は PROLED のまま。「PROLED XDR」は続けてエックスディーアール。10/29 ユーザー指示）
    [/PROLED/g, "プロエルイーディー"], [/\bXDR\b/g, "エックスディーアール"],
    // 「その差は」がサハ・「何なのだ」がナニナノダ・「差し込み口」がサシコミコウ（MBP vs Air・10/29 ユーザー指示）
    // 「差は1,159円」がサワセンヒャク／ゴジュウキュウエンに切れる・「1,333件」をサンゲン（軒）と読む（12 は今買い？・11/14）
    [/差は(?=1,\d{3}円)/g, "さわ、"], [/3件/g, "3けん"],
    [/差は/g, "さわ"], [/何なの/g, "なんなの"], [/何だ/g, "なんだ"], [/何の/g, "なんの"], [/何です/g, "なんです"], [/何でしょ/g, "なんでしょ"], [/差し込み口/g, "さしこみぐち"],
    // 「BEST5」を「ビーイーエスティーゴ」と読む（地雷・11/6 ユーザー指示）
    [/BEST\s*5/g, "ベストファイブ"],
    // 「2つ上」「1つ上」の「上」を「ジョウ」と読む（売って買い替えると・11/3 ユーザー指示。ショートの READING_FIXES と同じ直し）
    [/([1-3])つ上/g, (_m: string, n: string) => `${{ "1": "ひとつ", "2": "ふたつ", "3": "みっつ" }[n]}うえ`],
    // 周辺機器・電源系ブランド・単位（12/4 BF 周辺機器回）
    [/USB-A/g, "ユーエスビーエー"],
    [/Anker/g, "アンカー"], [/MagGo/g, "マグゴー"], [/Power Bank/g, "パワーバンク"],
    [/PowerPort\s*III/g, "パワーポートスリー"], [/PowerPort/g, "パワーポート"],
    [/PowerLine\s*III/g, "パワーラインスリー"], [/PowerLine/g, "パワーライン"],
    [/3-Port/g, "スリーポート"], [/Nano II/g, "ナノツー"], [/\bNano\b/g, "ナノ"], [/\bZolo\b/g, "ゾロ"],
    [/\bSlim\b/g, "スリム"], [/\bFlow\b/g, "フロー"], [/\bPod\b/g, "ポッド"], [/Qi2/g, "チーツー"],
    [/\bESR\b/g, "イーエスアール"], [/TORRAS/g, "トラス"], [/Ostand/g, "オースタンド"], [/Q3\s*Spin/g, "キュースリースピン"],
    [/NIMASO/g, "ニマソ"],
    [/\bMIL\b/g, "ミル"], [/(\d[\d,]*)mAh/g, "$1ミリアンペアアワー"],
    [/(\d+(?:\.\d+)?)W(?![A-Za-z])/g, "$1ワット"], [/(\d+(?:\.\d+)?)mm\b/g, "$1ミリ"], [/(\d+(?:\.\d+)?)m(?![A-Za-z])/g, "$1メートル"],
    // Galaxy 回（12/21）: Dimensity 6100+ の「+」を「タス」と読まない・Z4/Z5/Z6 を「ズィイ」と読まない
    [/Dimensity\s*6100\+/g, "ディメンシティ ロクセンヒャクプラス"],
    [/\bZ4\b/g, "ゼット4"], [/\bZ5\b/g, "ゼット5"], [/\bZ6\b/g, "ゼット6"],
    // 画面割れ回（12/21）: AppleCare+ の「+」を「タス」、True Tone を「トルウトオン」と読まない
    [/AppleCare\+/g, "アップルケアプラス"], [/True\s*Tone/g, "トゥルートーン"],
  ];
  return words.reduce((t, [re, to]) => t.replace(re, to as string), text);
}

const DIGIT_KANA: Record<string, string> = { "0": "ゼロ", "1": "イチ", "2": "ニー", "3": "サン", "4": "ヨン", "5": "ゴー", "6": "ロク", "7": "ナナ", "8": "ハチ", "9": "キュー" };
const INT_TEN: Record<string, string> = { "1": "イッテン", "2": "ニーテン", "3": "サンテン" };
/** 10〜99 の時間の読み（24 → ニジュウヨ。後ろにジカン） */
function hourKana(n: number): string {
  const ones = ["", "イチ", "ニ", "サン", "ヨ", "ゴ", "ロク", "ナナ", "ハチ", "ク"];
  const tens = ["", "ジュウ", "ニジュウ", "サンジュウ", "ヨンジュウ", "ゴジュウ", "ロクジュウ", "ナナジュウ", "ハチジュウ", "キュウジュウ"];
  return tens[Math.floor(n / 10)] + ones[n % 10];
}

/** 1〜99999 を漢数字に（「千六百」。ニトの前だけで使う） */
function kanjiNum(n: number): string {
  const d = "〇一二三四五六七八九";
  const units: [number, string][] = [[10000, "万"], [1000, "千"], [100, "百"], [10, "十"]];
  let out = "";
  for (const [u, k] of units) {
    const q = Math.floor(n / u);
    if (q) out += (q === 1 && u !== 10000 ? "" : d[q]) + k;
    n %= u;
  }
  return out + (n ? d[n] : "");
}

/** 「…」で終わる台詞のあとの間（秒）。1/1〜・ユーザー「…でポーズを入れて」。文の途中の「…」は shorts/voice.ts が約0.6秒空ける */
const ELLIPSIS_GAP = 0.55;
const gapAfter = (text: string) => (/…[。！？!?]?$/.test(text) ? ELLIPSIS_GAP : undefined);

/** 「（間 0.7）」だけの行: 次の台詞の前の間を 0.7 秒にする（12/22〜。やってみせる・ためる所） */
const GAP_LINE = /^（間 (\d+(?:\.\d+)?)）$/;

export type ScriptItem = { chapter?: string; who?: Who; text?: string; gap?: number };

/** 本文を章・台詞の並びにする（voice-draft.ts の読み方そのまま） */
export function scriptItems(md: string): ScriptItem[] {
  const body = (md.split(/^---$/m)[1] ?? md).replaceAll("〔仮〕", ""); // 〔仮〕＝発表待ちの台詞の印。読まない・字幕に出さない（finish.sh が残りを止める）
  const items: ScriptItem[] = [];
  let gap: number | undefined;
  for (const line of body.split(/\r?\n/)) {
    const ch = line.match(/^## (\d+:\d+) (.+)$/);
    if (ch) items.push({ chapter: ch[2] });
    const m = line.match(/^(つむぎ|ずんだもん): (.+)$/);
    const g = line.match(GAP_LINE);
    if (g) gap = Number(g[1]);
    if (m) { items.push({ who: m[1] as Who, text: m[2], gap }); gap = gapAfter(m[2]); }
  }
  return items;
}

export type ScriptChapter = { title: string; cues: string[]; lines: { who: Who; text: string; gap?: number }[] };

/** 章ごとにまとめる（【画面】の指示も持つ） */
export function scriptChapters(md: string): ScriptChapter[] {
  const body = (md.split(/^---$/m)[1] ?? md).replaceAll("〔仮〕", ""); // 〔仮〕＝発表待ちの台詞の印。読まない・字幕に出さない（finish.sh が残りを止める）
  const out: ScriptChapter[] = [];
  let gap: number | undefined;
  for (const line of body.split(/\r?\n/)) {
    const ch = line.match(/^## (\d+:\d+) (.+)$/);
    if (ch) out.push({ title: ch[2], cues: [], lines: [] });
    const cur = out[out.length - 1];
    if (!cur) continue;
    const cue = line.match(/^【画面】\s*(.+)$/);
    if (cue) cur.cues.push(cue[1]);
    const m = line.match(/^(つむぎ|ずんだもん): (.+)$/);
    const g = line.match(GAP_LINE);
    if (g) gap = Number(g[1]);
    if (m) { cur.lines.push({ who: m[1] as Who, text: m[2], gap }); gap = gapAfter(m[2]); }
  }
  return out;
}
