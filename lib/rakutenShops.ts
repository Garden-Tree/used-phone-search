import type { Prisma } from "@prisma/client";
import { LEGACY_GEO_SHOP, RAKUTEN_GEO_SHOP, normalizeRakutenGeoItem } from "@/lib/rakutenGeo";
import type { RakutenItem } from "@/lib/rakutenCommon";
import { RAKUTEN_JANPARA_SHOP, normalizeJanparaItem } from "@/lib/rakutenJanpara";
import { RAKUTEN_SOFMAP_SHOP, normalizeSofmapItem } from "@/lib/rakutenSofmap";
import { normalizeGeoIpad, normalizeJanparaIpad, normalizeSofmapIpad } from "@/lib/rakutenIpad";
import { normalizeGeoPixel, normalizeJanparaPixel, normalizeSofmapPixel } from "@/lib/rakutenPixel";
import { normalizeGeoGalaxy, normalizeJanparaGalaxy, normalizeSofmapGalaxy } from "@/lib/rakutenGalaxy";
import { RAKUTEN_NEWSEDTECH_SHOP, normalizeNewsedtechItem } from "@/lib/rakutenNewsedtech";
import { RAKUTEN_KITAMURA_SHOP, normalizeKitamuraItem } from "@/lib/rakutenKitamura";
import { RAKUTEN_MTM_SHOP, normalizeMtmItem } from "@/lib/rakutenMtm";
import { RAKUTEN_IOSYS_SHOP, normalizeIosysItem } from "@/lib/rakutenIosys";
import { RAKUTEN_INVERSE_SHOP, normalizeInverseItem } from "@/lib/rakutenInverse";
import { RAKUTEN_WORLDMOBILE_SHOP, normalizeWorldmobileItem } from "@/lib/rakutenWorldmobile";
import { normalizeIosysMac, normalizeJanparaMac, normalizeSofmapMac } from "@/lib/rakutenMac";
import { MAC_DESKTOP_TITLE_RE } from "@/lib/macCatalog";
import { normalizeIosysSurface, normalizeJanparaSurface, normalizeSofmapSurface } from "@/lib/rakutenSurface";
import { normalizeGeoAndroid, normalizeIosysAndroid, normalizeJanparaAndroid, normalizeSofmapAndroid } from "@/lib/rakutenAndroid";
import { GALAXY_TAB_NAME, normalizeGeoGalaxyTab, normalizeIosysGalaxyTab, normalizeJanparaGalaxyTab, normalizeMtmGalaxyTab, normalizeSofmapGalaxyTab } from "@/lib/rakutenGalaxyTab";
import { WEAR_NAME, normalizeGeoWatch, normalizeIosysWatch, normalizeIosysWear, normalizeJanparaWatch, normalizeJanparaWear, normalizeNewsedtechWatch, normalizeSofmapWatch } from "@/lib/rakutenWatch";
import { normalizeIosysAirpods, normalizeJanparaAirpods, normalizeSofmapAirpods } from "@/lib/rakutenAirpods";

export type { RakutenItem };

type RakutenShop = {
  /** DeviceInventory.shopName */
  shopName: string;
  /** 洗い替えのときに一緒に消す旧ショップ名 */
  alsoReplace: string[];
  /**
   * 複数の楽天の店（shopCode）を1つのショップ名で見せる（ニューズドテックの1号店・2号店）。
   * true のときの洗い替えは、そのショップ名の行のうち、この shopCode の商品 URL（item.rakuten.co.jp/<shopCode>/）の行だけを入れ替える
   */
  sharedShopName?: boolean;
  normalize: (item: RakutenItem) => Prisma.DeviceInventoryCreateManyInput | null;
};

type Normalize = RakutenShop["normalize"];

type ByShop = (shopName: string, item: RakutenItem) => ReturnType<Normalize>;

/** Android（rakutenAndroid.ts）に回す商品名: Xperia・AQUOS（2026-10-15〜）・OPPO・Xiaomi（Redmi・POCO。2026-11-12〜） */
const ANDROID_NAME = /Xperia|AQUOS|OPPO|Xiaomi|Redmi|POCO/i;

/**
 * 商品名に MacBook を含むものは Mac 用（2026-10-15〜。最初に判定する。mac を渡さない店＝ゲオは MacBook を取り込まない）、
 * iPad を含むものは iPad 用、Pixel・Galaxy を含むものはそれぞれ用（2026-09-30〜）、
 * Xperia・AQUOS を含むものは Android（日本メーカー）用（2026-10-15〜。Galaxy の次。ゲオ・じゃんぱら・ソフマップが渡す）、
 * OPPO・Xiaomi・Redmi・POCO を含むものも同じ Android 用（2026-11-12〜。lib/rakutenAndroid.ts）、それ以外は iPhone 用の読み取りに回す
 *
 * Galaxy Watch・Pixel Watch（2026-11-13〜。wear を渡す店＝じゃんぱらだけ）は、今までの振り分け（byDeviceBase）の前に Watch 用の読み取りを試し、
 * 行にならなければ（null）今までの振り分けにそのまま回す（今まで行になっていた商品は変わらない。lib/rakutenWatch.ts）
 */
function byDevice(iphone: Normalize, ipad: ByShop, pixel: ByShop, galaxy: ByShop, shopName: string, mac?: Normalize, android?: ByShop, watch?: Normalize, wear?: Normalize, surface?: Normalize, airpods?: Normalize): Normalize {
  const base = byDeviceBase(iphone, ipad, pixel, galaxy, shopName, mac, android, watch, surface, airpods);
  if (!wear) return base;
  return (item) => (WEAR_NAME.test(item.name) && !/MacBook|Apple[ ]?Watch|Surface|AirPods/i.test(item.name) ? wear(item) ?? base(item) : base(item));
}

function byDeviceBase(iphone: Normalize, ipad: ByShop, pixel: ByShop, galaxy: ByShop, shopName: string, mac?: Normalize, android?: ByShop, watch?: Normalize, surface?: Normalize, airpods?: Normalize): Normalize {
  return (item) =>
    /MacBook/i.test(item.name) ? (mac ? mac(item) : null)
    // Mac デスクトップ（Mac mini・iMac・Mac Studio。2026-11-15〜）。mac を渡す店だけ（ゲオは今までどおり）。周辺機器・Intel は Mac の読み取りが落とす
    : mac && MAC_DESKTOP_TITLE_RE.test(item.name) ? mac(item)
    // Microsoft Surface（2026-12-02〜）。surface を渡す3店だけ（じゃんぱら・ソフマップ・イオシス）。付属品・対象外機種は Surface の読み取りが落とす
    : surface && /Surface/i.test(item.name) ? surface(item)
    : /Apple[ ]?Watch/i.test(item.name) ? (watch ? watch(item) : null) // Apple Watch（2026-10-15〜。MacBook の次。watch を渡さない店＝キタムラ・エムティーエムは取り込まない。バンド・充電器などは Watch 用の読み取りが落とす）
    : /AirPods/i.test(item.name) ? (airpods ? airpods(item) : null) // Apple AirPods（2026-12-03〜。じゃんぱら・ソフマップ・イオシス。片耳・ケース単品・付属品は AirPods 用の読み取りが落とす）
    : /iPad/.test(item.name) ? ipad(shopName, item)
    : /Pixel/i.test(item.name) ? pixel(shopName, item)
    : /Galaxy/i.test(item.name) ? galaxy(shopName, item)
    : android && ANDROID_NAME.test(item.name) ? android(shopName, item)
    : iphone(item);
}

/**
 * Galaxy Tab（2026-12-02〜）: 商品名に Galaxy Tab を含むものは先にタブレット用の読み取りを試し、行にならなければ（null）今までの読み取りにそのまま回す
 * （今まで行になっていた商品は変わらない。Galaxy Tab の商品は今までどの読み取りでも行になっていなかった。lib/rakutenGalaxyTab.ts）
 */
const withTab = (tab: ByShop, shopName: string, base: Normalize): Normalize =>
  (item) => (GALAXY_TAB_NAME.test(item.name) ? tab(shopName, item) ?? base(item) : base(item));

/** ニューズドテック: Apple Watch（2026-10-15〜）は normalizeNewsedtechItem の前で Watch 用に振り分ける */
const normalizeNewsedtechOrWatch: Normalize = (item) => (/Apple[ ]?Watch/i.test(item.name) ? normalizeNewsedtechWatch(item) : normalizeNewsedtechItem(item));

/** 楽天市場 商品検索API で取り込むショップ（キーは楽天の shopCode）。iPhone・iPad・Pixel・Galaxy・MacBook（ゲオ以外）・Xperia・AQUOS・OPPO・Xiaomi（ゲオ・じゃんぱら・ソフマップ・イオシス）・Apple Watch（ゲオ・じゃんぱら・ソフマップ・イオシス・ニューズドテック）・Galaxy Watch・Pixel Watch（じゃんぱら・イオシス。2026-11-13〜）・Galaxy Tab（ゲオ・じゃんぱら・ソフマップ・イオシス・エムティーエム。2026-12-02〜）を同じショップ名で持つ */
export const RAKUTEN_SHOPS: Record<string, RakutenShop> = {
  "geo-mobile": {
    shopName: RAKUTEN_GEO_SHOP,
    alsoReplace: [LEGACY_GEO_SHOP],
    normalize: withTab(normalizeGeoGalaxyTab, RAKUTEN_GEO_SHOP, byDevice(normalizeRakutenGeoItem, normalizeGeoIpad, normalizeGeoPixel, normalizeGeoGalaxy, RAKUTEN_GEO_SHOP, undefined, normalizeGeoAndroid, normalizeGeoWatch)),
  },
  janpara: {
    shopName: RAKUTEN_JANPARA_SHOP,
    alsoReplace: [],
    normalize: withTab(normalizeJanparaGalaxyTab, RAKUTEN_JANPARA_SHOP, byDevice(normalizeJanparaItem, normalizeJanparaIpad, normalizeJanparaPixel, normalizeJanparaGalaxy, RAKUTEN_JANPARA_SHOP, normalizeJanparaMac, normalizeJanparaAndroid, normalizeJanparaWatch, normalizeJanparaWear, normalizeJanparaSurface, normalizeJanparaAirpods)),
  },
  "akiba-u-shop": {
    shopName: RAKUTEN_SOFMAP_SHOP,
    alsoReplace: [],
    normalize: withTab(normalizeSofmapGalaxyTab, RAKUTEN_SOFMAP_SHOP, byDevice(normalizeSofmapItem, normalizeSofmapIpad, normalizeSofmapPixel, normalizeSofmapGalaxy, RAKUTEN_SOFMAP_SHOP, normalizeSofmapMac, normalizeSofmapAndroid, normalizeSofmapWatch, undefined, normalizeSofmapSurface, normalizeSofmapAirpods)),
  },
  // ニューズドテック（2026-10-08〜）。1号店・2号店とも同じ書き方で、画面では1つの店として出す
  "kamaya-awards": { shopName: RAKUTEN_NEWSEDTECH_SHOP, alsoReplace: [], sharedShopName: true, normalize: normalizeNewsedtechOrWatch },
  garakei: { shopName: RAKUTEN_NEWSEDTECH_SHOP, alsoReplace: [], sharedShopName: true, normalize: normalizeNewsedtechOrWatch },
  // カメラのキタムラ（2026-10-08〜）
  emedama: { shopName: RAKUTEN_KITAMURA_SHOP, alsoReplace: [], normalize: normalizeKitamuraItem },
  // エムティーエム（2026-10-09〜）
  ekosuta: { shopName: RAKUTEN_MTM_SHOP, alsoReplace: [], normalize: withTab(normalizeMtmGalaxyTab, RAKUTEN_MTM_SHOP, normalizeMtmItem) },
  // イオシス（2026-10-08〜）。公式サイトと同じ商品は、取り込みのあと scripts/link-duplicate-shops.ts が公式の行に添えて消す
  // Galaxy Watch・Pixel Watch（2026-11-13〜）は Watch 用の読み取りを試し、行にならなければ今までの振り分けへ
  "pc-good": { shopName: RAKUTEN_IOSYS_SHOP, alsoReplace: [], normalize: withTab(normalizeIosysGalaxyTab, RAKUTEN_IOSYS_SHOP, (item) => (/MacBook/i.test(item.name) || MAC_DESKTOP_TITLE_RE.test(item.name) ? normalizeIosysMac(item) : /Surface/i.test(item.name) ? normalizeIosysSurface(item) : /Apple[ ]?Watch/i.test(item.name) ? normalizeIosysWatch(item) : /AirPods/i.test(item.name) ? normalizeIosysAirpods(item) : (WEAR_NAME.test(item.name) ? normalizeIosysWear(item) : null) ?? (ANDROID_NAME.test(item.name) ? normalizeIosysAndroid(item) : normalizeIosysItem(item)))) },
  // ショップ・インバース・WORLDMOBILE（2026-11-22〜）。1台ずつのページだけ（ランク・電池を選ぶページは価格が1台に決まらないので取り込まない）
  "shop-inverse": { shopName: RAKUTEN_INVERSE_SHOP, alsoReplace: [], normalize: normalizeInverseItem },
  worldmobile: { shopName: RAKUTEN_WORLDMOBILE_SHOP, alsoReplace: [], normalize: normalizeWorldmobileItem },
};

/** 楽天経由の在庫のショップ名（リンクは楽天アフィリエイトだけにする） */
export const RAKUTEN_SHOP_NAMES = new Set(Object.values(RAKUTEN_SHOPS).map((s) => s.shopName));
