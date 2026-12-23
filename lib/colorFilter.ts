/**
 * 検索ページの「色」の絞り込み（2026-12-23〜）。店ごとに違う色の書き方を、1つの名前にそろえる。
 * 絞り込みにだけ使い、カードに出す色は店の表記のまま。DB の値も変えない
 */

// 英字の色名 → 国内の表記（小文字・空白なしで引く）。機種で呼び名が変わる色（desert・White Titanium の略など）は入れない
const EN_TO_JA: Record<string, string> = {
  black: 'ブラック', white: 'ホワイト', blue: 'ブルー', green: 'グリーン', pink: 'ピンク', purple: 'パープル', yellow: 'イエロー',
  gold: 'ゴールド', silver: 'シルバー', red: 'レッド', productred: 'レッド', productredspecialedition: 'レッド', プロダクトレッド: 'レッド', レッドred: 'レッド',
  midnight: 'ミッドナイト', starlight: 'スターライト', graphite: 'グラファイト', sierrablue: 'シエラブルー', deeppurple: 'ディープパープル',
  spacegray: 'スペースグレイ', coral: 'コーラル',
  // Pixel
  obsidian: 'オブシディアン', porcelain: 'ポーセリン', charcoal: 'チャコール', snow: 'スノー', sea: 'シー', peony: 'ピオニー', frost: 'フロスト',
  canyon: 'キャニオン', fog: 'フォグ', wintergreen: 'ウィンターグリーン', pistachio: 'ピスタチオ', olive: 'オリーブ', hibiscus: 'ハイビスカス',
  bay: 'ベイ', lemongrass: 'レモングラス', lavender: 'ラベンダー', chalk: 'チョーク', hazel: 'ヘーゼル', aloe: 'アロエ', iris: 'アイリス',
  indigo: 'インディゴ', lemon: 'レモン', rose: 'ローズ', stormyblack: 'ストーミーブラック', moonstone: 'ムーンストーン', berry: 'ベリー',
  jade: 'ジェイド', mint: 'ミント',
};

/** 店の表記 → そろえた色の名前。色が分からないもの（「-」「不明」・色以外の文字）は null */
export function colorKey(raw: string | null | undefined): string | null {
  let s = (raw ?? '').normalize('NFKC').trim();
  if (!s || /[|,/]/.test(s)) return null;
  s = s.replace(/\(product\)\s*/i, 'product') // (PRODUCT)RED
    .replace(/\([^)]*\)/g, ' ') // （展示品）・（後期型番）
    .replace(/セルラー\s+(?:au|docomo|softbank|simフリー|楽天モバイル)\s+/i, ' ')
    .replace(/^\s*(?:docomo|au|softbank|ソフトバンク)\s+/i, ' ')
    .replace(/\s*(?:ほぼ新品|以上|\*?\s*スマートフォン(?:本体)?|法人専用モデル|\S+版)\s*$/, '')
    .trim();
  const flat = s.replace(/\s+/g, '');
  const key = EN_TO_JA[flat.toLowerCase()] ?? flat;
  if (!key || /^(?:アルミニウム|ステンレススチール|チタニウム|セラミック)$/.test(key) || key === '不明' || /[A-Za-z0-9\-]/.test(key)) return null;
  // Apple Watch は「色 素材」。空白を残したほうが読みやすい
  return /\s(?:アルミニウム|ステンレススチール|チタニウム|セラミック)$/.test(s) && !/^(?:ホワイト|ブルー|ブラック|ナチュラル|デザート)\sチタニウム$/.test(s) ? s.replace(/\s+/g, ' ') : key;
}

export type ColorOption = { name: string; count: number };

/** 在庫が多い順の色の一覧。選んでいる色は0件でも残す（解除できるように） */
export function colorOptions(colors: (string | null | undefined)[], selected?: string | null): ColorOption[] {
  const n = new Map<string, number>();
  for (const c of colors) {
    const k = colorKey(c);
    if (k) n.set(k, (n.get(k) ?? 0) + 1);
  }
  if (selected && !n.has(selected)) n.set(selected, 0);
  return [...n].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ja'));
}
