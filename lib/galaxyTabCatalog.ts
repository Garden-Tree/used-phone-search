/**
 * Samsung Galaxy Tab（タブレット）のカタログ（機種別ページ /galaxy-tab/[slug]・検索の機種照合・商品名の読み取りで共有する）。2026-12-02〜
 *
 * 機種名は頭に "Samsung " を付ける（"Samsung Galaxy Tab S9 FE"）。スマホの Galaxy は機種名の頭の "Galaxy" で見分けている
 * （DB の startsWith・lib/shops.ts・lib/searchData.ts など）ので、Galaxy Watch（lib/galaxyWatchCatalog.ts）と同じく "Samsung " で始めてスマホに混ぜない。
 *
 * 載せるのは、Samsung 日本の型番ごとのサポートページがある（＝日本で売られた）Wi-Fi モデルのうち、
 * 楽天の店（ゲオ・じゃんぱら・ソフマップ・イオシス・エムティーエム）に中古在庫が2台以上あったもの（2026-12-02 に楽天の店内検索「Galaxy Tab」で数えた）。
 * 1台だけの機種（Tab S8+・S10 FE・S10 Lite・A11+・A11）・海外版・5G／LTE モデル（Tab S9 FE+ 5G など）は載せない（行にしない）。
 * Tab A 10.1（SM-T510）は日本では J:COM の販売モデル（SM-T510NZKEJCO）だけで、店の在庫（Wi-Fi 版）と同じ型か確かめられないので載せない。
 *
 * 出典（2026-12-02 に確認。どれも Samsung 日本の公式）:
 *   - 型番ごとのサポートページ https://www.samsung.com/jp/support/model/<型番>/ の題（例「Galaxy Tab S9 FE (Wi-Fi, 10.9インチ)」）。
 *     型番の一覧は https://www.samsung.com/jp/support/sitemap.xml。画面サイズはこの題のとおり
 *   - 販売中の機種の製品ページ https://www.samsung.com/jp/c/p/<型番>/ のスペック表（画面の種類）と FAQ・注記（Sペンの付属）
 * 入れていない項目（公式で確かめられなかった）: 発売年月（Samsung Newsroom 日本は機械からの読み取りを断る・製品ページに発売日がない）・
 *   チップの名前（製品ページはクロック周波数だけ）・販売終了した機種（Tab S9・S9 FE・S8 Ultra）の画面の種類と Sペンの付属・Tab S8 Ultra の画面サイズ（サポートページの題にサイズがない）。
 *
 * 1機種＝1ページ。DB では modelName＝機種、storage＝容量（GB）、carrier＝"Wi-Fiモデル"（iPad の Wi-Fi モデルと同じ値。lib/rakutenIpad.ts の WIFI_MODEL）
 */

type GalaxyTabInfo = {
  /** Samsung 日本の型番（サポートページの URL に使う。代表の1つ） */
  code: string;
  /** 画面サイズ（インチ。サポートページの題）。確かめられなければ null */
  inch: number | null;
  /** 画面の種類（製品ページのスペック表。Dynamic AMOLED 2X ＝ 有機EL、TFT ＝ 液晶）。確かめられなければ null */
  panel: "有機EL" | "液晶" | null;
  /** Sペンが付属するか（製品ページの FAQ・注記）。確かめられなければ null（画面に出さない） */
  sPen: boolean | null;
  /** 製品ページの URL（販売中の機種だけ。Sペン・画面の種類の出典） */
  productUrl?: string;
};

/** 系統ごと・新しい順 */
export const GALAXY_TAB_CATALOG = [
  { series: "Galaxy Tab S11", models: ["Samsung Galaxy Tab S11 Ultra", "Samsung Galaxy Tab S11"] },
  { series: "Galaxy Tab S10", models: ["Samsung Galaxy Tab S10 Ultra", "Samsung Galaxy Tab S10+", "Samsung Galaxy Tab S10 FE+"] },
  { series: "Galaxy Tab S9・S8", models: ["Samsung Galaxy Tab S9", "Samsung Galaxy Tab S9 FE", "Samsung Galaxy Tab S8 Ultra"] },
  { series: "Galaxy Tab A", models: ["Samsung Galaxy Tab A9+"] },
];

/** Galaxy Tab の機種別ページを持つ全モデル */
export const GALAXY_TAB_MODELS = GALAXY_TAB_CATALOG.flatMap((s) => s.models);

export const isGalaxyTab = (model: string) => /^Samsung Galaxy Tab/.test(model);

const P = (path: string) => `https://www.samsung.com/jp/tablets/galaxy-tab-s/${path}/`;

export const GALAXY_TAB_INFO: Record<string, GalaxyTabInfo> = {
  "Samsung Galaxy Tab S11 Ultra": { code: "SM-X930NZAAXJP", inch: 14.6, panel: "有機EL", sPen: true, productUrl: P("galaxy-tab-s11-ultra-gray-256gb-sm-x930nzaaxjp") },
  "Samsung Galaxy Tab S11": { code: "SM-X730NZAAXJP", inch: 11.0, panel: "有機EL", sPen: true, productUrl: P("galaxy-tab-s11-gray-128gb-sm-x730nzaaxjp") },
  "Samsung Galaxy Tab S10 Ultra": { code: "SM-X920NZAAXJP", inch: 14.6, panel: "有機EL", sPen: true, productUrl: P("galaxy-tab-s10-ultra-gray-256gb-sm-x920nzaaxjp") },
  "Samsung Galaxy Tab S10+": { code: "SM-X820NZAAXJP", inch: 12.4, panel: "有機EL", sPen: true, productUrl: P("galaxy-tab-s10-plus-gray-256gb-sm-x820nzaaxjp") },
  // 製品ページに「付属のSペン」とあるが「モデルによっては、Sペンが同梱されていない場合があります」の注記もある
  "Samsung Galaxy Tab S10 FE+": { code: "SM-X620NZSAXJP", inch: 13.1, panel: "液晶", sPen: true, productUrl: P("galaxy-tab-s10-fe-plus-silver-128gb-sm-x620nzsaxjp") },
  "Samsung Galaxy Tab S9": { code: "SM-X710NZAAXJP", inch: 11.0, panel: null, sPen: null },
  "Samsung Galaxy Tab S9 FE": { code: "SM-X510NZAAXJP", inch: 10.9, panel: null, sPen: null },
  "Samsung Galaxy Tab S8 Ultra": { code: "SM-X900NZAGXJP", inch: null, panel: null, sPen: null },
  // 製品ページの機種名は「Galaxy Tab A9+ (Wi-Fi, 11.0インチ)」・スペック表の画面は TFT。Sペンの記載はない
  "Samsung Galaxy Tab A9+": { code: "SM-X210NZAAXJP", inch: 11.0, panel: "液晶", sPen: null, productUrl: "https://www.samsung.com/jp/tablets/galaxy-tab-a/galaxy-tab-a9-plus-wifi-graphite-64gb-sm-x210nzaaxjp/" },
};

/** 型番ごとのサポートページ（画面サイズの出典） */
export const galaxyTabSupportUrl = (model: string): string | null => {
  const info = GALAXY_TAB_INFO[model];
  return info ? `https://www.samsung.com/jp/support/model/${info.code}/` : null;
};

export const GALAXY_TAB_SOURCE = { name: "Samsung 公式（型番ごとのサポートページ・製品ページ）", url: "https://www.samsung.com/jp/tablets/all-tablets/" };

/** 一覧・機種ページの1行（「14.6インチ・有機EL・Sペン付属」）。確かめた項目だけ。何もなければ null */
export function galaxyTabLine(model: string): string | null {
  const info = GALAXY_TAB_INFO[model];
  if (!info) return null;
  const parts = [info.inch ? `${info.inch.toFixed(1)}インチ` : null, info.panel, info.sPen ? "Sペン付属" : null].filter(Boolean);
  return parts.length > 0 ? parts.join("・") : null;
}

const KNOWN = new Set(GALAXY_TAB_MODELS);

/** 本体ではないもの（カバー・キーボード・Sペン単体・フィルム）。複数の機種名を並べた付属品（「Tab S10 FE│Tab S9」）も */
export const GALAXY_TAB_ACCESSORY_RE = /Cover|Keyboard|カバー|キーボード|ケース|フィルム|S\s?Pen\s*\(|Sペン\s*\(|[│｜|]\s*(?:Tab\s)?S\d/i;

// 「Galaxy Tab S10 FE+」「Galaxy Tab S9 FE」「GALAXY Tab S11」「Galaxy Tab A9+」。「Galaxy Tab A 10.1」（A の後ろに空白）は A10 と読まない
const TAB_RE = /Galaxy\s?Tab\s?(?:S\s?(\d{1,2})\s?(Ultra|FE\s?\+|FE\s?Plus|FE|\+|Plus|Lite)?|A(\d{1,2})\s?(\+|Plus)?)(?![0-9A-Za-z.])/i;

/** 商品名から Galaxy Tab の機種名を返す。カタログ外・付属品・5G モデルなど読み取れないものは null */
export function canonicalGalaxyTabModel(raw: string): string | null {
  if (GALAXY_TAB_ACCESSORY_RE.test(raw)) return null;
  const m = raw.match(TAB_RE);
  if (!m) return null;
  let name: string;
  if (m[1]) {
    const v = (m[2] ?? "").toLowerCase().replace(/\s+/g, "");
    const variant = ({ "": "", ultra: " Ultra", "fe+": " FE+", feplus: " FE+", fe: " FE", "+": "+", plus: "+", lite: " Lite" } as Record<string, string>)[v];
    if (variant === undefined) return null;
    name = `Samsung Galaxy Tab S${m[1]}${variant}`;
  } else {
    name = `Samsung Galaxy Tab A${m[3]}${m[4] ? "+" : ""}`;
  }
  // 「Tab S9 FE+ 5G」のような 5G／LTE モデルは載せない（日本では au の販売モデルだけで、Wi-Fi モデルとは別の機種）
  if (/(?<![0-9A-Za-z])(?:5G|LTE)(?![0-9A-Za-z])/i.test(raw.slice(m.index ?? 0))) return null;
  return KNOWN.has(name) ? name : null;
}
