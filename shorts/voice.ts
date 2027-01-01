/**
 * VOICEVOX のナレーション（任意）。VOICEVOX アプリが動いていればエンジン（http://127.0.0.1:50021）に問い合わせて WAV を作る。
 * エンジンに届かなければ、声なしで今まで通りに書き出す（例外にしない）。
 * 読み・アクセント句の直しとユーザー辞書は shorts/voiceTuning.ts。
 * 合成した WAV は (文・読みの手直し・話者・調声の設定・規則の版・辞書) のハッシュで shorts/out/voice-cache/ に置き、同じ文はエンジンなしでも使い回す。
 * 手順は shorts/README.md（キャラクターの規約は docs/voicevox-terms.md）
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isNewVsOld, hasRelatedLong, isBudget, isRank, rankDevice, isStock, isStockChange, periodOf, type BudgetScript, type DropsScript, type FoldScript, type NarrationKey, type NewUsedScript, type ProVsScript, type BatteryScript, type GenScript, type StorageScript, type RankScript, type Ios27Script, type BatterySwapScript, type OverNewScript, type MinieScript, type UnusedScript, type OldProScript, type OldProRow, type RakutenMobileScript, type IpadMiniScript, type DeviceGenScript, type StockScript, type KaitoriShopScript, type KaitoriSwapScript, type Script, type VoiceConfig } from "./types";
import { TUNING_VERSION, dictHash, ensureDictionary, clarifyTe, lengthenLongVowels, moraLengths, tuneKana, type AccentPhrase } from "./voiceTuning";

export const VOICEVOX_URL = (process.env.VOICEVOX_URL ?? "http://127.0.0.1:50021").replace(/\/$/, "");
const CACHE = process.env.VOICEVOX_CACHE ? resolve(process.env.VOICEVOX_CACHE) : resolve(__dirname, "out/voice-cache");
/**
 * 既定の話者: 春日部つむぎ（ノーマル）。全テーマの標準の声（10/21 ユーザーの指示。それまでは ずんだもん ID 3）。
 * 名前で指定し、ID はエンジン（GET /speakers）から引く。エンジンに届かないとき（キャッシュだけで書き出すとき）は DEFAULT_SPEAKER_ID
 */
export const DEFAULT_SPEAKER = "春日部つむぎ/ノーマル";
/** 標準の VOICEVOX での春日部つむぎ（ノーマル）の ID */
export const DEFAULT_SPEAKER_ID = 8;
/** エンジンに届かないときのクレジット用（標準の VOICEVOX の ID） */
const KNOWN: Record<number, string> = { 2: "四国めたん", 3: "ずんだもん", 8: "春日部つむぎ" };

/** ナレーションを付けられる場面。hookNum・hookChart（B・C の冒頭）は hook の文を使う */
export type { NarrationKey };
export const narrationKey = (sceneId: string): NarrationKey | null =>
  sceneId === "hookNum" || sceneId === "hookChart" ? "hook"
    : (["hook", "ranking", "reveal", "trend", "comment", "outro"] as const).find((k) => k === sceneId) ?? null;

const yen = (n: number) => `${n.toLocaleString()}円`;
const jpDate = (iso: string) => `${Number(iso.slice(5, 7))}月${Number(iso.slice(8, 10))}日`;

/** 検品担当のひと言を読む文に。「〜でも」「〜は」の後に読点、「おすすめ」で終われば「です」を足す（画面の文字は変えない） */
export function commentSentence(lines: string[]): string {
  const body = lines.map((l, i) => (i < lines.length - 1 && /(でも|は|ので|から|けど|なら|たら|ても)$/.test(l) ? `${l}、` : l)).join("");
  if (/[。！？]$/.test(body)) return body;
  return /おすすめ$/.test(body) ? `${body}です。` : `${body}。`;
}

/**
 * 既定のナレーション（台本の数字だけで作る。数字を足したり丸めたりしない）。
 * hook: 冒頭の問い / ranking: 3位・2位（1位は次の場面まで伏せる）/ reveal: 1位の機種・容量・下がった額と率・相場の前後
 * trend: 推移グラフ（前の日からいちばん下がった日を1文で）/ comment: 検品担当のひと言 / outro: サイトへの誘導と次回の問い
 * script.json の narration に書いた場面はそちらが優先。空文字にするとその場面は声なし
 */
export function defaultNarration(s: Script): Partial<Record<NarrationKey, string>> {
  const n = baseNarration(s);
  // 関連動画（横動画）につながるテーマは、締めの最後に本編への誘導（types.ts の RELATED_LONG_THEMES）
  if (hasRelatedLong(s) && n.outro) n.outro += RELATED_LONG_VOICE;
  return n;
}
const RELATED_LONG_VOICE = "くわしい解説は、下の関連動画からどうぞ。";

/**
 * TikTok 用の台本（render --tiktok）。TikTok はプロフィールのリンクがフォロワー1,000人からで、関連動画もない。
 * 締めの「プロフィールのリンクから見られます」を「used.gadelog.com で見られます」に、画面は「全機種の相場は／URL／で検索」にし、
 * 関連動画の声と札を外す。問いの文はそのまま。読みは speakable（「ユーズド・ガデログ・ドットコム」）
 */
export function forTikTok(s: Script): Script {
  const out = s.scenes.outro;
  const outro = narrationOf(s).outro?.replace("プロフィールのリンクから", `${out.url} で`).replace(RELATED_LONG_VOICE, "");
  return {
    ...s,
    tiktok: true,
    narration: { ...s.narration, outro },
    narrationKana: { ...s.narrationKana, outro: undefined },
    scenes: { ...s.scenes, outro: { ...out, lines: out.lines.filter((l) => !l.includes("プロフィール")), urlTail: "で検索" } },
  } as Script;
}

// provs・promax・plusvs・plusmax は同じ台本の型（ProVsScript）
const isProVs = (s: Script): s is ProVsScript => s.theme === "provs" || s.theme === "promax" || s.theme === "plusvs" || s.theme === "plusmax" || s.theme === "ultravs";

function baseNarration(s: Script): Partial<Record<NarrationKey, string>> {
  return isBudget(s) ? budgetNarration(s) : s.theme === "newused" ? newUsedNarration(s) : isProVs(s) ? (s.theme === "promax" ? proMaxNarration(s) : s.theme === "plusvs" ? plusVsNarration(s) : s.theme === "plusmax" ? plusMaxNarration(s) : s.theme === "ultravs" ? ultraVsNarration(s) : proVsNarration(s))
    : s.theme === "fold" ? foldNarration(s) : isRank(s) ? rankNarration(s) : s.theme === "battery" ? batteryNarration(s)
    : s.theme === "gen" ? genNarration(s) : s.theme === "storage" ? storageNarration(s)
    : s.theme === "ios27line" ? ios27Narration(s) : s.theme === "batteryswap" ? batterySwapNarration(s) : s.theme === "kaitoriswap" ? kaitoriSwapNarration(s) : s.theme === "overnew" ? overNewNarration(s)
    : s.theme === "minie" ? minieNarration(s) : s.theme === "unused" ? unusedNarration(s) : s.theme === "oldpro" ? oldProNarration(s) : s.theme === "mbpvsair" ? mbpVsAirNarration(s) : s.theme === "kaitorishop" ? kaitoriShopNarration(s)
    : s.theme === "rakutenmobile" ? rakutenMobileNarration(s) : isNewVsOld(s) ? (s.theme === "launch" ? launchNarration(s) : s.theme === "mbpnew" ? mbpNewNarration(s) : s.theme === "mbpproled" ? mbpProledNarration(s) : ipadMiniNarration(s))
    : s.theme === "watchgen" || s.theme === "macgen" || s.theme === "ipadgen" || s.theme === "pixelgen" ? deviceGenNarration(s)
    : isStockChange(s) ? stockChangeNarration(s) : isStock(s) ? stockNarration(s) : dropsNarration(s);
}

/**
 * rakutenmobile の既定（広告の回・shorts-ideas.md の案2。口調は つむぎ の「〜よ・〜ね」）: hook 問いかけ（PR は画面の左上の札で出し、声では読まない。楽天アフィの指針は動画内の表示）/
 * ranking 段ごとに1文（「3GBまでなら、月1,078円。」。文頭の段の名前で行を出す・render.ts の rowOf）と「段は使った量で決まる」/
 * reveal 端末の相場と各段の2年の合計・上と下の段の差 / comment ひと言の本文だけ / outro 料金は公式で・相場はプロフィールから・問い。
 * 言わないこと: ポイント・キャンペーン・特典・「最安」「実質0円」「必ず安い」「無料」「お得」・ほかの会社の料金・すぐの解約や乗り換え
 */
function rakutenMobileNarration(s: RakutenMobileScript): Partial<Record<NarrationKey, string>> {
  const rows = s.scenes.tiers.rows;
  const d = s.scenes.device;
  return {
    // PR は画面（左上の札）・タイトル・説明欄で示し、声では読まない（ユーザー 10/26）
    hook: `楽天モバイルと中古の${d.model}、2年でいくらかかる？`,
    ranking: `楽天モバイルの料金は、使った量で${rows.length}段階。${rows.map((r, i) => `${r.label}なら、${i ? "" : "月"}${yen(r.monthly)}。`).join("")}段は先に選ぶんじゃなくて、その月に使った量で決まるよ。`,
    reveal: `中古の${d.model}、相場${yen(d.median)}と合わせると、2年で${rows.map((r) => yen(r.total)).join("、")}。いちばん上と下の段で、2年で${yen(s.scenes.diff)}の差。`,
    comment: commentSentence(s.scenes.comment.lines),
    // 画面の問いは「何GB」。声は「何ギガ」（speakable は数字の付いた GB だけをギガに直す）
    outro: "料金は申し込む日に、公式で確かめてね。中古の相場は、プロフィールのリンクから見られるよ。あなたは、月に何ギガ使う？",
  };
}

/**
 * ios27line の既定: hook 問い / ranking 3位・2位を1文ずつ（「3位は<機種>、<容量>。相場<額>です。」。文頭の「○位は」で行を出す）
 * reveal 1位の相場と、同じ容量の iOS 27 非対応で発売がいちばん新しい機種との差（容量は画面だけ。40秒に収めるため） / comment ひと言の本文だけ / outro サイトへの誘導と問い。声は ずんだもんで、口調は「です・ます」
 */
function ios27Narration(s: Ios27Script): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const l = s.scenes.legacy;
  const legacy = !l ? "" : l.diff > 0 ? `iOS 27非対応の${l.model}との差は、${yen(l.diff)}です。`
    : l.diff < 0 ? `iOS 27非対応の${l.model}より、${yen(-l.diff)}安いです。` : `iOS 27非対応の${l.model}と、同じ値段です。`;
  return {
    hook: "iOS 27に対応する、いちばん安い中古iPhoneは…？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].model}、${items[i].storage}。相場${yen(items[i].median)}です。`).join(""),
    reveal: `1位は${top.model}。相場${yen(top.median)}。${legacy}`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、どの機種にしますか？",
  };
}

/**
 * batteryswap の既定: hook 問い / ranking 3位・2位を1文ずつ（「3位は<古い方>と<1つ上の番号>、<容量>。差は<額>です。」）
 * reveal 1位の「相場＋電池交換」の合計と、1つ上の世代との差 / comment ひと言の本文だけ / outro サイトへの誘導と問い
 */
function batterySwapNarration(s: BatterySwapScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const up = top.newer;
  return {
    hook: "電池交換を足すと、1つ上の世代と同じ値段？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].older}と${shortName(items[i].newer)}、${items[i].storage}。差は${yen(Math.abs(items[i].gap))}です。`).join(""),
    reveal: `1位は${top.older}。電池交換を足すと、${yen(top.total)}。${top.gap >= 0 ? `${up}との差は、${yen(top.gap)}だけです。` : `${up}の方が、${yen(-top.gap)}安いです。`}`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、電池交換？それとも1つ上？",
  };
}

/**
 * kaitoriswap の既定（11/3〜）: hook 問い / ranking 3位・2位を1文ずつ（「3位は<売る機種>から<1つ上の番号>、<容量>。足すのは<額>です。」）
 * reveal 1位（店と売値・1つ上の相場・足す額）/ comment ひと言の本文だけ / outro 買取ページへの誘導と問い
 */
function kaitoriSwapNarration(s: KaitoriSwapScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: "いまのiPhoneを売って、1つ上の世代に買い替えると、いくら足す？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].older}から${shortName(items[i].newer)}、${items[i].storage}。足すのは${yen(items[i].add)}です。`).join(""),
    reveal: `1位は${top.older}。${top.shop}で売ると${yen(top.sell)}。${top.newer}の相場は${yen(top.newerMedian)}なので、足すのは${yen(top.add)}だけです。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "機種ごとの買取価格は、プロフィールのリンクから見られます。あなたなら、売って買い替えますか？",
  };
}

/**
 * overnew の既定: hook 問い / ranking 3位・2位を1文ずつ（「3位は<機種>、<容量>。新品のおよそ<率>%です。」・中古が新品以上なら「新品より<額>高いです。」）
 * reveal 1位（中古が新品以上なら高い額、ほかは率と差）/ comment ひと言の本文だけ / outro サイトへの誘導と問い
 */
function overNewNarration(s: OverNewScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const of = (r: OverNewScript["scenes"]["ranking"]["items"][number]) => (r.diff < 0 ? `新品より${yen(-r.diff)}高いです。` : `新品のおよそ${Math.round(r.ratio)}%です。`);
  return {
    hook: "中古なのに、新品より高い？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].model}、${items[i].storage}。${of(items[i])}`).join(""),
    reveal: top.diff < 0
      ? `1位は${top.model}、${top.storage}。中古の相場が、新品より${yen(-top.diff)}高くなっています。`
      : `1位は${top.model}、${top.storage}。中古の相場は新品のおよそ${Math.round(top.ratio)}%、差は${yen(top.diff)}だけです。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、この差で中古を選びますか？",
  };
}

/**
 * rank の既定: hook 問い / ranking 3位・2位を1文ずつ（「3位は<機種>、<容量>。ランクAより、ランクCが<額>安いです。」。文頭の「○位は」で行を出す）
 * reveal 1位の差（約○.○万円）と率（およそ○%）だけ。容量・ランクごとの額は画面に出す（40秒に収めるため） / comment ひと言の本文だけ / outro サイトへの誘導と問い
 * 声は ずんだもんだが、口調は「です・ます」（「のだ」は使わない）。「ランクAとC」は1字ずつ切れるので「ランクA」「ランクC」と書く（voiceTuning.ts の 6）
 */
function rankNarration(s: RankScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: `状態ランクで、中古${rankDevice(s)}はいくら違う？`,
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].model}、${items[i].storage}。ランクAより、ランクCが${yen(items[i].diff)}安いです。`).join(""),
    reveal: `1位は${top.model}。ランクCにすると、約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%安くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、ランクAとランクC、どちらにしますか？",
  };
}

/**
 * battery の既定: hook 問い / ranking 3位・2位を1文ずつ（「3位は<機種>、<容量>。電池80%台より、<額>高いです。」。文頭の「○位は」で行を出す）
 * reveal 1位の差額と Apple 公式の電池交換の料金。容量・帯ごとの額・率は画面に出す / comment ひと言の本文だけ / outro サイトへの誘導と問い
 */
function batteryNarration(s: BatteryScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  // small（差の小さい順・10/29〜）: 答えから始める。「同じ値段」「○円だけ」を先に言う
  if (s.order === "small") {
    const gap = (r: BatteryScript["scenes"]["ranking"]["items"][number]) => (r.diff === 0 ? "差は0円です。" : `差は${yen(r.diff)}だけです。`);
    return {
      hook: top.diff === 0 ? `電池90%台も80%台も、同じ値段の中古iPhoneがあります。` : `電池90%台でも、${yen(top.diff)}しか変わらない中古iPhoneがあります。`,
      ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].model}、${items[i].storage}。${gap(items[i])}`).join(""),
      reveal: `1位は${top.model}。${top.diff === 0 ? `電池90%台も80%台も、同じ${yen(top.hiMedian)}です。` : `電池90%台にしても、${yen(top.diff)}しか変わりません。`}${top.repair ? `Appleの電池交換は、${yen(top.repair)}です。` : ""}`,
      comment: commentSentence(s.scenes.comment.lines),
      outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、同じ値段で、電池90%台を選びますか？",
    };
  }
  return {
    hook: "電池が90%台だと、中古iPhoneはいくら高い？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].model}、${items[i].storage}。電池80%台より、${yen(items[i].diff)}高いです。`).join(""),
    // 差は1万円未満なので「約○.○万円」でなく額のまま読む。公式の電池交換の料金があれば並べる（画面にも出す）
    reveal: `1位は${top.model}。電池90%台にすると、${yen(top.diff)}高くなります。${top.repair ? `Appleの電池交換は、${yen(top.repair)}です。` : ""}`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、電池90%台と80%台、どちらにしますか？",
  };
}

/**
 * gen の既定: hook 問い / ranking 3位・2位を1文ずつ（「3位は<新>から<旧の番号>、<容量>。差は<額>です。」。文頭の「○位は」で行を出す）
 * reveal 1位の差（約○.○万円）と率（およそ○%）だけ / comment ひと言の本文だけ / outro サイトへの誘導と問い。声は ずんだもんで、口調は「です・ます」
 */
function genNarration(s: GenScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: "iPhone、1世代前にすると、いくら安い？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].newer}から${shortName(items[i].older)}、${items[i].storage}。差は${yen(items[i].diff)}です。`).join(""),
    reveal: `1位は${top.newer}から${shortName(top.older)}。1世代前にすると、約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%安くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたは、最新派？1世代前派？",
  };
}

/**
 * storage の既定: hook 問い / ranking 3位・2位を1文ずつ（「3位は<機種>。<from>から<to>で、<額>高くなります。」）
 * reveal 1位の差額（額のまま）と容量 / comment ひと言の本文だけ / outro サイトへの誘導と問い
 */
function storageNarration(s: StorageScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: "容量を1つ上げると、中古iPhoneはいくら高い？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].model}。${items[i].from}から${items[i].to}で、${yen(items[i].diff)}高くなります。`).join(""),
    reveal: `1位は${top.model}。${top.from}から${top.to}にしても、${yen(top.diff)}しか変わりません。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたは、何ギガ派ですか？",
  };
}

/** watchgen・macgen の組の読み（"Ultra 3からUltra 2"・"13インチのM4からM3"）。Apple Watch・MacBook Air は見出しと問いで言うので行では読まない */
const MAC_CHIP = /\b(M\d)\b/;
const ipadSeries = (model: string) => model.replace(/\s*\(.*\)$/, "").replace(/^iPad\s+/, "") || "iPad";
const ipadGen = (model: string) => model.match(/\(([^)]+)\)$/)?.[1] ?? ipadSeries(model);
const devicePair = (s: DeviceGenScript, newer: string, older: string) => {
  if (s.theme === "watchgen") return `${newer.replace(/^Apple Watch\s+/, "")}から${older.replace(/^Apple Watch\s+/, "")}`;
  // ipadgen（10/27）: 「無印iPadのA16から第10世代」「Pro 11インチのM5からM4」「Pro 13インチのM4から12.9インチの第6世代」
  if (s.theme === "ipadgen") {
    const [a, b] = [ipadSeries(newer), ipadSeries(older)];
    const head = a === "iPad" ? "無印iPad" : a;
    return `${head}の${ipadGen(newer)}から${a === b ? ipadGen(older) : `${b.replace(/^(Pro|Air)\s+/, "")}の${ipadGen(older)}`}`;
  }
  // pixelgen（10/27）: 「Pixel 10から9」「9 Pro XLから8 Pro」（Pixel は2つ目で言わない）
  if (s.theme === "pixelgen") return `${newer}から${older.replace(/^Pixel\s+/, "")}`;
  const inch = newer.match(/(\d+)インチ/)?.[1] ?? "13";
  return `${inch}インチの${newer.match(MAC_CHIP)?.[1] ?? newer}から${older.match(MAC_CHIP)?.[1] ?? older}`;
};

/**
 * watchgen・macgen の既定（gen と同じ形）: hook 問い / ranking 3位・2位を1文ずつ（「3位はSeries 11からSeries 10。差は<額>です。」。文頭の「○位は」で行を出す）
 * macgen は容量（「256GB」）も読む。watchgen はケースの大きさを読まない（世代で違うことがあり、画面と注記に出す）
 * reveal 1位の差（約○.○万円）と率（およそ○%）だけ / comment ひと言の本文だけ / outro サイトへの誘導と問い。口調は「です・ます」
 */
function deviceGenNarration(s: DeviceGenScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const watch = s.theme === "watchgen";
  const lead = watch ? "Apple Watch" : s.theme === "macgen" ? "MacBook Air" : s.theme === "ipadgen" ? "iPad" : "Google Pixel";
  return {
    hook: `${lead}、1世代前にすると、いくら安い？`,
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${devicePair(s, items[i].newer, items[i].older)}${watch ? "" : `、${items[i].storage}`}。差は${yen(items[i].diff)}です。`).join(""),
    reveal: `1位は${devicePair(s, top.newer, top.older)}。1世代前にすると、約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%安くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたは、最新派？1世代前派？",
  };
}

/**
 * stock・stockandroid の既定（10/27〜）: hook 問い / ranking 3位・2位を1文ずつ（「3位はiPhone 15、在庫1,234件。相場は62,800円です。」。文頭の「○位は」で行を出す。容量は画面だけ）
 * reveal 1位の件数・全体の割合（およそ○%）・相場と容量 / comment ひと言の本文だけ / outro サイトへの誘導と問い。口調は「です・ます」（ずんだもん でも「のだ」は使わない）
 */
function stockNarration(s: StockScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const scope = s.theme === "stock" ? "iPhone" : s.theme === "stockmac" ? "MacBook" : s.theme === "stockipad" ? "iPad" : s.theme === "stockwatch" ? "Apple Watch" : s.theme === "stockpixel" ? "Google Pixel" : s.theme === "stockpro" ? "iPhone Pro" : s.theme === "stockgalaxy" ? "Galaxy" : s.theme === "stockmini" ? "iPad mini" : s.theme === "stockxperia" ? "Xperia" : s.theme === "stockaquos" ? "AQUOS" : s.theme === "stockipadpro" ? "iPad Pro" : s.theme === "stockipadair" ? "iPad Air" : s.theme === "stockfold" ? "折りたたみスマホ" : s.theme === "stockmacdesk" ? "デスクトップMac" : "Androidスマホ";
  // stockipad・stockwatch（11/2〜）: iPad の「(M4)」は読点に（spokenModel）。Watch は問いで「Apple Watch」と言うので行では「Series 9」だけ読む
  const say = (model: string) => (s.theme === "stockwatch" ? model.replace(/^Apple Watch\s+/, "") : s.theme === "stockipad" ? spokenModel(model) : model);
  return {
    hook: `中古でいちばん出回っている${scope}は…？`,
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${say(items[i].model)}、在庫${items[i].count.toLocaleString()}件。相場は${yen(items[i].median)}です。`).join(""),
    reveal: `1位は${say(top.model)}。在庫は${top.count.toLocaleString()}件で、${scope === "Androidスマホ" ? "Android" : scope}全体の、およそ${Math.round(top.share)}%です。相場は${s.theme === "stockwatch" ? "ケース" : ""}${top.storage}で、${yen(top.median)}です。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、どの機種にしますか？",
  };
}

/**
 * stockup・stockdown の既定（11/16〜）: hook 問い / ranking 3位・2位を1文ずつ（「3位はiPhone 15、先週から120件増えて、456件です。」）
 * reveal 1位の先週→今週の件数・増減・相場（率は画面だけ。声が14秒になったので 11/16 に外した） / comment ひと言の本文だけ / outro は stock と同じ
 */
function stockChangeNarration(s: StockScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const down = s.theme === "stockdown";
  const verb = down ? "減って" : "増えて";
  const abs = (v?: number) => Math.abs(v ?? 0).toLocaleString();
  return {
    hook: `先週から在庫がいちばん${down ? "減った" : "増えた"}中古iPhoneは…？`,
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].model}、先週から${abs(items[i].diff)}件${verb}、${items[i].count.toLocaleString()}件です。`).join(""),
    reveal: `1位は${top.model}。在庫は先週の${(top.prev ?? 0).toLocaleString()}件から${top.count.toLocaleString()}件に、${abs(top.diff)}件${down ? "減りました" : "増えました"}。相場は${top.storage}で、${yen(top.median)}です。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、どの機種にしますか？",
  };
}

/** "iPhone 16 Pro" → "16 Pro"（組の2つ目は世代の番号から読む） */
const shortName = (model: string) => model.replace(/^iPhone\s+/, "");

/** "Galaxy Z Fold7" → "Fold7"、"Pixel 10 Pro Fold" → "10 Pro Fold"（fold の組の2つ目） */
const foldShort = (model: string) => model.replace(/^Galaxy Z\s+|^Pixel\s+/, "");

/**
 * fold の既定: hook 問い / ranking 3位・2位を1文ずつ（「3位は<新>から<旧>、<容量>。差は<額>です。」。文頭の「○位は」で行を出す）
 * reveal 1位の差（約○.○万円）と率（およそ○%）だけ。細かい額は画面に出す / comment ひと言の本文だけ / outro サイトへの誘導と問い
 */
function foldNarration(s: FoldScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: "折りたたみスマホ、1世代前にすると、いくら安い？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].newer}から${foldShort(items[i].older)}、${items[i].storage}。差は${yen(items[i].diff)}です。`).join(""),
    reveal: `1位は${top.newer}から${foldShort(top.older)}。1世代前にすると、約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%安くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、最新と1世代前、どっちにしますか？",
  };
}

/**
 * provs の既定: hook 問い / ranking 3位・2位を1文ずつ（「3位は<無印>と<Pro>、<容量>。差は<額>です。」。文頭の「○位は」で行を出す）
 * reveal 1位の差（約○.○万円）と率（およそ○%）だけ。細かい額は画面に出す / comment ひと言の本文だけ / outro サイトへの誘導と問い
 */
function proVsNarration(s: ProVsScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: "Proと無印、同じ容量だと、いくら違う？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].base}と${shortName(items[i].pro)}、${items[i].storage}。差は${yen(items[i].diff)}です。`).join(""),
    reveal: `1位は${top.base}と${shortName(top.pro)}。Proにすると、約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%高くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたは、Pro派？無印派？",
  };
}

/**
 * promax の既定（provs と同じ形。base＝Pro・pro＝Pro Max）: ranking「3位は<Pro>と<番号 Pro Max>、<容量>。差は<額>です。」/ reveal「Pro Maxにすると、約○.○万円、およそ○%高くなります。」
 */
function proMaxNarration(s: ProVsScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: "Pro MaxとPro、同じ容量だと、いくら違う？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].base}と${shortName(items[i].pro)}、${items[i].storage}。差は${yen(items[i].diff)}です。`).join(""),
    reveal: `1位は${top.base}と${shortName(top.pro)}。Pro Maxにすると、約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%高くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたは、Pro Max派？Pro派？",
  };
}

/**
 * plusvs の既定（provs と同じ形。base＝無印・pro＝Plus）: ranking「3位は<無印>と<番号 Plus>、<容量>。差は<額>です。」/ reveal「Plusにすると、約○.○万円、およそ○%高くなります。」
 */
function plusVsNarration(s: ProVsScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: "Plusと無印、同じ容量だと、いくら違う？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].base}と${shortName(items[i].pro)}、${items[i].storage}。差は${yen(items[i].diff)}です。`).join(""),
    reveal: `1位は${top.base}と${shortName(top.pro)}。Plusにすると、約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%高くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたは、大きい画面のPlus派？無印派？",
  };
}

/**
 * ultravs の既定（11/2〜。base＝Series・pro＝Ultra。同じ年に出た組）: ranking「3位はUltra 3とSeries 11。差は<額>です。」（ケースのサイズは読まない。watchgen と同じ）/
 * reveal「Ultraにすると、約○.○万円、およそ○%高くなります。」
 */
const watchName = (model: string) => model.replace(/^Apple Watch\s+/, "");
function ultraVsNarration(s: ProVsScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: "Apple Watch、UltraとSeries、中古ならいくら違う？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${watchName(items[i].pro)}と${watchName(items[i].base)}。差は${yen(items[i].diff)}です。`).join(""),
    reveal: `1位は${watchName(top.pro)}と${watchName(top.base)}。Ultraにすると、約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%高くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたは、Ultra派？Series派？",
  };
}

/**
 * plusmax の既定（plusvs と同じ形。base＝Plus・pro＝Pro Max）: ranking「3位は<Plus>と<番号 Pro Max>、<容量>。差は<額>です。」/ reveal「Pro Maxにすると、約○.○万円、およそ○%高くなります。」
 */
function plusMaxNarration(s: ProVsScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: "PlusとPro Max、同じ容量だと、いくら違う？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].base}と${shortName(items[i].pro)}、${items[i].storage}。差は${yen(items[i].diff)}です。`).join(""),
    reveal: `1位は${top.base}と${shortName(top.pro)}。Pro Maxにすると、約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%高くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたは、Plus派？Pro Max派？",
  };
}

/** oldpro の安い方（diff ＝ 無印 − Pro が正なら Pro が安い） */
const oldProCheaper = (r: OldProRow) => (r.diff > 0 ? r.older : r.newer);

/**
 * oldpro の既定（ずんだもん・口調は「です・ます」）: ranking「3位は<Pro>と<番号 無印>、<容量>。<安い方>が<額>安いです。」/ reveal「<安い方>が、約○.○万円、およそ○%安くなります。」
 */
function oldProNarration(s: OldProScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: "1世代前のProと、最新の無印、どっちが安い？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].older}と${shortName(items[i].newer)}、${items[i].storage}。${shortName(oldProCheaper(items[i]))}が${yen(Math.abs(items[i].diff))}安いです。`).join(""),
    reveal: `1位は${top.older}と${shortName(top.newer)}。${shortName(oldProCheaper(top))}が、約${(Math.round(Math.abs(top.diff) / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%安くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、1世代前のPro？最新の無印？",
  };
}

/**
 * mbpvsair の既定（10/29〜・longform/2026-11-01-mbp-vs-mba/short-plan.md。声は 青山龍星）: hook 新品どうしの差と問い /
 * ranking 3位・2位を1文ずつ（「3位は新品のAir M5とPro M6、16GBと1TB。Airが97,000円安いです。」）/ reveal 1位の Air と Pro の相場と、安い方・差。
 * 安い方は毎回の数字から（逆転していたら「Proが安い」と言わない）
 */
function mbpVsAirNarration(s: OldProScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const newRow = items.find((r) => r.isNew);
  // 「中古のAir M2とPro M1 Pro」だと「エアアエムツウト」と1つの句になるので、チップを先に「中古、M2のAirとM1 Pro」（M6 は「M6のPro」）
  const pair = (r: OldProRow) => {
    const m = (r.label ?? "").match(/^(新品|中古) Air (\S+)／Pro (.+)$/);
    return m ? `${m[1]}、${m[2]}のAirと${/Pro$/.test(m[3]) ? m[3] : `${m[3]}のPro`}` : `${r.newer}と${r.older}`;
  };
  const mem = (r: OldProRow) => r.storage.replace("・", "と");
  const cheaper = (r: OldProRow) => (r.diff > 0 ? r.olderShort ?? r.older : r.newerShort ?? r.newer);
  return {
    hook: newRow ? `MacBook ProとAir、新品だと${yen(Math.abs(newRow.diff))}違います。中古なら、どっちが安い？` : "MacBook ProとAir、中古なら、どっちが安い？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${pair(items[i])}、${mem(items[i])}。${cheaper(items[i])}が${yen(Math.abs(items[i].diff))}安いです。`).join(""),
    reveal: `1位は${pair(top)}、${mem(top)}。Airが${yen(top.newerMedian)}、Proが${yen(top.olderMedian)}。${cheaper(top)}の方が、${yen(Math.abs(top.diff))}安いです。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたは、Pro派？Air派？",
  };
}

/**
 * minie の既定（plusvs と同じ形。行は FoldRow で newer＝無印・older＝弟分）: ranking「3位は<弟分>と<番号 無印>、<容量>。差は<額>です。」/ reveal「弟分にすると、約○.○万円、およそ○%安くなります。」
 * 締めの「小さい・安い」は、出す3組がどれも mini のときだけ（16e・17e は無印と同じ 6.1 インチ。lib/iphoneSpecs.ts）
 */
function minieNarration(s: MinieScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const allMini = items.every((r) => /\bmini\b/.test(r.older));
  return {
    hook: "miniとe、無印より、いくら安い？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].older}と${shortName(items[i].newer)}、${items[i].storage}。差は${yen(items[i].diff)}です。`).join(""),
    reveal: `1位は${top.older}と${shortName(top.newer)}。弟分にすると、約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%安くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: `全機種の相場は、プロフィールのリンクから見られます。あなたは、${allMini ? "小さい・安い" : "安い"}弟分派？無印派？`,
  };
}

/**
 * kaitorishop の既定（10/29〜）: hook は答えから（「同じ<機種>、<容量>でも、売る店で、買取価格が<差>違います。」。意外な数字を1秒目に・battery small と同じ考え）/
 * ranking 3位・2位を1文ずつ（「3位は<機種>、<容量>。店の差は<額>です。」。文頭の「○位は」で行を出す）/ reveal 1位の高い店と安い店の額と差 /
 * comment ひと言の本文だけ / outro サイトへの誘導と問い
 */
function kaitoriShopNarration(s: KaitoriShopScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const hi = top.quotes[0];
  const lo = top.quotes[top.quotes.length - 1];
  return {
    hook: `同じ${top.model}、${top.storage}でも、売る店で、買取価格が${yen(top.diff)}違います。`,
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].model}、${items[i].storage}。店の差は${yen(items[i].diff)}です。`).join(""),
    reveal: `1位は${top.model}。${hi.shop}は${yen(hi.price)}、${lo.shop}は${yen(lo.price)}。売る店で、${yen(top.diff)}違います。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "中古の相場と買取価格は、プロフィールのリンクから見られます。あなたは、どこで売りますか？",
  };
}

/**
 * unused の既定（rank と同じ形）: ranking「3位は<機種>、<容量>。ランクAより、未使用品が<額>高いです。」/ reveal「未使用品にすると、約○.○万円、およそ○%高くなります。」
 */
function unusedNarration(s: UnusedScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: "未使用品、中古より、いくら高い？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].model}、${items[i].storage}。ランクAより、未使用品が${yen(items[i].diff)}高いです。`).join(""),
    reveal: `1位は${top.model}。未使用品にすると、約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%高くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたは、未使用品派？中古のランクA派？",
  };
}

/**
 * newused の既定: hook 問い / ranking 3位・2位を1文ずつ（「3位は<機種>、<容量>。新品より<額>安いです。」。文頭の「○位は」で行を出す）
 * reveal 1位の差額（約○.○万円）と率（およそ○%）だけ。細かい額は画面に出す（4つの額を読むと13秒かかった・10/21）/ comment ひと言の本文だけ / outro サイトへの誘導と問い
 */
function newUsedNarration(s: NewUsedScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  return {
    hook: "新品より、中古でいくら安くなる？",
    ranking: [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].model}、${items[i].storage}。新品より${yen(items[i].diff)}安いです。`).join(""),
    reveal: `1位は${top.model}、${top.storage}。中古の相場は、新品より約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%安くなります。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、新品と中古、どちらにしますか？",
  };
}

/**
 * ipadmini の既定（10/27・新型 iPad mini の発表の回）: hook 問い / ranking 旧型の2機種を古い順に1文ずつ（文頭の「第5世代は」で行を出す・render.ts の rowOf）。
 * 新型に同じ容量がなければ「新型の128GBより」と比べた容量を言う / reveal 伏せた A17 Pro の相場と新型との差（約○.○万円・およそ○%）と、公式の仕様の違い3つ /
 * comment ひと言の本文だけ / outro サイトへの誘導と問い（iPad の横動画はまだ関連動画にしない）
 */
function ipadMiniNarration(s: IpadMiniScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const vs = (r: (typeof items)[number]) => (r.newStorageGb === r.storageGb ? "新型より" : `新型の${r.newStorageGb}GBより`);
  const c = (label: string) => s.scenes.compare.find((x) => x.label === label);
  const screen = c("画面")?.a20.replace(/\s+/g, "の");
  const water = c("防水・防塵")?.a20;
  const g20 = Number(c("重さ（Wi-Fi）")?.a20.replace(/g$/, ""));
  const g17 = Number(c("重さ（Wi-Fi）")?.a17.replace(/g$/, ""));
  const lighter = g17 > g20 ? `${g17 - g20}グラム軽く、` : "";
  return {
    hook: "新型iPad mini、中古の旧型なら、いくら安い？",
    ranking: [...items.keys()].slice(1).reverse()
      .map((i) => `${items[i].short}は、${items[i].storage}で相場${yen(items[i].median)}。${vs(items[i])}${yen(items[i].diff)}安いです。`).join(""),
    reveal: `いちばん新しい旧型、${top.short}は、相場${yen(top.median)}。${vs(top)}約${(Math.round(top.diff / 1000) / 10).toFixed(1)}万円、およそ${Math.round(top.pct)}%安くなります。新型は${screen}で、${lighter}${water}の防水防塵です。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、新型と中古の旧型、どちらにしますか？",
  };
}

/**
 * mbpnew の既定（10/28・新型 MacBook Pro M6 の回）: hook 問い / ranking 旧型の2行を差の小さい順に1文ずつ（文頭の short「M5の24GBは」で行を出す・render.ts の rowOf）/
 * reveal 伏せた行（差がいちばん大きい中古）の相場と新型との差、公式の仕様の違い（CPU・Wi-Fi）と同じところ（電池）/ comment ひと言の本文だけ / outro サイトへの誘導と問い
 */
function mbpNewNarration(s: IpadMiniScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const c = (label: string) => s.scenes.compare.find((x) => x.label === label);
  const cpu = c("CPU");
  const wifi = c("Wi-Fi");
  return {
    hook: "新型MacBook Pro、中古のM5やM4なら、いくら安い？",
    ranking: [...items.keys()].slice(1).reverse()
      .map((i) => `${items[i].short}は、相場${yen(items[i].median)}。新型より${yen(items[i].diff)}安いです。`).join(""),
    // 「約8.0万円」は「ハッテン/ゼロ/マンエン」と読まれるので、小数が 0 なら外す（10/28）
    reveal: `${top.short}は、相場${yen(top.median)}。新型より約${(Math.round(top.diff / 1000) / 10).toFixed(1).replace(/\.0$/, "")}万円、およそ${Math.round(top.pct)}%安くなります。新型はCPUが${cpu?.a20}、${wifi?.a20.replace(/^Wi-Fi\s*(\d+)/, (_m, d: string) => `ワイファイ${EN_NUM[d] ?? d}`)}。電池の時間は同じです。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、新型と中古、どちらにしますか？",
  };
}

/**
 * launch の既定（11/5〜・11/6 発売の朝の回）: hook 答えから（H2）/ ranking 旧型の2行を差の小さい順に / reveal 伏せた行の相場と差、公式の仕様の違い / comment / outro。
 * 行によって比べる新型が違う（iPad mini は新型の iPad mini と）ので、声で言い分ける
 */
function launchNarration(s: IpadMiniScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const c = (label: string) => s.scenes.compare.find((x) => x.label === label);
  const topMan = (Math.round(top.diff / 1000) / 10).toFixed(1).replace(/\.0$/, "");
  return {
    hook: `今日発売の新型MacBook Pro、中古の${top.short}なら、約${topMan}万円安いです。`,
    ranking: [...items.keys()].slice(1).reverse()
      .map((i) => `${items[i].short}は、相場${yen(items[i].median)}。${items[i].model.startsWith("iPad mini") ? "新型のiPad miniより" : "新型より"}${yen(items[i].diff)}安いです。`).join(""),
    reveal: `${top.short}は、相場${yen(top.median)}。新型より、およそ${Math.round(top.pct)}%安くなります。新型はCPUが${c("CPU")?.a20}、${c("Wi-Fi")?.a20.replace(/^Wi-Fi\s*(\d+)/, (_m, d: string) => `ワイファイ${EN_NUM[d] ?? d}`)}。電池の時間は同じです。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、新型と中古、どちらにしますか？",
  };
}

/**
 * mbpproled の既定（10/29・PROLED MacBook Pro の4択。longform/2026-10-31-mbp-proled/short-plan.md）: hook 問い / ranking 3位・2位を1文ずつ（文頭の「3位は」で行を出す・render.ts の rowOf）/
 * reveal 伏せた1位（PROLED との差がいちばん大きい行）の値段と差、M6 ならチップ・画面・重さの違い / comment ひと言の本文だけ / outro サイトへの誘導と問い
 */
function mbpProledNarration(s: IpadMiniScript): Partial<Record<NarrationKey, string>> {
  const items = s.scenes.ranking.items;
  const top = items[0];
  const rowLine = (r: (typeof items)[number], rank: number) =>
    r.short === "今の14インチ" ? `${rank}位は、今の14インチ。チップは同じM5 Proで、新品で${yen(r.diff)}安いです。`
      : r.short === "M6" ? `${rank}位は、新型のM6。${yen(r.median)}で、${yen(r.diff)}安いです。`
      : `${rank}位は、中古の14インチ、M5 Pro。相場${yen(r.median)}で、${yen(r.diff)}安いです。`;
  const c = (label: string) => s.scenes.compare.find((x) => x.label === label);
  const weight = c("重さ")?.a17.replace(/kg$/, "キロ");
  return {
    hook: "MacBook Pro、今選べるのは4つ。いちばん高いのは、タッチ対応の新型。ほかの3つは、いくら安い？",
    ranking: [...items.keys()].slice(1).reverse().map((i) => rowLine(items[i], i + 1)).join(""),
    reveal: top.short === "M6"
      ? `1位は、新型のM6。${yen(top.median)}で、${yen(top.diff)}、およそ${Math.round(top.pct)}%安くなります。ただしチップはProではなくM6。画面にタッチはなく、重さは${weight}です。`
      : rowLine(top, 1).replace(/です。$/, `、およそ${Math.round(top.pct)}%安くなります。`),
    comment: commentSentence(s.scenes.comment.lines),
    outro: "全機種の相場は、プロフィールのリンクから見られます。あなたなら、4つのうちどれにしますか？",
  };
}

/**
 * 機種名の読み上げ用（画面の文字は変えない）。iPad の「(M2)」「(A16)」のような括弧のチップ名は括弧で間が空くので読点に（「iPad Air 11インチ、M2」）。
 * 「(第9世代)」は speakable が括弧を外す
 */
const spokenModel = (model: string) => model.replace(/\s*\(((?:M|A)\d+(?: Pro)?)\)/, "、$1");

/**
 * budget の既定: hook 問い / ranking 予算ごとに1文（「3万円なら、<機種>、相場<額>です。」。文ごとに合成して行を声に合わせて出す）
 * reveal 注目の機種の相場と在庫数（最安は読まない） / comment ひと言の本文だけ / outro サイトへの誘導と問い
 */
function budgetNarration(s: BudgetScript): Partial<Record<NarrationKey, string>> {
  const p = s.scenes.pick;
  // pixelbudget: 問いと締めは「Pixel」、注目は在庫数の代わりにアップデート保証の終わり（「2031年5月まで」）を読む
  const pixel = s.theme === "pixelbudget";
  const ipad = s.theme === "ipadbudget";
  const mac = s.theme === "macbudget";
  const pro = s.theme === "probudget";
  const fold = s.theme === "foldbudget";
  const galaxy = s.theme === "galaxybudget";
  const big = s.theme === "bigbudget";
  const watch = s.theme === "watchbudget";
  const until = p.updateUntil ? `${Number(p.updateUntil.slice(0, 4))}年${Number(p.updateUntil.slice(5, 7))}月` : "";
  return {
    hook: pixel ? "予算ぴったりで買える中古Pixelは…？" : ipad ? "予算ぴったりで買える中古iPadは…？" : mac ? "予算ぴったりで買える中古MacBookは…？" : pro ? "予算ぴったりで買える中古iPhone Proは…？" : fold ? "予算ぴったりで買える中古折りたたみスマホは…？" : galaxy ? "予算ぴったりで買える中古Galaxyは…？" : big ? "予算ぴったりで買える、大きい画面の中古iPhoneは…？" : watch ? "予算ぴったりで買える中古Apple Watchは…？" : "予算ぴったりで買える中古iPhoneは…？",
    // watchbudget: 「Apple Watch」は問いで言うので、行は「Series 7」から（「アップルウォッチシリイズナナ」と1つの句になる）
    ranking: s.scenes.budgets.rows.map((r) => `${r.label}なら、${watch ? r.model.replace(/^Apple Watch /, "") : spokenModel(r.model)}、相場${yen(r.median)}です。`).join(""),
    reveal: pixel && until
      ? `注目は${p.label}の${p.model}。相場${yen(p.median)}、アップデートは${until}までです。`
      : `注目は${p.label}の${spokenModel(p.model)}。相場${yen(p.median)}、在庫は${p.count.toLocaleString()}台です。`,
    comment: commentSentence(s.scenes.comment.lines),
    outro: pixel ? "全機種の相場は、プロフィールのリンクから見られます。あなたの予算なら、どのPixelにしますか？"
      : ipad ? "全機種の相場は、プロフィールのリンクから見られます。あなたの予算なら、どのiPadにしますか？"
      : mac ? "全機種の相場は、プロフィールのリンクから見られます。あなたの予算なら、どのMacBookにしますか？"
      : pro ? "全機種の相場は、プロフィールのリンクから見られます。あなたの予算なら、どのProにしますか？"
      : fold ? "全機種の相場は、プロフィールのリンクから見られます。あなたの予算なら、どの折りたたみにしますか？"
      : galaxy ? "全機種の相場は、プロフィールのリンクから見られます。あなたの予算なら、どのGalaxyにしますか？"
      : big ? "全機種の相場は、プロフィールのリンクから見られます。あなたの予算なら、どの大画面iPhoneにしますか？"
      : watch ? "全機種の相場は、プロフィールのリンクから見られます。あなたの予算なら、どのApple Watchにしますか？"
      : "全機種の相場は、プロフィールのリンクから見られます。あなたの予算なら、どの機種にしますか？",
  };
}

function dropsNarration(s: DropsScript): Partial<Record<NarrationKey, string>> {
  const h = s.scenes.hook;
  const items = s.scenes.ranking.items;
  const top = items[0];
  const per = periodOf(s);
  const ranking = [2, 1].filter((i) => items[i]).map((i) => `${i + 1}位は${items[i].model}、マイナス${yen(items[i].drop)}。`).join("");
  const pts = s.scenes.trend.points;
  let trend = "";
  if (pts.length >= 2) {
    const first = pts[0];
    // 前の日からいちばん下がった日（同じ額なら早い日）
    let big = { i: 0, d: 0 };
    for (let i = 1; i < pts.length; i++) if (pts[i - 1].median - pts[i].median > big.d) big = { i, d: pts[i - 1].median - pts[i].median };
    // 1文だけ。いちばん下がった日（なければ推移の最初の日）
    trend = big.d > 0 ? `${jpDate(pts[big.i].date)}に大きく下がりました。` : `${jpDate(first.date)}からの推移です。`;
  }
  return {
    hook: `${per.lead}いちばん値下がりした中古iPhoneは…？`,
    ranking,
    reveal: `1位は${h.model}、${h.storage}。${per.span}${yen(h.drop)}、${top.rate.toFixed(1)}%の値下がりです。`,
    trend,
    // 「検品担当のひと言」は画面の札に出ているので読まない
    comment: commentSentence(s.scenes.comment.lines),
    outro: `全機種の相場は、プロフィールのリンクから見られます。${per.next}の1位は、どの機種でしょう？`,
  };
}

export function narrationOf(s: Script): Partial<Record<NarrationKey, string>> {
  return { ...defaultNarration(s), ...(s.narration ?? {}) };
}

/**
 * エンジンが読み違える語（かなに開いて読ませる）。ショートと横動画（longform/script.ts の forVoice の後）で共有。10/22 に春日部つむぎ（ID 8）で確認:
 * 高すぎ→コオスギ・新すぎ→シンスギ・古すぎ→イニシエスギ・古め→イニシエメ・大きすぎ→タイキスギ・新しめ→シンシメ・7万件→ナナマンゲン・1つ上→ヒトツジョウ（10/25 ずんだもん）。
 * 怖すぎ・安すぎ・重すぎ・多すぎ・高め・安めは正しく読むので入れない
 */
export const READING_FIXES: [RegExp, string][] = [
  // 12/29 SE2 の回（ユーザー）: 「高級品」をコオキュウシナと読んだ
  [/高級品/g, "こうきゅうひん"],
  // 12/29 初売りの回: 「お腹の中」をオハラノウチと読んだ
  [/お腹/g, "おなか"],
  // 12/13 年末回「6〜7%」を「ろくからななパーセント」と読む（数字〜数字%）
  [/6[〜～~ー-]7%/g, "ろくからななパーセント"],
  [/高すぎ/g, "たかすぎ"], [/新すぎ/g, "あたらしすぎ"], [/古すぎ/g, "ふるすぎ"], [/古め/g, "ふるめ"], [/大きすぎ/g, "おおきすぎ"],
  [/新しめ/g, "あたらしめ"], [/万件/g, "万けん"],
  // 12/1 月1（ユーザー）: 「何でも」をナニデモ・「上がってる」をウエ…と読む
  [/何でも/g, "なんでも"], [/上がっ/g, "あがっ"],
  // 12/11 年末回: 「この先どう」をコノセンドウと読む
  [/この先/g, "このさき"],
  // 12/1 文字起こしの確認で: 「いちばん上の」をイチバンジョオ・「7時間」をシチジカン
  [/いちばん上/g, "いちばんうえ"], [/(^|[^0-9,])7時間/g, "$1なな時間"],
  // 12/2 SE2 の文字起こしで: 「映画」をエエガオ（笑顔）と読んだ
  [/映画/g, "えいが"],
  // stockup（11/16・つむぎ）: 「1,753件」の「3件」を「サンゲン」と読む
  [/3件/g, "3ケン"],
  // batteryswap（10/25・ずんだもん）: 「1つ上」を「ヒトツジョウ」と読む
  [/1つ上/g, "ひとつうえ"],
  // Apple Watch 横動画（11/11 ユーザー）: 「血中酸素」を読み違える
  [/血中酸素/g, "けっちゅうさんそ"],
  // SE 3 横動画（11/23 ユーザー）: 「6s」は「ロクエス」（「ロクセカンド」と読んだ）
  [/(?<![0-9A-Za-z])6s(?![A-Za-z])/g, "ロクエス"],
  // 11/23 ユーザー: 「電池の値」は「あたい」（「ね」と読んだ）
  [/電池の値/g, "電池のあたい"],
  // 11/23 ユーザー: 「48MP」は「メガピクセル」
  [/(\d+)\s?MP(?![A-Za-z])/g, "$1メガピクセル"],
  // 17e 横動画（11/23 ユーザー）: 「山や海」（サンヤ…と読まない）・「少し上」（ショウシジョウ…）・「〜に入れる」は加入の「はいれる」
  [/山や海/g, "やまやうみ"], [/間もない/g, "まもない"], [/少し上/g, "すこしうえ"], [/(保険|AppleCare|アップルケア)(に|にも)入れる/g, "$1$2ハイレル"],
  // BF 横動画（11/26 ユーザー）: 「どんな人に」を「ドンナニン」と読まない
  [/どんな人/g, "どんなひと"],
  // 同（11/26 ユーザー）: 「向いてる」を「ムカイテル」と読まない
  [/向いて/g, "むいて"], [/並べて/g, "ならべて"],
  // SE2 横動画（11/29）: 「LTE」を「エルティイイイ」と読んだ
  [/\bLTE\b/g, "エルティーイー"],
  // 同（11/30 ユーザー）: 「分かれ目」は「わかれめ」・「ない分」は「ないぶん」
  [/分かれ目/g, "わかれめ"], [/ない分/g, "ないぶん"],
  // 12/4 ユーザー: 「一度手に」を「いちどてに」・「いい人」を「いいひと」・BF回「指かけ」を「ゆびかけ」
  [/一度手に/g, "いちどてに"], [/いい人/g, "いいひと"], [/指かけ/g, "ゆびかけ"],
  // 12/6 まとめ回（12/5 ユーザー）: 「断って」を「ことわって」・「今お店」を「いまおみせ」
  [/断って/g, "ことわって"], [/今お店/g, "いまおみせ"],
];

/** Xperia の番号・世代（ローマ数字）と AQUOS の番号の読み（英語の数。Sony・シャープの読み） */
const XPERIA_NO: Record<string, string> = { "1": "ワン", "5": "ファイブ", "10": "テン", Ace: "エース" };
const ROMAN: Record<string, string> = { II: "ツー", III: "スリー", IV: "フォー", V: "ファイブ", VI: "シックス", VII: "セブン", VIII: "エイト" };
const EN_NUM: Record<string, string> = { "2": "ツー", "3": "スリー", "4": "フォー", "5": "ファイブ", "6": "シックス", "7": "セブン", "8": "エイト", "9": "ナイン", "10": "テン", "11": "イレブン" };

/** 読み上げ用に直す（画面の文字は変えない）。読み違える語（READING_FIXES）・英字の機種名・容量・記号をカナに */
export function speakable(text: string): string {
  const words: [RegExp, string | ((...a: string[]) => string)][] = [
    ...READING_FIXES,
    // TikTok の締め（forTikTok）: 区切りの「・」で短い間を入れる。ガデログのアクセントは voice-dict.json（ガ'デログ）
    [/used\.gadelog\.com/g, "ユーズド・ガデログ・ドットコム"],
    // ios27line（10/25）: 「iOS」を1字ずつ読まない・iPhone X／XS／XR は Apple の読み（テン）。longform/script.ts の forVoice と同じ
    [/iOS/g, "アイオーエス"], [/\bXS\b/g, "テンエス"], [/\bXR\b/g, "テンアール"], [/\bX\b/g, "テン"],
    [/iPhone/g, "アイフォン"], [/iPad/g, "アイパッド"], [/MacBook/g, "マックブック"], [/Apple Watch/g, "アップルウォッチ"],
    // stockmacdesk（11/17）: Mac デスクトップ（Mac mini・iMac・Mac Studio）と単独の Mac。mini の規則より前に
    [/\bMac\s*mini\b/g, "マックミニ"], [/\biMac\b/g, "アイマック"], [/\bMac\s*Studio\b/g, "マックスタジオ"], [/\bMac\b/g, "マック"],
    // watchgen・macgen（10/27）: Watch 単独・Series・Ultra の世代（Apple の読みに合わせ英語の数）・M チップ（エムワン〜）・ケースの mm
    [/\bWatch\b/g, "ウォッチ"], [/\bSeries\b/g, "シリーズ"], [/\bUltra\s*2\b/g, "ウルトラツー"], [/\bUltra\s*3\b/g, "ウルトラスリー"], [/\bUltra\s*4\b/g, "ウルトラフォー"],
    // stockwatch（11/2）: Apple Watch SE 3 を「エスイイサン」と読んだので Ultra と同じ英語の数に
    [/\bSE\s*3\b/g, "エスイースリー"],
    // SE2 横動画（11/29）: 「SE2」を「エスイイニ」と読んだので英語の数に（SE3 と同じ）
    [/\bSE\s*2\b(?![,，0-9])/g, "エスイーツー"],
    [/\bM1\b/g, "エムワン"], [/\bM2\b/g, "エムツー"], [/\bM3\b/g, "エムスリー"], [/\bM4\b/g, "エムフォー"], [/\bM5\b/g, "エムファイブ"], [/\bM6\b/g, "エムシックス"], [/(\d+)\s*mm\b/g, "$1ミリ"],
    // stockandroid（10/27）: Android・Xperia（「Xperia 10 V」＝テン マークファイブ。Sony の読み）・AQUOS（sense センス・wish ウィッシュ・R アール・pro プロ・plus プラス）
    [/Android/g, "アンドロイド"],
    [/Xperia\s*(1|5|10|Ace)\s+(VIII|VII|VI|IV|V|III|II)\b/g, (_m: string, no: string, gen: string) => `エクスペリア${XPERIA_NO[no]}マーク${ROMAN[gen]}`],
    [/AQUOS\s+sense(\d+)(s?)(\s+plus)?/g, (_m: string, d: string, s2: string, plus?: string) => `アクオスセンス${EN_NUM[d] ?? d}${s2 ? "エス" : ""}${plus ? "プラス" : ""}`],
    [/AQUOS\s+wish(\d*)/g, (_m: string, d: string) => `アクオスウィッシュ${d ? EN_NUM[d] ?? d : ""}`],
    // Android あと何年（12/8 文字起こし）: 前に Xperia が無い「10 V」を「ボルト」、OPPO を1字ずつ、AQUOS の無い sense9 だけ「キュウ」と読んだ
    [/(?<![A-Za-z0-9.])(1|5|10)\s+(VIII|VII|VI|IV|V|III|II)(?![A-Za-z])/g, (_m: string, no: string, gen: string) => `${XPERIA_NO[no]}マーク${ROMAN[gen]}`],
    [/OPPO\s*A5\s+/g, "オッポエーファイブ、"], [/OPPO/g, "オッポ"],
    [/(?<![A-Za-z])sense(\d+)/g, (_m: string, d: string) => `センス${EN_NUM[d] ?? d}`], [/(?<![A-Za-z])wish(\d)/g, (_m: string, d: string) => `ウィッシュ${EN_NUM[d] ?? d}`],
    [/AQUOS\s+R(\d+)(\s+pro)?/g, (_m: string, d: string, pro?: string) => `アクオスアール${EN_NUM[d] ?? d}${pro ? "プロ" : ""}`],
    // Galaxy S26+ の「+」
    [/\b(S\d+)\+/g, "$1プラス"],
    [/AQUOS/g, "アクオス"], [/Xperia/g, "エクスペリア"],
    // 「Galaxy A53 5G」は空白を詰めると「A535G」で「ゴヒャクサンジュウゴ」と読むので、5G を先にカナに（galaxybudget・10/24）
    [/Galaxy/g, "ギャラクシー"], [/\b5G\b/g, "ファイブジー"], [/\bUltra\b/g, "ウルトラ"], [/\bZ\s*(?=Fold|Flip)/g, "ゼット"], [/Fold/g, "フォールド"], [/Flip/g, "フリップ"], [/Pixel/g, "ピクセル"],
    [/Pro Max/g, "プロマックス"], [/\bPro\b/g, "プロ"], [/\bMax\b/g, "マックス"], [/\bPlus\b/g, "プラス"], [/\bmini\b/g, "ミニ"],
    [/\bAir\b/g, "エアー"], [/\bSE\b/g, "エスイー"], [/\bDuo\b/g, "デュオ"], [/(\d+)e\b/g, "$1イー"], [/(\d+)a\b/g, "$1エー"], [/\bXL\b/g, "エックスエル"],
    [/(\d+)\s*GB/g, "$1ギガ"], [/(\d+)\s*TB/g, "$1テラ"], [/(\d),(?=\d{3})/g, "$1"], [/%/g, "パーセント"],
    [/−(\d)/g, "マイナス$1"],
    // 「…」は間を空ける（1/1〜・ユーザー指示）。文の途中の「先生……最初の」「なのだ……。診て」は「、、」の印にして tunedQuery で約0.6秒に延ばす。文の終わりの「…」は消す（横動画は次の台詞までの間を延ばす・longform/script.ts）
    [/…+[、。]?(?=[^…、。！？!?\s」])/g, LONG_PAUSE_MARK], [/…/g, ""], [/○/g, "マル"], [/\s*\(第(\d)世代\)/g, "第$1世代"], [/\s*（第(\d)世代）/g, "第$1世代"],
  ];
  return words.reduce((t, [re, to]) => t.replace(re, to as string), text).replace(/\s+/g, "");
}

/** 「…」の間の印と、実際に空ける秒数（話速・読点の倍率によらず一定） */
const LONG_PAUSE_MARK = "、、";
const ELLIPSIS_PAUSE = 0.6;

/** 「、、」の場所の間だけ ELLIPSIS_PAUSE 秒に延ばす。区切りの数とエンジンの間の数が合わないときは止める（違う場所が延びるのを防ぐ） */
function stretchEllipsis(spoken: string, phrases: AccentPhrase[], speed: number, pauseScale: number): void {
  if (!spoken.includes(LONG_PAUSE_MARK)) return;
  const marks = [...spoken.matchAll(/[、。！？!?]+(?=[^、。！？!?])/g)].map((m) => m[0].includes(LONG_PAUSE_MARK));
  const pauses = phrases.filter((p) => p.pause_mora);
  if (pauses.length !== marks.length) throw new Error(`「…」の間を置けません（区切り ${marks.length}・間 ${pauses.length}）: ${spoken}`);
  pauses.forEach((p, i) => { if (marks[i]) p.pause_mora!.vowel_length = (ELLIPSIS_PAUSE * speed) / pauseScale; });
}

type Speaker = { name: string; styles: { name: string; id: number }[] };

async function http(path: string, init?: RequestInit & { timeoutMs?: number }) {
  const res = await fetch(`${VOICEVOX_URL}${path}`, { ...init, signal: AbortSignal.timeout(init?.timeoutMs ?? 60_000) });
  if (!res.ok) throw new Error(`VOICEVOX ${path.split("?")[0]} が ${res.status} を返しました: ${(await res.text()).slice(0, 200)}`);
  return res;
}

/** エンジンが動いているか（2秒で見切る） */
export async function engineAvailable(): Promise<boolean> {
  try {
    await http("/version", { timeoutMs: 2000 });
    return true;
  } catch {
    return false;
  }
}

let speakersCache: Speaker[] | null = null;
async function speakers(): Promise<Speaker[]> {
  speakersCache ??= (await (await http("/speakers", { timeoutMs: 5000 })).json()) as Speaker[];
  return speakersCache;
}

/**
 * 話者の指定（数値の ID・"春日部つむぎ"・"春日部つむぎ/ノーマル"・"ずんだもん/ノーマル"）を ID とキャラクター名にする。
 * 名前の指定はエンジンが要る。ID の指定でエンジンに届かないときは、既知の ID だけ名前が分かる
 */
export async function resolveSpeaker(spec: VoiceConfig["speaker"], online: boolean): Promise<{ id: number; character: string; style?: string }> {
  const want = spec ?? DEFAULT_SPEAKER;
  if (online) {
    const list = await speakers();
    if (typeof want === "number") {
      for (const sp of list) for (const st of sp.styles) if (st.id === want) return { id: st.id, character: sp.name, style: st.name };
      throw new Error(`VOICEVOX に話者 ID ${want} がありません`);
    }
    const [name, style] = want.split(/[/／:：]/).map((x) => x.trim());
    const sp = list.find((x) => x.name === name);
    const st = sp?.styles.find((x) => x.name === (style || "ノーマル")) ?? (style ? undefined : sp?.styles[0]);
    if (!sp || !st) throw new Error(`VOICEVOX に話者「${want}」がありません（GET ${VOICEVOX_URL}/speakers で名前を確認）`);
    return { id: st.id, character: sp.name, style: st.name };
  }
  if (typeof want === "number") return { id: want, character: KNOWN[want] ?? `話者${want}` };
  if (spec === undefined || want === DEFAULT_SPEAKER) return { id: DEFAULT_SPEAKER_ID, character: KNOWN[DEFAULT_SPEAKER_ID] };
  throw new Error(`話者を名前（${want}）で指定するときは VOICEVOX を起動してください`);
}

const probe = (file: string) => {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  return Number(r.stdout.trim());
};

export type Clip = { file: string; dur: number; text: string; cached: boolean; kana?: string };

/** エンジンが読んだときの AquesTalk 風の読み */
async function kanaOf(text: string, speaker: number): Promise<string> {
  return ((await (await http(`/audio_query?text=${encodeURIComponent(text)}&speaker=${speaker}`, { method: "POST" })).json()) as { kana: string }).kana;
}

let dictDone = false;
/** ユーザー辞書（shorts/voice-dict.json）を1回だけ登録する */
export async function prepareEngine(): Promise<void> {
  if (dictDone) return;
  const r = await ensureDictionary(http);
  dictDone = true;
  if (r.added || r.updated) console.log(`VOICEVOX のユーザー辞書: 追加 ${r.added}・更新 ${r.updated}・そのまま ${r.same}`);
}

/** 文 → 合成用のクエリ（辞書・アクセント句の直し・話速などを入れる）。読みの before/after も返す */
export async function tunedQuery(text: string, cfg: VoiceConfig | undefined, speakerId: number, kanaOverride?: string) {
  await prepareEngine();
  const spoken = speakable(text);
  const query = (await (await http(`/audio_query?text=${encodeURIComponent(spoken.replaceAll(LONG_PAUSE_MARK, "、"))}&speaker=${speakerId}`, { method: "POST" })).json()) as Record<string, unknown> & { kana: string };
  const before = query.kana;
  const after = kanaOverride?.trim() || (await tuneKana(before, (t) => kanaOf(t, speakerId)));
  if (after !== before) {
    query.accent_phrases = await (await http(`/accent_phrases?text=${encodeURIComponent(after)}&speaker=${speakerId}&is_kana=true`, { method: "POST" })).json();
  }
  // 長音（ジュウ・パア・ソオ）の母音を延ばす（voiceTuning.ts の lengthenLongVowels）
  const longVowels = lengthenLongVowels(query.accent_phrases as AccentPhrase[]);
  // 「〜てね」の「テ」を少し延ばす（voiceTuning.ts の clarifyTe）
  longVowels.push(...clarifyTe(query.accent_phrases as AccentPhrase[]));
  const moras = moraLengths(query.accent_phrases as AccentPhrase[]);
  query.speedScale = cfg?.speedScale ?? DEFAULT_SPEED;
  query.volumeScale = cfg?.volume ?? 1.0;
  if (cfg?.intonationScale !== undefined) query.intonationScale = cfg.intonationScale;
  if (cfg?.pitchScale !== undefined) query.pitchScale = cfg.pitchScale;
  query.pauseLengthScale = cfg?.pauseLengthScale ?? DEFAULT_PAUSE;
  stretchEllipsis(spoken, query.accent_phrases as AccentPhrase[], Number(query.speedScale), Number(query.pauseLengthScale));
  query.prePhonemeLength = 0.05;
  query.postPhonemeLength = 0.1;
  return { query, spoken, before, after, longVowels, moras };
}

export const DEFAULT_SPEED = 1.25;
/** 読点・句点の間の倍率。エンジンの既定（1）だと「、」ごとに約0.4秒あいて間延びした（10/24 ユーザーの指示で半分に）。場面の切り替わりの間（render.ts の VOICE_PAD）は別 */
export const DEFAULT_PAUSE = 0.5;

/**
 * 1つの文を WAV にする。キャッシュにあればエンジンを使わない。
 * online=false でキャッシュにもなければ null。kanaOverride は script.json の narrationKana
 */
export async function synthesize(text: string, cfg: VoiceConfig | undefined, online: boolean, kanaOverride?: string): Promise<Clip | null> {
  const spoken = speakable(text);
  const spec = cfg?.speaker ?? DEFAULT_SPEAKER;
  const params = [cfg?.speedScale ?? DEFAULT_SPEED, cfg?.volume ?? 1.0, cfg?.intonationScale ?? null, cfg?.pitchScale ?? null, cfg?.pauseLengthScale ?? DEFAULT_PAUSE];
  const key = createHash("sha256").update(JSON.stringify([spoken, kanaOverride ?? "", String(spec), params, TUNING_VERSION, dictHash()])).digest("hex").slice(0, 20);
  const file = join(CACHE, `${key}.wav`);
  if (existsSync(file)) {
    let kana: string | undefined;
    try {
      kana = (JSON.parse(readFileSync(file.replace(/\.wav$/, ".json"), "utf8")) as { kana?: string }).kana;
    } catch {}
    return { file, dur: probe(file), text, cached: true, kana };
  }
  if (!online) return null;
  const sp = await resolveSpeaker(spec, true);
  const { query, after } = await tunedQuery(text, cfg, sp.id, kanaOverride);
  const wav = Buffer.from(await (await http(`/synthesis?speaker=${sp.id}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(query),
  })).arrayBuffer());
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, wav);
  writeFileSync(file.replace(/\.wav$/, ".json"), JSON.stringify({ text, spoken, kana: after, speaker: sp, params }, null, 2));
  return { file, dur: probe(file), text, cached: false, kana: after };
}

/** キャッシュの横に置いたメモからキャラクター名を読む（エンジンなしでクレジットを出すため） */
export function cachedCharacter(clip: Clip): string | null {
  try {
    return (JSON.parse(readFileSync(clip.file.replace(/\.wav$/, ".json"), "utf8")) as { speaker: { character: string } }).speaker.character;
  } catch {
    return null;
  }
}

/** YouTube の説明文に入れるクレジット（VOICEVOX の各キャラクターの規約で求められる表記） */
export const voiceCredit = (character: string) => `VOICEVOX:${character}`;

/**
 * 口の形の時刻表（11/27〜・横動画のリップシンク）。[秒, 母音（a i u e o）または "_"（閉じる）] の並び。
 * キャッシュの WAV の横の JSON に visemes を足して覚える（なければエンジンで同じクエリを作り直す。合成はしない）。
 * 時刻は合成と同じ長さ（モーラの長さ÷話速・pause×pauseLengthScale）で数え、WAV の長さに合わせて伸び縮みさせる
 */
export async function visemesOf(wav: string): Promise<[number, string][] | null> {
  const jf = wav.replace(/\.wav$/, ".json");
  if (!existsSync(jf)) return null;
  const meta = JSON.parse(readFileSync(jf, "utf8")) as { text: string; kana?: string; speaker: { id: number }; params: (number | null)[]; visemes?: [number, string][] };
  if (meta.visemes) return meta.visemes;
  const [speedScale, volume, intonationScale, pitchScale, pauseLengthScale] = meta.params;
  const cfg = { speedScale: speedScale ?? DEFAULT_SPEED, volume: volume ?? 1, intonationScale: intonationScale ?? undefined, pitchScale: pitchScale ?? undefined, pauseLengthScale: pauseLengthScale ?? DEFAULT_PAUSE } as VoiceConfig;
  const { query } = await tunedQuery(meta.text, cfg, meta.speaker.id, meta.kana);
  const sp = Number(query.speedScale) || 1;
  const pauseScale = Number(query.pauseLengthScale) || 1;
  const out: [number, string][] = [];
  let t = (Number(query.prePhonemeLength) || 0) / sp;
  out.push([0, "_"]);
  for (const ap of query.accent_phrases as AccentPhrase[]) {
    for (const m of ap.moras) {
      t += (m.consonant_length ?? 0) / sp;
      const v = m.vowel.toLowerCase();
      out.push([t, v === "n" || v === "cl" ? "_" : v]);
      t += m.vowel_length / sp;
    }
    if (ap.pause_mora) {
      out.push([t, "_"]);
      t += (ap.pause_mora.vowel_length * pauseScale) / sp;
    }
  }
  out.push([t, "_"]);
  const end = t + (Number(query.postPhonemeLength) || 0) / sp;
  const real = probe(wav);
  const k = end > 0 ? real / end : 1;
  meta.visemes = out.map(([s, v]) => [Math.round(s * k * 1000) / 1000, v]);
  writeFileSync(jf, JSON.stringify(meta, null, 2));
  return meta.visemes;
}
