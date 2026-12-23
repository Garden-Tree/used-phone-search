import { colorKey, colorOptions } from "@/lib/colorFilter";
const cases: [string | null, string | null][] = [
  ["(PRODUCT)RED", "レッド"], ["PRODUCTRED", "レッド"], ["PRODUCT RED", "レッド"], ["プロダクトレッド", "レッド"], ["(PRODUCT)RED（後期型番）", "レッド"], ["(PRODUCT)RED Special Edition", "レッド"], ["レッド RED", "レッド"],
  ["Midnight", "ミッドナイト"], ["starlight", "スターライト"], ["コズミックオレンジ（展示品）", "コズミックオレンジ"], ["ホワイト チタニウム", "ホワイトチタニウム"], ["ピンク ほぼ新品", "ピンク"], ["(nanoSIM+eSIM版) シルバー", "シルバー"],
  ["セルラー au スペースグレイ", "スペースグレイ"], ["セルラー SIMフリー シルバー", "シルバー"], ["Obsidian スマートフォン本体", "オブシディアン"], ["Peony * スマートフォン本体", "ピオニー"],
  ["アンバー イエロー", "アンバーイエロー"], ["ブラック JCOM版", "ブラック"], ["チャコール 法人専用モデル", "チャコール"], ["ミッドナイト アルミニウム", "ミッドナイト アルミニウム"],
  ["アルミニウム", null], ["-", null], ["不明", null], ["", null], [null, null], ["5G", null], ["|ラベンダー|Galaxy AI対応|", null],
];
let ng = 0;
for (const [a, b] of cases) if (colorKey(a) !== b) { ng++; console.error("NG", a, "→", colorKey(a), "期待", b); }
const o = JSON.stringify(colorOptions(["RED", "Midnight", "ミッドナイト", "-"], "ピンク"));
if (o !== '[{"name":"ミッドナイト","count":2},{"name":"レッド","count":1},{"name":"ピンク","count":0}]') { ng++; console.error("NG", o); }
console.log(ng ? `${ng} 件失敗` : `OK ${cases.length + 1} 件`);
process.exit(ng ? 1 : 0);
