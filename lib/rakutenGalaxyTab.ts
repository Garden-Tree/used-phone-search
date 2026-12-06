import type { Prisma } from "@prisma/client";
import { batteryOf, rankOf, toStorage, type RakutenItem } from "@/lib/rakutenCommon";
import { GALAXY_TAB_ACCESSORY_RE, canonicalGalaxyTabModel } from "@/lib/galaxyTabCatalog";
import { WIFI_MODEL } from "@/lib/rakutenIpad";

/**
 * 楽天市場店（ゲオ・じゃんぱら・ソフマップ・イオシス・エムティーエム）の Samsung Galaxy Tab の商品1件を DeviceInventory の行にする（2026-12-02〜）。
 * 機種名は lib/galaxyTabCatalog.ts の表記（"Samsung Galaxy Tab S9 FE"）。カタログ外・付属品・海外版・Wi-Fi と書かれていないもの（5G／LTE）は null。
 * 楽天の検索語は今までの "Galaxy" のまま（fetch.php は変えない。Galaxy Tab の商品は今まで Galaxy のスマホの読み取りで落ちていた）
 *
 * - carrier は "Wi-Fiモデル"（iPad と同じ値。DeviceCard が「Wi-Fiモデル」と表示）、simUnlocked は true、networkStatus は null
 * - 容量（storage）は ROM。メモリ（RAM）は持たない
 */

type Item = RakutenItem;
type Row = Prisma.DeviceInventoryCreateManyInput;

/** Galaxy Tab の商品名か（店ごとの振り分けで使う。lib/rakutenShops.ts） */
export const GALAXY_TAB_NAME = /Galaxy\s?Tab/i;

function row(item: Item, fields: Pick<Row, "modelName" | "storage" | "color" | "conditionRank" | "batteryHealth" | "shopName">): Row {
  return {
    manufacturer: "Samsung", carrier: WIFI_MODEL, simUnlocked: true, networkStatus: null,
    price: item.price, url: item.url, isSoldOut: false, ...fields,
  };
}

const ok = (item: Item) => Boolean(item.url) && item.price > 0 && !GALAXY_TAB_ACCESSORY_RE.test(item.name) && !/海外/.test(item.name);

/** 色の後ろに続く型番（SM-X510NZAAXJP・SM-X510・SMP613）を落とす */
const stripCode = (s: string) => s.replace(/\s*\bSM-?[A-Z]\d{3,4}[A-Z0-9]*\b/gi, " ").replace(/\s+/g, " ").trim();

// ゲオ: 【中古】【安心保証】 Galaxy Tab S9 FE SM-X510[128GB/6GB] Wi-Fiモデル グレー
//       【中古】【安心保証】 Galaxy Tab A9+ SM-X210NZAAXJP[64GB] Wi-Fiモデル グラファイト
const GEO_RE = /(Galaxy\s?Tab[^[]*?)\s*\[(\d+)(GB|TB)(?:\/\d+GB)?\]\s*Wi-?Fiモデル\s*(.*)$/i;

export function normalizeGeoGalaxyTab(shopName: string, item: Item): Row | null {
  const m = item.name.match(GEO_RE);
  if (!m || !ok(item)) return null;
  const [, modelPart, size, unit, color] = m;
  const modelName = canonicalGalaxyTabModel(modelPart);
  if (!modelName) return null;
  return row(item, {
    modelName, storage: toStorage(size, unit), color: color.trim() || "-",
    conditionRank: rankOf(item.rank),
    batteryHealth: null, // ゲオの楽天店はバッテリーの記載がない
    shopName,
  });
}

// じゃんぱら（【チップ/メモリ/容量】の最後が容量。国内版だけ）:
//   【中古】SAMSUNG 国内版 【Wi-Fi】 Galaxy Tab S11 グレー SM-X730NZAIXJP 【Dimensity 9400+/12GB/512GB】【秋葉4号】保証期間1ヶ月【ランクA】
//   【未使用】SAMSUNG 国内版 【Wi-Fi】 Galaxy Tab S11 Ultra グレー SM-X930NZAAXJP 【Dimensity 9400+/12GB/256GB】【大森】保証期間3ヶ月
const JANPARA_RE = /^【(中古|未使用)】\s*SAMSUNG\s+国内版\s+【Wi-?Fi】\s*(Galaxy\s?Tab.*?)\s*【[^】]*\/(\d+)(GB|TB)】\s*【[^】]*】\s*保証期間[^【]*(?:【ランク([A-Z])】)?/i;

export function normalizeJanparaGalaxyTab(shopName: string, item: Item): Row | null {
  const m = item.name.match(JANPARA_RE);
  if (!m || !ok(item)) return null;
  const [, condition, modelPart, size, unit, rankRaw] = m;
  const modelName = canonicalGalaxyTabModel(modelPart);
  if (!modelName) return null;
  // 機種名の後ろ（「グレー SM-X730NZAIXJP」）から型番を落とした残りが色
  const color = stripCode(modelPart.replace(/^.*?Galaxy\s?Tab\s?(?:S\s?\d{1,2}\s?(?:Ultra|FE\s?\+|FE|\+|Lite)?|A\d{1,2}\s?\+?)(?![0-9A-Za-z])/i, ""));
  return row(item, {
    modelName, storage: toStorage(size, unit), color: color || "-",
    conditionRank: rankOf(rankRaw, condition === "未使用"),
    batteryHealth: batteryOf(item),
    shopName,
  });
}

// ソフマップ:
//   【中古】SAMSUNG(サムスン) Galaxy Tab S11 Ultra 256GB グレー SM-X930NZAAXJP Wi-Fi 【344-ud】
//   【中古】SAMSUNG(サムスン) 〔展示品〕 Galaxy Tab S10 FE+ 128GB シルバー SM-X620NZSAXJP Wi-Fi 【262-ud】
const SOFMAP_RE = /^【(中古|未使用)[^】]*】\s*(?:\S+?\([^)]*\))?\s*(?:〔展示品〕)?\s*(Galaxy\s?Tab.*?)\s+(\d+)\s*(GB|TB)\s+(\S+).*?\bWi-?Fi\s*(?:【[^】]*】)?\s*$/i;

export function normalizeSofmapGalaxyTab(shopName: string, item: Item): Row | null {
  const m = item.name.match(SOFMAP_RE);
  if (!m || !ok(item)) return null;
  const [, condition, modelPart, size, unit, color] = m;
  const modelName = canonicalGalaxyTabModel(modelPart);
  if (!modelName) return null;
  return row(item, {
    modelName, storage: toStorage(size, unit), color: stripCode(color) || "-",
    conditionRank: rankOf(item.rank, condition === "未使用"),
    batteryHealth: batteryOf(item),
    shopName,
  });
}

// イオシス（楽天市場店）:
//   Samsung Galaxy Tab S9 FE Wi-Fi SM-X510 グレー【RAM6GB/ROM128GB 国内版】 SAMSUNG 当社3ヶ月間保証 中古 イオシス
//   Galaxy Tab S11 Ultra SM-X930NZAAXJP グレー【RAM12GB/ROM256GB/Wi-Fiモデル 国内版】 SAMSUNG 当社3ヶ月間保証 中古 イオシス
const IOSYS_RE = /^(?:Samsung\s+)?(Galaxy\s?Tab.*?)【RAM\d+GB\/ROM(\d+)(GB|TB)([^】]*)】/i;

export function normalizeIosysGalaxyTab(shopName: string, item: Item): Row | null {
  const m = item.name.match(IOSYS_RE);
  if (!m || !ok(item)) return null;
  const [, modelPart, size, unit, tail] = m;
  if (!/国内版/.test(tail) || !/Wi-?Fi/i.test(`${modelPart} ${tail}`)) return null;
  const modelName = canonicalGalaxyTabModel(modelPart);
  if (!modelName) return null;
  const unused = /\s未使用\s+(?:【[^】]*】\s*)?イオシス/.test(item.name);
  const conditionRank = rankOf(item.rank, unused);
  // 色は型番（SM-X510）の後ろの1語
  const color = modelPart.match(/\bSM-?[A-Z]\d{3,4}[A-Z0-9]*\s+(\S+)/i)?.[1] ?? "-";
  return row(item, {
    modelName, storage: toStorage(size, unit), color,
    conditionRank,
    // イオシスは「80%以上」「80%未満」だけ（lib/rakutenIosys.ts と同じ持ち方）
    batteryHealth: conditionRank === "S" ? 100 : /80%未満|バッテリー劣化/.test(item.name) ? 79 : 80,
    shopName,
  });
}

// エムティーエム: 【中古】新品同様 Galaxy Tab S9 128GB Wi-Fi グラファイト タブレット SAMSUNG 安心保証 即日発送 土日祝発送OK
// ランクの語は lib/rakutenMtm.ts と同じ（新品同様・超美品 → A、美品 → B、良品 → C、【新品未使用】→ S）
const MTM_RE = /^【(中古|新品未使用|未使用)】\s*(超美品|新品同様|美品|良品中古|良品)?\s*(Galaxy\s?Tab.*?)\s+(\d+)\s*(GB|TB)\s+Wi-?Fi\s+(\S+)/i;
const MTM_RANK: Record<string, string> = { 超美品: "A", 新品同様: "A", 美品: "B", 良品中古: "C", 良品: "C" };

export function normalizeMtmGalaxyTab(shopName: string, item: Item): Row | null {
  const m = item.name.match(MTM_RE);
  if (!m || !ok(item)) return null;
  const [, head, word, modelPart, size, unit, color] = m;
  const modelName = canonicalGalaxyTabModel(modelPart);
  if (!modelName) return null;
  return row(item, {
    modelName, storage: toStorage(size, unit), color: color || "-",
    conditionRank: head !== "中古" ? "S" : word ? MTM_RANK[word] : "C",
    batteryHealth: batteryOf(item),
    shopName,
  });
}
