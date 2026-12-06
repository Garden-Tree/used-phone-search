/**
 * 比較対象のショップの一覧（表示順）。店名・店の数を書く場所はここだけにする。
 * トップの在庫数・絞り込み・OG 画像・各ページの説明文はここから作る。
 * クライアントコンポーネント（絞り込み・在庫カード）からも読むので、DB などには依存させないこと。
 *
 * ショップを足すときは docs/operations.md の「ショップを追加する」も参照
 */

export type Shop = {
  /** DeviceInventory.shopName（楽天の店は lib/rakutenShops.ts、Yahoo!ショッピングの店は lib/yahooShops.ts の shopName と同じ） */
  name: string;
  /** 画面に出す短い名前 */
  label: string;
  /** 名前の横に小さく添える補足 */
  note?: string;
  /** iPad の在庫も取り込んでいるか */
  ipad: boolean;
  /** Google Pixel も取り込んでいるか（2026-09-30〜。エムモバは Pixel がほぼないので取らない） */
  pixel?: boolean;
  /** Samsung Galaxy も取り込んでいるか（2026-09-30〜） */
  galaxy?: boolean;
  /** 中古 MacBook を取り込んでいるか（2026-10-15〜。楽天のじゃんぱら・ソフマップ・イオシスだけ。イオシスは楽天市場店（alias）の在庫で、公式には MacBook がない） */
  mac?: boolean;
  /** Sony Xperia も取り込んでいるか（2026-10-15〜。楽天のゲオ・じゃんぱら・ソフマップ・イオシスだけ。イオシスは楽天市場店（alias）の在庫で、公式には Xperia がない） */
  xperia?: boolean;
  /** Sharp AQUOS も取り込んでいるか（2026-10-15〜。xperia と同じ4店） */
  aquos?: boolean;
  /** OPPO・Xiaomi（Redmi・POCO 含む）も取り込んでいるか（2026-11-12〜。xperia と同じ4店） */
  oppo?: boolean;
  xiaomi?: boolean;
  /** Apple Watch も取り込んでいるか（2026-10-15〜。楽天のゲオ・じゃんぱら・ソフマップ・イオシス・ニューズドテック。イオシスは楽天市場店（alias）の在庫で、公式には Apple Watch がない） */
  watch?: boolean;
  /** Galaxy Watch・Pixel Watch も取り込んでいるか（2026-11-13〜。楽天のじゃんぱら・イオシスだけ。イオシスは楽天市場店（alias）の在庫。ほかの店は 11/13 の店内検索で0件） */
  galaxyWatch?: boolean;
  pixelWatch?: boolean;
  /** Microsoft Surface（Pro / Laptop / Laptop Go / Go）も取り込んでいるか（2026-12-02〜。楽天のじゃんぱら・ソフマップ・イオシスの3店だけ） */
  surface?: boolean;
  /** Apple AirPods も取り込んでいるか（2026-12-03〜。楽天のじゃんぱら・ソフマップ・イオシスだけ。ゲオモバイルは 12/3 調査で0件） */
  airpods?: boolean;
  /** Galaxy Tab（Wi-Fi モデル）も取り込んでいるか（2026-12-02〜。楽天のゲオ・じゃんぱら・ソフマップ・イオシス・エムティーエム。イオシスは楽天市場店（alias）の在庫。12/2 の店内検索で在庫があった店） */
  galaxyTab?: boolean;
  /**
   * バッテリー最大容量の表記。
   * exact: 数値（85% など）／ over80: 「80%以上」「80%未満」だけ（DB には 80・79、未使用品は 100）／
   * none: 取り込めていない（null。未使用品だけ 100 のことがある）。2026/9/28 時点の DB の値の分布で決めた（じゃんぱらは 9/27 夜の取り込みから数値あり）
   */
  battery: "exact" | "over80" | "none";
  /** 故障・初期不良の保証（短く。詳しくは guaranteeUrl） */
  warranty: string;
  /** ネットワーク利用制限（赤ロム）の保証 */
  redRom: string;
  /** 在庫の行に出す保証の短いタグ（warranty の要約。例「保証3ヶ月」）。docs/design.md */
  warrantyShort: string;
  /** 在庫の行に出す赤ロムの短いタグ（redRom の要約。例「赤ロム永久」） */
  redRomShort: string;
  /** 保証の出典（各店の公式ページ）。2026-09-28 に確認 */
  guaranteeUrl: string;
  /** 同じ店の別の売り場（イオシス楽天市場店 → "イオシス"）。店の数・一覧には数えず、絞り込みでは本店と一緒に出す */
  alias?: string;
  /** API 経由の売り場。楽天・Yahoo!ショッピング・Amazon（Amazon は価格の取得時刻を添える。DeviceCard.tsx） */
  marketplace?: "rakuten" | "yahoo" | "amazon";
  /** 保証が1年ある店（返品・交換・返金。warranty の中身）。機種ページの「＋保証1年の店」の行に使う（2026-11-01〜） */
  yearWarranty?: boolean;
};

export const SHOPS: Shop[] = [
  { name: "イオシス", label: "イオシス", surface: true, airpods: true, galaxyTab: true, galaxyWatch: true, pixelWatch: true, watch: true, xperia: true, aquos: true, oppo: true, xiaomi: true, mac: true, galaxy: true, pixel: true, ipad: true, battery: "over80",
    warranty: "中古3ヶ月（未使用品は6ヶ月）", redRom: "保証期間に関わらず対象", warrantyShort: "保証3ヶ月", redRomShort: "赤ロム保証",
    guaranteeUrl: "https://iosys.co.jp/guide/support/guarantee.html" },
  { name: "じゃんぱら（楽天市場店）", label: "じゃんぱら", note: "楽天市場店", marketplace: "rakuten", surface: true, airpods: true, galaxyTab: true, galaxyWatch: true, pixelWatch: true, watch: true, xperia: true, aquos: true, oppo: true, xiaomi: true, mac: true, pixel: true, galaxy: true, ipad: true, battery: "exact",
    warranty: "商品ごと（iPhone は多くが1ヶ月）", redRom: "永久保証", warrantyShort: "保証 商品ごと", redRomShort: "赤ロム永久",
    guaranteeUrl: "https://www.janpara.co.jp/contents/faq/" },
  { name: "ゲオモバイル（楽天市場店）", label: "ゲオモバイル", note: "楽天市場店", marketplace: "rakuten", galaxyTab: true, watch: true, xperia: true, aquos: true, oppo: true, xiaomi: true, pixel: true, galaxy: true, ipad: true, battery: "none",
    warranty: "到着後30日以内の返品・交換", redRom: "永久保証（期間を問わず交換・返金）", warrantyShort: "30日返品", redRomShort: "赤ロム永久",
    guaranteeUrl: "https://www.rakuten.ne.jp/gold/geo-mobile/info_henpin.html" },
  { name: "ソフマップ（楽天市場店）", label: "ソフマップ", note: "楽天市場店", marketplace: "rakuten", surface: true, galaxyTab: true, airpods: true, watch: true, xperia: true, aquos: true, oppo: true, xiaomi: true, mac: true, pixel: true, galaxy: true, ipad: true, battery: "exact",
    warranty: "初期不良は到着後30日以内に返金（返品保証10日間）", redRom: "到着から3年以内は返品可（商品ページに記載）", warrantyShort: "初期不良30日", redRomShort: "赤ロム 3年以内返品可",
    guaranteeUrl: "https://www.rakuten.co.jp/akiba-u-shop/info.html" },
  { name: "ニューズドテック（楽天市場店）", label: "ニューズドテック", note: "楽天市場店", marketplace: "rakuten", watch: true, pixel: true, galaxy: true, ipad: true, battery: "none",
    warranty: "到着から1ヶ月（レビュー投稿で3ヶ月に延長。延長分は代金の30%返金）", redRom: "永久保証（商品ページに記載）",
    warrantyShort: "保証1ヶ月", redRomShort: "赤ロム永久",
    guaranteeUrl: "https://www.rakuten.co.jp/kamaya-awards/info.html" },
  { name: "カメラのキタムラ（楽天市場店）", label: "カメラのキタムラ", note: "楽天市場店", marketplace: "rakuten", pixel: true, galaxy: true, ipad: true, battery: "over80",
    warranty: "初期不良のみ到着後14日以内（中古品の保証はなし）", redRom: "無期限保証（商品ページに記載）",
    warrantyShort: "初期不良14日", redRomShort: "赤ロム無期限",
    guaranteeUrl: "https://www.rakuten.co.jp/emedama/info.html" },
  { name: "エムティーエム（楽天市場店）", label: "エムティーエム", note: "楽天市場店", marketplace: "rakuten", galaxyTab: true, pixel: true, galaxy: true, ipad: true, battery: "none",
    warranty: "記載なし（楽天の店舗情報に保証期間の記載がない。商品ページを確認）", redRom: "記載なし", warrantyShort: "保証 記載なし", redRomShort: "赤ロム 記載なし",
    guaranteeUrl: "https://www.rakuten.co.jp/ekosuta/info.html" },
  // ショップ・インバース・WORLDMOBILE（2026-11-22〜。保証・赤ロムは 11/22 に店舗情報と商品ページの文面で確かめた。1台ずつのページだけ取り込む。iPad・Pixel・Galaxy は1台ずつのページがまとまって出てから true に）
  { name: "ショップ・インバース（楽天市場店）", label: "ショップ・インバース", note: "楽天市場店", marketplace: "rakuten", pixel: false, galaxy: false, ipad: false, battery: "exact",
    warranty: "当店6ヶ月保証（商品ページに記載。レビュー投稿で+3ヶ月）", redRom: "保証期間を問わず同等品と交換または返金（販売時の付属品がそろう場合）",
    warrantyShort: "保証6ヶ月", redRomShort: "赤ロム保証",
    guaranteeUrl: "https://www.rakuten.co.jp/shop-inverse/info.html" },
  { name: "WORLDMOBILE（楽天市場店）", label: "WORLDMOBILE", note: "楽天市場店", marketplace: "rakuten", pixel: false, galaxy: false, ipad: false, battery: "exact",
    warranty: "到着後30日以内（購入後30日以内のレビュー投稿で1年に延長）", redRom: "赤ロム永久保証",
    warrantyShort: "保証30日", redRomShort: "赤ロム永久",
    guaranteeUrl: "https://www.rakuten.co.jp/worldmobile/info.html" },
  // Yahoo!ショッピングの店（2026-10-10〜。リンクはバリューコマース経由。保証・赤ロムは 2026-10-09 に各店のお買い物ガイド（guide.html。info.html は会社概要だけ）の文面から（要・再確認））
  { name: "Quality Shop（Yahoo!ショッピング店）", label: "Quality Shop", note: "Yahoo!ショッピング店", pixel: true, galaxy: true, ipad: true, battery: "none",
    warranty: "記載なし（確認中）", redRom: "記載なし（確認中）", warrantyShort: "保証 記載なし", redRomShort: "赤ロム 記載なし",
    guaranteeUrl: "https://store.shopping.yahoo.co.jp/quality-shop/info.html", marketplace: "yahoo" },
  { name: "モバステ（Yahoo!ショッピング店）", label: "モバステ", note: "Yahoo!ショッピング店", pixel: true, galaxy: true, ipad: true, battery: "exact",
    warranty: "初期不良は到着後100日間（未開封・未使用品は30日間）", redRom: "ネットワーク利用制限補償は無期限（同等機種と交換）",
    warrantyShort: "初期不良100日", redRomShort: "赤ロム無期限",
    guaranteeUrl: "https://store.shopping.yahoo.co.jp/mobilestation/guide.html", marketplace: "yahoo" },
  { name: "リユスマ（Yahoo!ショッピング店）", label: "リユスマ", note: "Yahoo!ショッピング店", galaxy: true, ipad: true, battery: "over80",
    warranty: "安心保証90日（商品名に記載）", redRom: "赤ロム永久保証（商品名に記載）",
    warrantyShort: "保証90日", redRomShort: "赤ロム永久",
    guaranteeUrl: "https://store.shopping.yahoo.co.jp/reusma/guide.html", marketplace: "yahoo" },
  { name: "Joshin 中古アウトレット（Yahoo!ショッピング店）", label: "Joshin 中古アウトレット", note: "Yahoo!ショッピング店", pixel: true, galaxy: true, ipad: true, battery: "none",
    warranty: "商品ごと（中古品は3ヶ月・1ヶ月・10日間のいずれか。商品ページに記載）", redRom: "記載なし（確認中）",
    warrantyShort: "保証 商品ごと", redRomShort: "赤ロム 記載なし",
    guaranteeUrl: "https://store.shopping.yahoo.co.jp/jtus2014/guide.html", marketplace: "yahoo" },
  // Galaxy は 10/18〜22 の在庫が1件だけで、10/22 に売り切れてからは店の Galaxy 168 件がすべて在庫なし（10/23 確認）。取り込みは続ける（fetch-yahoo.ts は全店で同じキーワード）が、
  // 「扱う種類」からは外す（lib/health.ts の「Galaxy が0件」で監視が毎回失敗しないように）。在庫がまとまって戻れば true に戻す
  { name: "MyWiT（Yahoo!ショッピング店）", label: "MyWiT", note: "Yahoo!ショッピング店", pixel: true, galaxy: false, ipad: false, battery: "over80",
    warranty: "初期不良は到着後30日以内（ストアレビュー投稿で90日に延長）", redRom: "購入日数に関係なく同等品と交換または返金",
    warrantyShort: "初期不良30日", redRomShort: "赤ロム交換・返金",
    guaranteeUrl: "https://store.shopping.yahoo.co.jp/mywit/guide.html", marketplace: "yahoo" },
  { name: "Be-Stock（Yahoo!ショッピング店）", label: "Be-Stock", note: "Yahoo!ショッピング店", ipad: true, battery: "none",
    warranty: "商品ごとの保証期間（商品名に6ヶ月など。お買い物ガイドは180日以内）", redRom: "記載なし（確認中）",
    warrantyShort: "保証 商品ごと", redRomShort: "赤ロム 記載なし",
    guaranteeUrl: "https://store.shopping.yahoo.co.jp/be-stocktsb/guide.html", marketplace: "yahoo" },
  // Amazon 整備済み品（2026-10-09〜。Creators API で取得。出品者は各中古店で、保証は Amazon のプログラム。価格は取得時点を添える＝DeviceCard）
  { name: "Amazon 整備済み品", label: "Amazon 整備済み品", note: "Amazon", pixel: true, galaxy: true, ipad: true, battery: "over80",
    warranty: "Amazon 整備済み品の保証（180日返品）", redRom: "記載なし（商品ページを確認）", warrantyShort: "180日返品", redRomShort: "赤ロム 記載なし",
    guaranteeUrl: "https://www.amazon.co.jp/b?node=8130460051", marketplace: "amazon" },
  { name: "にこスマ", label: "にこスマ", galaxy: true, pixel: true, ipad: true, battery: "exact",
    warranty: "1年間の返品・交換", redRom: "永久保証", warrantyShort: "返品・交換1年", redRomShort: "赤ロム永久",
    guaranteeUrl: "https://www.nicosuma.com/about/shopping-guide", yearWarranty: true },
  { name: "ダイワンテレコム", label: "ダイワンテレコム", galaxy: true, pixel: true, ipad: false, battery: "over80",
    warranty: "1年間の全額返金（不具合時）", redRom: "無期限で同等品と交換", warrantyShort: "1年返金", redRomShort: "赤ロム無期限",
    guaranteeUrl: "https://www.dai-one.jp/guide/warranty/", yearWarranty: true },
  { name: "エムモバ", label: "エムモバ", ipad: false, battery: "none",
    warranty: "1ヶ月（レビュー投稿で1年に延長。延長分は代金の30%返金）", redRom: "保証期間に関わらず交換・返金", warrantyShort: "保証1ヶ月", redRomShort: "赤ロム保証",
    guaranteeUrl: "https://ec.emcom.site/pages/guarantee" },
];

/**
 * 本店と同じ店の別の売り場（SHOPS には入れない）。イオシス楽天市場店は公式と在庫を共有していて、エムコム（Yahoo!ショッピング店）はエムモバと同じ会社（エムコム）で、
 * 同じ商品は公式のカードに「楽天市場でも販売」「Yahoo!ショッピングでも販売」として添える（scripts/link-duplicate-shops.ts）。公式で取れなかった商品だけがこの名前で残る
 */
export const ALIAS_SHOPS: Shop[] = [
  { name: "イオシス（楽天市場店）", label: "イオシス", note: "楽天市場店", alias: "イオシス", marketplace: "rakuten", surface: true, airpods: true, watch: true, xperia: true, aquos: true, oppo: true, xiaomi: true, mac: true, galaxy: true, pixel: true, ipad: true, battery: "over80",
    warranty: "中古3ヶ月（未使用品は6ヶ月。商品名に記載）", redRom: "保証期間に関わらず対象", warrantyShort: "保証3ヶ月", redRomShort: "赤ロム保証",
    guaranteeUrl: "https://www.rakuten.co.jp/pc-good/info.html" },
  { name: "エムコム（Yahoo!ショッピング店）", label: "エムコム", note: "Yahoo!ショッピング店", pixel: true, galaxy: true, ipad: true, battery: "over80",
    warranty: "7日間の返品保証・1か月の通常保証（レビュー投稿で最大1年に延長）", redRom: "商品の見出しに「赤ロム保証」（期間は記載なし・確認中）",
    warrantyShort: "保証1ヶ月", redRomShort: "赤ロム保証",
    guaranteeUrl: "https://store.shopping.yahoo.co.jp/mcom2022/guide.html", alias: "エムモバ", marketplace: "yahoo" },
];

/**
 * MacBook だけを載せる中古パソコン専門店（2026-10-27〜）。スマホの店の一覧・店の数（SHOPS）には入れない。
 * 店の一覧ページから直接取り、リンクは A8（scripts/ingest-pc-shops-mac.ts・lib/affiliate.ts）。Windows は別の表（/pc）。
 * 保証は各店の公式ページ（2026-10-27 に確認）
 */
export const MAC_ONLY_SHOPS: Shop[] = [
  { name: "PC WRAP", label: "PC WRAP", mac: true, ipad: false, battery: "none",
    warranty: "3年保証（訳あり品を除く）・到着7日以内の返品可", redRom: "対象外（パソコン）", warrantyShort: "保証3年", redRomShort: "",
    guaranteeUrl: "https://www.pcwrap.com/content/guide" },
  { name: "Qualit", label: "Qualit", mac: true, ipad: false, battery: "none",
    warranty: "12カ月（訳あり品は出荷日から10日間）", redRom: "対象外（パソコン）", warrantyShort: "保証12ヶ月", redRomShort: "",
    guaranteeUrl: "https://www.yrl-qualit.com/html/info.html" },
];

/** 保証が1年ある店（にこスマ・ダイワンテレコム） */
export const YEAR_WARRANTY_SHOPS = SHOPS.filter((s) => s.yearWarranty);

export const IPAD_SHOPS = SHOPS.filter((s) => s.ipad);

/** 機種（iPhone / iPad）を扱うショップ */
export const PIXEL_SHOPS = SHOPS.filter((s) => s.pixel);
export const GALAXY_SHOPS = SHOPS.filter((s) => s.galaxy);
/** MacBook を扱う店（じゃんぱら・ソフマップ・イオシス＋中古パソコン専門店の PC WRAP・Qualit。ゲオは商品名にメモリ・SSD がなく取り込まない） */
export const MAC_SHOPS = [...SHOPS.filter((s) => s.mac), ...MAC_ONLY_SHOPS];
/** Xperia・AQUOS を扱う店（ゲオ・じゃんぱら・ソフマップ・イオシス。ニューズドテック・キタムラ・エムティーエムは件数が少ないので取り込まない） */
export const XPERIA_SHOPS = SHOPS.filter((s) => s.xperia);
export const AQUOS_SHOPS = SHOPS.filter((s) => s.aquos);
/** OPPO・Xiaomi を扱う店（Xperia・AQUOS と同じ4店。2026-11-12〜） */
export const OPPO_SHOPS = SHOPS.filter((s) => s.oppo);
export const XIAOMI_SHOPS = SHOPS.filter((s) => s.xiaomi);
/** Apple Watch を扱う店（ゲオ・じゃんぱら・ソフマップ・イオシス・ニューズドテック。キタムラ・エムティーエムは取り込まない） */
export const WATCH_SHOPS = SHOPS.filter((s) => s.watch);
/** Galaxy Watch・Pixel Watch を扱う店（じゃんぱら・イオシス。2026-11-13〜） */
export const GALAXY_WATCH_SHOPS = SHOPS.filter((s) => s.galaxyWatch);
export const PIXEL_WATCH_SHOPS = SHOPS.filter((s) => s.pixelWatch);
/** Microsoft Surface を扱う店（じゃんぱら・ソフマップ・イオシス。2026-12-02〜） */
export const SURFACE_SHOPS = SHOPS.filter((s) => s.surface);
/** Apple AirPods を扱う店（じゃんぱら・ソフマップ・イオシス。2026-12-03〜） */
export const AIRPODS_SHOPS = SHOPS.filter((s) => s.airpods);
/** Galaxy Tab を扱う店（ゲオ・じゃんぱら・ソフマップ・イオシス・エムティーエム。2026-12-02〜） */
export const GALAXY_TAB_SHOPS = SHOPS.filter((s) => s.galaxyTab);

/** Mac デスクトップ（Mac mini・iMac・Mac Studio。2026-11-15〜）を扱う店。楽天市場店の3店（じゃんぱら・ソフマップ・イオシス）だけで、MacBook だけの店（PC WRAP・Qualit）は入れない */
export const MAC_DESKTOP_SHOPS = SHOPS.filter((s) => s.mac);

export const shopsFor = (model: string): Shop[] =>
  /^Samsung Galaxy Watch/.test(model) ? GALAXY_WATCH_SHOPS : /^Samsung Galaxy Tab/.test(model) ? GALAXY_TAB_SHOPS : /^Google Pixel Watch/.test(model) ? PIXEL_WATCH_SHOPS : /^Surface /.test(model) ? SURFACE_SHOPS : /^AirPods(?:\s|$)/.test(model) ? AIRPODS_SHOPS : /^iPad/.test(model) ? IPAD_SHOPS : /^Pixel/.test(model) ? PIXEL_SHOPS : /^Galaxy/.test(model) ? GALAXY_SHOPS : /^MacBook/.test(model) ? MAC_SHOPS : /^(?:Mac mini|iMac|Mac Studio)/.test(model) ? MAC_DESKTOP_SHOPS : /^Xperia/.test(model) ? XPERIA_SHOPS : /^AQUOS/.test(model) ? AQUOS_SHOPS : /^OPPO /.test(model) ? OPPO_SHOPS : /^Xiaomi /.test(model) ? XIAOMI_SHOPS : /^Apple Watch/.test(model) ? WATCH_SHOPS : SHOPS;

/** 「イオシス・じゃんぱら・…」 */
export const shopLabels = (shops: Shop[] = SHOPS): string => shops.map((s) => s.label).join("・");

export const findShop = (name: string): Shop | undefined => [...SHOPS, ...ALIAS_SHOPS, ...MAC_ONLY_SHOPS].find((s) => s.name === name);
