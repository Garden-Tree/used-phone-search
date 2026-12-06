import { IPAD_CATALOG, IPAD_MODELS } from "@/lib/ipadCatalog";
import { PIXEL_CATALOG, PIXEL_MODELS, isPixel } from "@/lib/pixelCatalog";
import { GALAXY_CATALOG, GALAXY_MODELS, isGalaxy } from "@/lib/galaxyCatalog";
import { MAC_CATALOG, MAC_DESKTOP_CATALOG, MAC_DESKTOP_MODELS, MAC_MODELS, isMac } from "@/lib/macCatalog";
import { XPERIA_CATALOG, XPERIA_MODELS, isXperia } from "@/lib/xperiaCatalog";
import { AQUOS_CATALOG, AQUOS_MODELS, isAquos } from "@/lib/aquosCatalog";
import { WATCH_CATALOG, WATCH_MODELS, isWatch } from "@/lib/watchCatalog";
import { OPPO_CATALOG, OPPO_MODELS, isOppo } from "@/lib/oppoCatalog";
import { XIAOMI_CATALOG, XIAOMI_MODELS, isXiaomi } from "@/lib/xiaomiCatalog";
import { GALAXY_WATCH_CATALOG, GALAXY_WATCH_MODELS, isGalaxyWatch } from "@/lib/galaxyWatchCatalog";
import { PIXEL_WATCH_CATALOG, PIXEL_WATCH_MODELS, isPixelWatch } from "@/lib/pixelWatchCatalog";
import { SURFACE_CATALOG, SURFACE_MODELS, isSurface } from "@/lib/surfaceCatalog";
import { AIRPODS_CATALOG, AIRPODS_MODELS, isAirpods } from "@/lib/airpodsCatalog";
import { GALAXY_TAB_CATALOG, GALAXY_TAB_MODELS, isGalaxyTab } from "@/lib/galaxyTabCatalog";

// iOS 27（2026年9月配信）対応モデルのカタログ（トップページ・sitemap で共有）。
// iOS 27 は iOS 26 と同じく iPhone 11 以降・SE 第2/第3世代が対象。
// iPhone 18 / 18e（2027年春予定）と折りたたみの iPhone Duo（2026/10/23 発売）は中古在庫が出てから追加する
export const IPHONE_CATALOG = [
  {
    series: "iPhone 18 Series",
    models: ["iPhone 18 Pro", "iPhone 18 Pro Max"],
    gradient: "from-orange-500 to-red-500",
    badges: ["A20 Pro", "可変絞りカメラ", "Apple Intelligence"]
  },
  {
    series: "iPhone 17 Series",
    models: ["iPhone 17", "iPhone 17e", "iPhone Air", "iPhone 17 Pro", "iPhone 17 Pro Max"],
    gradient: "from-fuchsia-500 to-pink-500",
    badges: ["ProMotion（120Hz）", "eSIMのみ", "センターフレームフロントカメラ"]
  },
  {
    series: "iPhone 16 Series",
    models: ["iPhone 16", "iPhone 16e", "iPhone 16 Plus", "iPhone 16 Pro", "iPhone 16 Pro Max"],
    gradient: "from-purple-500 to-indigo-500",
    badges: ["Apple Intelligence", "アクションボタン", "カメラコントロール"]
  },
  {
    series: "iPhone 15 Series",
    models: ["iPhone 15", "iPhone 15 Plus", "iPhone 15 Pro", "iPhone 15 Pro Max"],
    gradient: "from-blue-500 to-cyan-500",
    badges: ["Type-C", "Dynamic Island"]
  },
  {
    series: "iPhone 14 Series",
    models: ["iPhone 14", "iPhone 14 Plus", "iPhone 14 Pro", "iPhone 14 Pro Max"],
    gradient: "from-emerald-500 to-teal-500",
    badges: ["衝突事故検知", "衛星通信", "アクションモード"]
  },
  {
    series: "iPhone 13 Series",
    models: ["iPhone 13", "iPhone 13 mini", "iPhone 13 Pro", "iPhone 13 Pro Max"],
    gradient: "from-rose-500 to-pink-500",
    badges: ["ノッチ小型化", "センサーシフト光学式手ぶれ補正", "シネマティックモード"]
  },
  {
    series: "iPhone 12 Series",
    models: ["iPhone 12", "iPhone 12 mini", "iPhone 12 Pro", "iPhone 12 Pro Max"],
    gradient: "from-amber-500 to-orange-500",
    badges: ["フラットデザイン", "5G対応", "MagSafe"]
  },
  {
    series: "iPhone 11 Series",
    models: ["iPhone 11", "iPhone 11 Pro", "iPhone 11 Pro Max"],
    gradient: "from-slate-500 to-gray-500",
    badges: ["iOS 27対応", "超広角カメラ", "12MPフロントカメラ"]
  },
  {
    series: "iPhone SE Series",
    models: ["iPhone SE (第3世代)", "iPhone SE (第2世代)"],
    gradient: "from-red-500 to-rose-600",
    badges: ["Touch ID（指紋認証）", "ホームボタン"]
  }
];

// iOS 26 / 27 非対応だが中古在庫が多い旧モデル（モデル別ページのみ用意）
export const LEGACY_SERIES = [
  { series: "iPhone X / XS / XR", models: ["iPhone XS", "iPhone XS Max", "iPhone XR", "iPhone X"] },
  { series: "iPhone 8 / 7", models: ["iPhone 8", "iPhone 8 Plus", "iPhone 7", "iPhone 7 Plus"] },
];

export const ALL_CATALOG_MODELS = IPHONE_CATALOG.flatMap((s) => s.models);

/** モデル別ページを持つ全 iPhone（新しい順） */
export const ALL_PAGE_MODELS = [...ALL_CATALOG_MODELS, ...LEGACY_SERIES.flatMap((s) => s.models)];

/** モデル別ページを持つ全機種（iPhone・iPad・Pixel・Galaxy・MacBook・Xperia・AQUOS・Apple Watch）。価格推移の記録・sitemap・slug の解決に使う。MacBook・Xperia・AQUOS・Apple Watch は末尾（2026-10-15〜。既存機種の並びは変えない）。OPPO・Xiaomi はさらにその後ろ（2026-11-12〜）。Galaxy Watch・Pixel Watch は末尾（2026-11-13〜）。Mac デスクトップ（Mac mini・iMac・Mac Studio。/mac/<slug>）はさらにその後ろ（2026-11-15〜）。Surface（Pro / Laptop / Laptop Go / Go。/surface/<slug>）は末尾（2026-12-02〜） */
export const ALL_DEVICE_PAGE_MODELS = [...ALL_PAGE_MODELS, ...IPAD_MODELS, ...PIXEL_MODELS, ...GALAXY_MODELS, ...MAC_MODELS, ...XPERIA_MODELS, ...AQUOS_MODELS, ...WATCH_MODELS, ...OPPO_MODELS, ...XIAOMI_MODELS, ...GALAXY_WATCH_MODELS, ...PIXEL_WATCH_MODELS, ...MAC_DESKTOP_MODELS, ...SURFACE_MODELS, ...AIRPODS_MODELS, ...GALAXY_TAB_MODELS];

const ORDINAL: Record<string, string> = { "1": "1st", "2": "2nd", "3": "3rd" };

/** "iPhone 15 Pro Max" → "iphone-15-pro-max"、"iPhone SE (第3世代)" → "iphone-se-3rd-gen" */
export function modelToSlug(model: string): string {
  return model
    .toLowerCase()
    .replace(/\(第(\d+)世代\)/, (_, n: string) => `${ORDINAL[n] ?? `${n}th`}-gen`)
    .replace(/\(ワイヤレス充電ケース\)/, "wireless") // "AirPods 5 (ワイヤレス充電ケース)" → "airpods-5-wireless"（"AirPods 5" と分ける）
    .replace(/\+/g, "-plus") // "Galaxy S26+" → "galaxy-s26-plus"（"Galaxy S26" と分ける）
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function slugToModel(slug: string): string | undefined {
  return ALL_DEVICE_PAGE_MODELS.find((m) => modelToSlug(m) === slug);
}

export const isIpad = (model: string) => /^iPad/.test(model);

export type Device = "iphone" | "ipad" | "pixel" | "galaxy" | "mac" | "xperia" | "aquos" | "watch" | "oppo" | "xiaomi" | "galaxy-watch" | "pixel-watch" | "surface" | "airpods" | "galaxy-tab";

/**
 * 機種の種類（URL の先頭の /iphone・/ipad・/pixel・/galaxy・/mac・/xperia・/aquos・/watch・/oppo・/xiaomi・/galaxy-watch・/pixel-watch・/surface・/airpods・/galaxy-tab と同じ）。
 * Galaxy Tab（2026-12-02〜）も機種名が "Samsung Galaxy Tab…" で、スマホと混ざらない。
 * Galaxy Watch・Pixel Watch（2026-11-13〜）は機種名が "Samsung Galaxy Watch…"・"Google Pixel Watch…" で、"Galaxy"・"Pixel" では始まらない（スマホと混ざらない）
 */
export const deviceOf = (model: string): Device =>
  isGalaxyWatch(model) ? "galaxy-watch" : isGalaxyTab(model) ? "galaxy-tab" : isPixelWatch(model) ? "pixel-watch" : isAirpods(model) ? "airpods" : isIpad(model) ? "ipad" : isPixel(model) ? "pixel" : isGalaxy(model) ? "galaxy" : isMac(model) ? "mac" : isSurface(model) ? "surface" : isXperia(model) ? "xperia" : isAquos(model) ? "aquos" : isWatch(model) ? "watch" : isOppo(model) ? "oppo" : isXiaomi(model) ? "xiaomi" : "iphone";

/** 機種の種類ごとの一覧ページ（パンくず）とメーカー（構造化データ） */
export const DEVICE_HUB: Record<Device, { path: string; name: string; brand: string }> = {
  iphone: { path: "/iphone", name: "中古iPhoneの相場一覧", brand: "Apple" },
  ipad: { path: "/ipad", name: "中古iPad", brand: "Apple" },
  pixel: { path: "/pixel", name: "中古Google Pixel", brand: "Google" },
  galaxy: { path: "/galaxy", name: "中古Galaxy", brand: "Samsung" },
  mac: { path: "/mac", name: "中古MacBook", brand: "Apple" },
  xperia: { path: "/xperia", name: "中古Xperia", brand: "Sony" },
  aquos: { path: "/aquos", name: "中古AQUOS", brand: "Sharp" },
  watch: { path: "/watch", name: "中古Apple Watch", brand: "Apple" },
  oppo: { path: "/oppo", name: "中古OPPO", brand: "OPPO" },
  xiaomi: { path: "/xiaomi", name: "中古Xiaomi", brand: "Xiaomi" },
  "galaxy-watch": { path: "/galaxy-watch", name: "中古Galaxy Watch", brand: "Samsung" },
  "pixel-watch": { path: "/pixel-watch", name: "中古Pixel Watch", brand: "Google" },
  surface: { path: "/surface", name: "中古Surface", brand: "Microsoft" },
  airpods: { path: "/airpods", name: "中古AirPods", brand: "Apple" },
  "galaxy-tab": { path: "/galaxy-tab", name: "中古Galaxy Tab", brand: "Samsung" },
};

export function modelPagePath(model: string): string {
  return `/${deviceOf(model)}/${modelToSlug(model)}`;
}

/** 同じシリーズの他モデル */
export function siblingModels(model: string): string[] {
  const group = [...IPHONE_CATALOG, ...LEGACY_SERIES, ...IPAD_CATALOG, ...PIXEL_CATALOG, ...GALAXY_CATALOG, ...MAC_CATALOG, ...XPERIA_CATALOG, ...AQUOS_CATALOG, ...WATCH_CATALOG, ...OPPO_CATALOG, ...XIAOMI_CATALOG, ...GALAXY_WATCH_CATALOG, ...PIXEL_WATCH_CATALOG, ...MAC_DESKTOP_CATALOG, ...SURFACE_CATALOG, ...AIRPODS_CATALOG, ...GALAXY_TAB_CATALOG].find((s) => s.models.includes(model));
  return group ? group.models.filter((m) => m !== model) : [];
}

export function seriesOf(model: string) {
  return IPHONE_CATALOG.find((s) => s.models.includes(model));
}

// シリーズの特徴のうち、その機種には無いもの（Apple の技術仕様で確認。2026-09-28）
const NOT_IN_MODEL: Record<string, string[]> = {
  "iPhone 16e": ["カメラコントロール"],
  "iPhone 17e": ["ProMotion（120Hz）", "センターフレームフロントカメラ"],
};

/** 機種の特徴（シリーズの特徴から、その機種に無いものを除く）。機種ページ・比較・目的別で使う */
export function badgesOf(model: string): string[] {
  const series = seriesOf(model);
  if (!series) return [];
  const excluded = NOT_IN_MODEL[model] ?? [];
  return series.badges.filter((b) => !excluded.includes(b));
}
