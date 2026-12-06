import { IPAD_MODELS } from "@/lib/ipadCatalog";
import { PIXEL_MODELS } from "@/lib/pixelCatalog";
import { GALAXY_MODELS } from "@/lib/galaxyCatalog";
import { MAC_DESKTOP_MODELS, MAC_MODELS } from "@/lib/macCatalog";
import { XPERIA_MODELS } from "@/lib/xperiaCatalog";
import { AQUOS_MODELS } from "@/lib/aquosCatalog";
import { OPPO_MODELS } from "@/lib/oppoCatalog";
import { XIAOMI_MODELS } from "@/lib/xiaomiCatalog";
import { WATCH_MODELS } from "@/lib/watchCatalog";
import { GALAXY_WATCH_MODELS } from "@/lib/galaxyWatchCatalog";
import { GALAXY_TAB_MODELS } from "@/lib/galaxyTabCatalog";
import { PIXEL_WATCH_MODELS } from "@/lib/pixelWatchCatalog";
import { SURFACE_MODELS } from "@/lib/surfaceCatalog";
import { AIRPODS_MODELS } from "@/lib/airpodsCatalog";

/**
 * 機種名の照合（DB に依存しない部分）。サーバー（lib/deviceSearch.ts）と、
 * ブラウザ内で絞り込む検索ページ（静的書き出し版の app/search）の両方で使う
 */

// モデル名の「バリエーション」を表す語（この集合が一致するものだけをヒットさせる）
const VARIANT_WORDS = ["pro", "max", "plus", "mini"] as const;

type ParsedModel = {
  core: string; // 例: "7", "13", "16e", "x", "se", "air"
  variants: Set<string>; // 例: {"pro","max"}
  generation: string | null; // 例: "第3世代"（SE用）
};

/**
 * モデル名をトークンに分解する。
 * ショップごとの表記ゆれ（"iphone13" / "iPhoneSE 第2世代" / "iPhone SE (第3世代)" / "SE3"）を吸収する。
 */
function tokenize(name: string): string[] {
  let s = name.toLowerCase();
  const idx = s.indexOf("iphone");
  if (idx >= 0) s = s.slice(idx + "iphone".length);
  s = s
    .replace(/[()（）\[\]【】]/g, " ")
    .replace(/第\s*(\d)\s*世代/g, "第$1世代") // "第 3 世代" → "第3世代"
    .trim()
    .replace(/\bse\s?([23])(?![0-9])/g, "se 第$1世代")
    .replace(/^(\d+e?|se|air|x[sr]?)/, "$1 ") // "13pro" → "13 pro"
    .replace(/(第\d世代)/g, " $1 ");
  return s.split(/\s+/).filter(Boolean);
}

function parseModel(name: string): ParsedModel {
  const tokens = tokenize(name);
  return {
    core: tokens[0] ?? "",
    variants: new Set(tokens.filter((t) => (VARIANT_WORDS as readonly string[]).includes(t))),
    generation: tokens.find((t) => /^第\d世代$/.test(t)) ?? null,
  };
}

/** 検索クエリ（1モデル）と在庫のモデル名が同一モデルかを厳密に判定する */
export function matchesModel(query: string, modelName: string): boolean {
  // iPad は取り込み時に lib/ipadCatalog.ts の正式名にそろえている。
  // 正式名そのもので検索されたら完全一致（トークン判定だと「iPad (第6世代)」が「iPad mini (第6世代)」にも当たる）、
  // 「iPad Air」のような大まかな検索なら、語がすべて含まれる機種に当てる
  const ipadQuery = /^\s*ipad/i.test(query);
  if (ipadQuery || /^ipad/i.test(modelName)) {
    if (!ipadQuery) return false;
    const q = query.trim().toLowerCase();
    const name = modelName.trim().toLowerCase();
    if (IPAD_MODELS.some((m) => m.toLowerCase() === q)) return q === name;
    return /^ipad/.test(name) && q.split(/\s+/).every((word) => name.includes(word));
  }
  // MacBook も取り込み時に lib/macCatalog.ts の正式名（「MacBook Air 13インチ M2」）にそろえている（2026-10-15〜）。
  // 汎用の経路だと先頭の語が同じ "macbook" で、Air 13 M2 と Air 15 M5 が一致してしまうので、正式名なら完全一致にする
  const macQuery = /^\s*macbook/i.test(query);
  if (macQuery || /^macbook/i.test(modelName)) {
    if (!macQuery) return false;
    const q = query.trim().toLowerCase();
    const name = modelName.trim().toLowerCase();
    if (MAC_MODELS.some((m) => m.toLowerCase() === q)) return q === name;
    return /^macbook/.test(name) && q.split(/\s+/).every((word) => name.includes(word));
  }
  // Mac デスクトップ（2026-11-15〜）も正式名（「Mac mini M4」「iMac M3」「Mac Studio M2 Ultra」）にそろえている。
  // 正式名なら完全一致（「Mac mini M4」が「Mac mini M4 Pro」に当たらない）、大まかな検索（「Mac mini」）は語がすべて含まれる機種に当てる
  const desktopRe = /^\s*(?:mac\s*mini|imac|mac\s*studio)(?![a-z])/i;
  const desktopQuery = desktopRe.test(query);
  if (desktopQuery || desktopRe.test(modelName)) {
    if (!desktopQuery) return false;
    const norm = (s: string) => s.trim().toLowerCase().replace(/^mac\s*mini/, "mac mini").replace(/^mac\s*studio/, "mac studio");
    const q = norm(query);
    const name = norm(modelName);
    if (MAC_DESKTOP_MODELS.some((m) => m.toLowerCase() === q)) return q === name;
    const family = (s: string) => s.split(/\s+/).slice(0, s.startsWith("imac") ? 1 : 2).join(" ");
    return family(q) === family(name) && q.split(/\s+/).every((word) => name.split(/\s+/).includes(word));
  }
  // Microsoft Surface（2026-12-02〜）も取り込み時に lib/surfaceCatalog.ts の正式名にそろえている。
  // 正式名での検索は完全一致（「Surface Pro 7」が「Surface Pro 7+」に、「Surface Laptop Go」が「Surface Laptop Go 2」に当たらない）。
  // 大まかな検索（「Surface Pro」「Surface Laptop」「Surface Go」）は語ごとにまるごと比べる
  const surfaceQuery = /^\s*surface\b/i.test(query);
  if (surfaceQuery || /^surface /i.test(modelName)) {
    if (!surfaceQuery) return false;
    const q = query.trim().toLowerCase();
    const name = modelName.trim().toLowerCase();
    if (SURFACE_MODELS.some((m) => m.toLowerCase() === q)) return q === name;
    if (!name.startsWith("surface ")) return false;
    // "Surface Go" で "Surface Laptop Go" に当てないよう、先頭2語（シリーズ名）まで意識してトークン一致させる
    if (q === "surface go") return /^surface go(?:\s|$)/.test(name);
    const tokens = new Set(name.split(/[\s（）()]+/).filter(Boolean));
    return q.split(/\s+/).every((word) => tokens.has(word));
  }
  // Apple Watch も取り込み時に lib/watchCatalog.ts の正式名（「Apple Watch Series 10」「Apple Watch SE（第2世代）」）にそろえている（2026-10-15〜）。
  // 汎用の経路だと先頭の語が同じ "apple" になり、世代が混ざる。正式名なら完全一致にする
  // （Series 1 と Series 10・11・12、Ultra と Ultra 2、SE（第1世代）と SE 3 を取り違えない）。正式名でない検索（「Apple Watch」）は、語がすべて含まれる機種に当てる
  const watchQuery = /^\s*apple\s*watch/i.test(query);
  if (watchQuery || /^apple watch/i.test(modelName)) {
    if (!watchQuery) return false;
    const q = query.trim().toLowerCase();
    const name = modelName.trim().toLowerCase();
    if (WATCH_MODELS.some((m) => m.toLowerCase() === q)) return q === name;
    // 語ごとに「1語まるごと」で比べる（部分一致だと「Series 1」が「Series 10」にも当たる）
    const tokens = new Set(name.split(/[\s（）()]+/).filter(Boolean));
    return /^apple watch/.test(name) && q.split(/\s+/).every((word) => tokens.has(word));
  }
  // Galaxy Watch・Pixel Watch（2026-11-13〜）は機種名が "Samsung Galaxy Watch…"・"Google Pixel Watch…"（lib/galaxyWatchCatalog.ts・pixelWatchCatalog.ts）。
  // Apple Watch と同じく、正式名なら完全一致（「Watch Ultra」が「Watch Ultra2」「Watch Ultra (2025)」に、「Google Pixel Watch」が「Google Pixel Watch 3」に当たらない）、
  // 正式名でない検索は語ごとにまるごと比べる。下の汎用の経路（先頭の語だけで比べる）に落ちると世代が混ざるので、ここで決める
  // Galaxy Tab（2026-12-02〜。"Samsung Galaxy Tab…"）も同じ（「Tab S9」が「Tab S9 FE」に、「Tab S10」が「Tab S10+」に当たらない）
  for (const [prefix, models] of [["samsung galaxy watch", GALAXY_WATCH_MODELS], ["google pixel watch", PIXEL_WATCH_MODELS], ["samsung galaxy tab", GALAXY_TAB_MODELS]] as const) {
    const q = query.trim().toLowerCase();
    const name = modelName.trim().toLowerCase();
    const isQuery = q.startsWith(prefix);
    if (!isQuery && !name.startsWith(prefix)) continue;
    if (!isQuery) return false;
    if (models.some((m) => m.toLowerCase() === q)) return q === name;
    if (!name.startsWith(prefix)) return false;
    // 頭（"samsung galaxy watch"）の後ろを語に分けて比べる（「Watch7」は "7"、「Watch Ultra (2025)」は "ultra"・"2025"）。頭だけの検索は全機種に当てる
    const rest = (s: string) => s.slice(prefix.length).split(/[\s（）()]+/).filter(Boolean);
    const tokens = new Set(rest(name));
    return rest(q).every((word) => tokens.has(word));
  }
  // Apple AirPods（2026-12-03〜）も取り込み時に lib/airpodsCatalog.ts の正式名にそろえている。
  // 正式名なら完全一致（「AirPods 4」が「AirPods 4 (ANC)」に、「AirPods 5」が「AirPods 5 (ワイヤレス充電ケース)」に、「AirPods Pro 2 (USB-C)」が「AirPods Pro 2 (Lightning)」に当たらない）。
  // 正式名でない検索（「AirPods」「AirPods Pro」「AirPods Max」）は、語ごとにまるごと比べる
  const airpodsQuery = /^\s*airpods\b/i.test(query);
  if (airpodsQuery || /^airpods\b/i.test(modelName)) {
    if (!airpodsQuery) return false;
    const q = query.trim().toLowerCase();
    const name = modelName.trim().toLowerCase();
    if (AIRPODS_MODELS.some((m) => m.toLowerCase() === q)) return q === name;
    const tokens = new Set(name.split(/[\s（）()]+/).filter(Boolean));
    return /^airpods\b/.test(name) && q.split(/[\s（）()]+/).filter(Boolean).every((word) => tokens.has(word));
  }
  // Pixel・Galaxy・Xperia・AQUOS も取り込み時にメーカーの表記（lib/pixelCatalog.ts・galaxyCatalog.ts・xperiaCatalog.ts・aquosCatalog.ts）にそろえている。考え方は iPad と同じ
  // （トークン判定だと「Pixel 9」が「Pixel 9a」「Pixel 9 Pro」に、「Galaxy S24」が「Galaxy S24 Ultra」に、「Xperia 1 V」が「Xperia 1 VI」に、「AQUOS sense7」が「AQUOS sense7 plus」にも当たる。
  // 正式名での検索は完全一致なので、これらは当たらない）
  // OPPO・Xiaomi（2026-11-12〜）も同じ（「OPPO A5 5G」が「OPPO A55s 5G」に、「Xiaomi 14T」が「Xiaomi 14T Pro」に当たらない）
  for (const [prefix, models] of [["pixel", PIXEL_MODELS], ["galaxy", GALAXY_MODELS], ["xperia", XPERIA_MODELS], ["aquos", AQUOS_MODELS], ["oppo", OPPO_MODELS], ["xiaomi", XIAOMI_MODELS]] as const) {
    const isQuery = query.trim().toLowerCase().startsWith(prefix);
    if (!isQuery && !modelName.trim().toLowerCase().startsWith(prefix)) continue;
    if (!isQuery) return false;
    const q = query.trim().toLowerCase();
    const name = modelName.trim().toLowerCase();
    if (models.some((m) => m.toLowerCase() === q)) return q === name;
    return name.startsWith(prefix) && q.split(/\s+/).every((word) => name.includes(word));
  }
  const q = parseModel(query);
  if (!q.core) return true;

  const d = parseModel(modelName);
  // 先頭トークンの完全一致で判定するため "7" が "17" に、"16" が "16e" にヒットしない
  if (d.core !== q.core) return false;
  if (q.generation && d.generation !== q.generation) return false;
  if (q.variants.size !== d.variants.size) return false;
  for (const v of q.variants) if (!d.variants.has(v)) return false;
  return true;
}

/** "iPhone 13,iPhone 14" のようなカンマ区切りクエリを配列に分解する */
export function splitModelQuery(modelQuery: string | null | undefined): string[] {
  if (!modelQuery) return [];
  return modelQuery.split(",").map((m) => m.trim()).filter(Boolean);
}

/** 検索ページの種類の切り替え（?device=）→ 機種名の先頭 */
export const SEARCH_DEVICES = [
  { key: "iphone", label: "iPhone", prefix: "iPhone" },
  { key: "ipad", label: "iPad", prefix: "iPad" },
  { key: "pixel", label: "Pixel", prefix: "Pixel" },
  { key: "galaxy", label: "Galaxy", prefix: "Galaxy" },
  // Mac は MacBook と Mac デスクトップ（Mac mini・iMac・Mac Studio。2026-11-15〜）。DB 版の検索は lib/deviceSearch.ts で頭の語の OR にする
  { key: "mac", label: "Mac", prefix: "MacBook" },
  { key: "xperia", label: "Xperia", prefix: "Xperia" },
  { key: "aquos", label: "AQUOS", prefix: "AQUOS" },
  { key: "oppo", label: "OPPO", prefix: "OPPO " },
  { key: "xiaomi", label: "Xiaomi", prefix: "Xiaomi " },
  { key: "watch", label: "Apple Watch", prefix: "Apple Watch" },
  // Galaxy Watch・Pixel Watch（2026-11-13〜）。機種名の頭は "Samsung "・"Google "（スマホの "Galaxy"・"Pixel" の絞り込みに入らない）
  { key: "galaxy-watch", label: "Galaxy Watch", prefix: "Samsung Galaxy Watch" },
  { key: "pixel-watch", label: "Pixel Watch", prefix: "Google Pixel Watch" },
  { key: "surface", label: "Surface", prefix: "Surface " },
  { key: "airpods", label: "AirPods", prefix: "AirPods" },
  // Galaxy Tab（2026-12-02〜）。機種名の頭は "Samsung Galaxy Tab"（スマホの "Galaxy" の絞り込みに入らない）
  { key: "galaxy-tab", label: "Galaxy Tab", prefix: "Samsung Galaxy Tab" },
] as const;

export const findSearchDevice = (key: string | null | undefined) => SEARCH_DEVICES.find((d) => d.key === key);
