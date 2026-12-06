import type { Device } from "@/app/components/DeviceCard";
import { findShop, YEAR_WARRANTY_SHOPS } from "@/lib/shops";

/**
 * 1機種分の在庫集計（純粋 JS 版）。DB から取得済みの在庫配列（price ASC, id ASC 順）から
 * lib/modelStats.ts・lib/modelBest.ts の全集計を 1 回のデータ取得から計算する。
 * Prisma / DB / React には依存させない。
 */

export type PriceGroup = { key: string; minPrice: number; count: number };
export type PriceRow = PriceGroup;

export type ModelStats = {
  count: number;
  minPrice: number | null;
  maxPrice: number | null;
  /** 相場: 在庫がいちばん多い容量（medianStorage）の中央値（lib/modelInventory.ts の primaryMedian） */
  medianPrice: number | null;
  medianStorage: number | null;
  shopCount: number;
  lastUpdated: Date | null;
  byStorage: PriceRow[];
  byRank: PriceRow[];
  byShop: PriceRow[];
  cheapest: Device[];
};

export type StorageMedianRow = { storage: number; minPrice: number; medianPrice: number | null; count: number };

export type StorageRankMatrix = {
  /** 容量(GB)の昇順 */
  storages: number[];
  /** RANK_ORDER の順（在庫のあるランクだけ） */
  ranks: string[];
  /** `${storage}:${rank}` → 最安値と件数 */
  cells: Map<string, PriceRow>;
};

export type MemorySsdRankMatrix = {
  /** メモリ(GB)・SSD(GB) の組。メモリの昇順、同じメモリは SSD の昇順。メモリが読めない行（null）は 0 として末尾側に寄せず先頭に置く */
  combos: { memoryGB: number | null; storage: number }[];
  /** RANK_ORDER の順（在庫のあるランクだけ） */
  ranks: string[];
  /** `${memoryGB ?? ""}:${storage}:${rank}` → 最安値と件数 */
  cells: Map<string, PriceRow>;
};

/** 機種ページの「バッテリー別の最安値」の区切り（検索の絞り込みのボタンと同じ） */
export const BATTERY_THRESHOLDS = [80, 85, 90, 95];

export const macCellKey = (memoryGB: number | null, storage: number, rank: string) => `${memoryGB ?? ""}:${storage}:${rank}`;

const RANK_ORDER = ["S", "A", "B", "C", "D", "J", "ジャンク"];
const GOOD_RANKS = new Set(["S", "A", "B", "s", "a", "b"]);
const YEAR_WARRANTY_SHOP_SET = new Set(YEAR_WARRANTY_SHOPS.map((s) => s.name));

const rankSortKey = (rank: string) => (RANK_ORDER.indexOf(rank) + 99) % 99;

function hasCharger(d: Device): boolean {
  return d.networkStatus === null || !d.networkStatus.startsWith("充電");
}

function minBattery(d: Device, min: number): boolean {
  // 検索の minBatteryWhere(min) と同じ（conditionRank === "S" は大文字小文字を区別）
  return (d.batteryHealth !== null && d.batteryHealth >= min) || d.conditionRank === "S";
}

function addPriceRow(map: Map<string, PriceRow>, mapKey: string, rowKey: string, price: number): void {
  const cur = map.get(mapKey);
  if (!cur) map.set(mapKey, { key: rowKey, minPrice: price, count: 1 });
  else {
    cur.count += 1;
    if (price < cur.minPrice) cur.minPrice = price;
  }
}

function groupMinPrice(devices: Device[], keyFn: (d: Device) => string): PriceRow[] {
  const map = new Map<string, PriceRow>();
  for (const d of devices) {
    const key = keyFn(d);
    addPriceRow(map, key, key, d.price);
  }
  return [...map.values()];
}

/** 店・容量・色・ランク・電池・回線・値段がすべて同じ在庫は、画面では見分けがつかないので先頭の1台だけ残す */
function uniqueDevices(devices: Device[]): Device[] {
  const seen = new Set<string>();
  return devices.filter((d) => {
    const key = [d.shopName, d.storage, d.color, d.conditionRank, d.batteryHealth, d.networkStatus, d.simUnlocked, d.carrier, d.memoryGB, d.price].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * モデル別ページ用の集計（getModelStats の純粋 JS 版）。
 * devices は price ASC, id ASC でソート済みであることを前提とする。
 */
export function computeModelStats(devices: Device[], lastUpdated: Date | null): ModelStats {
  const count = devices.length;
  const minPrice = count > 0 ? devices[0].price : null;
  let maxPrice: number | null = null;
  if (count > 0) {
    maxPrice = devices[0].price;
    for (let i = 1; i < count; i++) {
      if (devices[i].price > maxPrice) maxPrice = devices[i].price;
    }
  }

  const byStorage = groupMinPrice(devices, (d) => String(d.storage)).sort((a, b) => Number(a.key) - Number(b.key));
  const byRank = groupMinPrice(devices, (d) => d.conditionRank.toUpperCase()).sort((a, b) => rankSortKey(a.key) - rankSortKey(b.key));
  const byShop = groupMinPrice(devices, (d) => d.shopName).sort((a, b) => a.minPrice - b.minPrice);

  let medianStorage: number | null = null;
  let medianPrice: number | null = null;
  if (byStorage.length > 0) {
    const top = byStorage.reduce((a, b) => (b.count > a.count || (b.count === a.count && Number(b.key) < Number(a.key)) ? b : a));
    const targetStorage = Number(top.key);
    const bucket = devices.filter((d) => d.storage === targetStorage);
    if (bucket.length > 0) {
      medianStorage = targetStorage;
      medianPrice = bucket[Math.floor(bucket.length / 2)].price;
    }
  }

  return {
    count,
    minPrice,
    maxPrice,
    medianPrice,
    medianStorage,
    shopCount: new Set(byShop.map((r) => findShop(r.key)?.alias ?? r.key)).size,
    lastUpdated,
    byStorage,
    byRank,
    byShop,
    // DB 版と同じく先頭 30 件を対象に重複を除いて 6 件を取る
    cheapest: uniqueDevices(devices.slice(0, 30)).slice(0, 6),
  };
}

/** 1機種・1容量の中央値と件数（getMedianAt の純粋 JS 版） */
export function computeMedianAt(devices: Device[], storage: number): { count: number; median: number | null } {
  const list = devices.filter((d) => d.storage === storage);
  return {
    count: list.length,
    median: list.length > 0 ? list[Math.floor(list.length / 2)].price : null,
  };
}

/** 容量ごとの最安値・中央値・件数（getStorageMedians の純粋 JS 版） */
export function computeStorageMedians(devices: Device[]): StorageMedianRow[] {
  if (devices.length === 0) return [];
  const buckets = new Map<number, Device[]>();
  for (const d of devices) {
    const list = buckets.get(d.storage);
    if (list) list.push(d);
    else buckets.set(d.storage, [d]);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([storage, list]) => ({
      storage,
      minPrice: list[0].price,
      medianPrice: list[Math.floor(list.length / 2)].price,
      count: list.length,
    }));
}

/** バッテリー最大容量が 80/85/90/95% 以上の在庫の最安値と件数（getBatteryRows の純粋 JS 版） */
export function computeBatteryRows(devices: Device[]): PriceRow[] {
  const rows: PriceRow[] = [];
  for (const min of BATTERY_THRESHOLDS) {
    let count = 0;
    let minPrice = 0;
    for (const d of devices) {
      if (!minBattery(d, min)) continue;
      if (count === 0 || d.price < minPrice) minPrice = d.price;
      count += 1;
    }
    if (count > 0) rows.push({ key: String(min), minPrice, count });
  }
  return rows;
}

/** 容量 × 状態ランクの最安値（getStorageRankMatrix の純粋 JS 版） */
export function computeStorageRankMatrix(devices: Device[]): StorageRankMatrix {
  const cells = new Map<string, PriceRow>();
  const storageSet = new Set<number>();
  const rankSet = new Set<string>();
  for (const d of devices) {
    const rank = d.conditionRank.toUpperCase();
    storageSet.add(d.storage);
    rankSet.add(rank);
    addPriceRow(cells, `${d.storage}:${rank}`, rank, d.price);
  }
  const storages = [...storageSet].sort((a, b) => a - b);
  const ranks = [...rankSet].sort((a, b) => rankSortKey(a) - rankSortKey(b));
  return { storages, ranks, cells };
}

/** MacBook 用のメモリ × SSD × 状態ランクの最安値（getMemorySsdRankMatrix の純粋 JS 版） */
export function computeMemorySsdRankMatrix(devices: Device[]): MemorySsdRankMatrix {
  const cells = new Map<string, PriceRow>();
  const seenCombos = new Set<string>();
  const combos: MemorySsdRankMatrix["combos"] = [];
  const rankSet = new Set<string>();
  for (const d of devices) {
    const memoryGB = d.memoryGB ?? null;
    const rank = d.conditionRank.toUpperCase();
    rankSet.add(rank);
    addPriceRow(cells, macCellKey(memoryGB, d.storage, rank), rank, d.price);
    const comboKey = `${memoryGB ?? ""}:${d.storage}`;
    if (!seenCombos.has(comboKey)) {
      seenCombos.add(comboKey);
      combos.push({ memoryGB, storage: d.storage });
    }
  }
  combos.sort((a, b) => (a.memoryGB ?? 0) - (b.memoryGB ?? 0) || a.storage - b.storage);
  const ranks = [...rankSet].sort((a, b) => rankSortKey(a) - rankSortKey(b));
  return { combos, ranks, cells };
}

/** ランクB以上・バッテリー85%以上の最安値（getGoodConditionMin の純粋 JS 版。充電器チェックなし） */
export function computeGoodConditionMin(devices: Device[]): number | null {
  return devices.find((d) => GOOD_RANKS.has(d.conditionRank) && minBattery(d, 85))?.price ?? null;
}

/** ランクB以上（充電器あり）の最安値（getGoodRankMin の純粋 JS 版） */
export function computeGoodRankMin(devices: Device[]): number | null {
  return devices.find((d) => GOOD_RANKS.has(d.conditionRank) && hasCharger(d))?.price ?? null;
}

/** ランクB以上（充電器あり、任意でバッテリー85%以上）の最安1台（getGoodDevice の純粋 JS 版） */
export function computeGoodDevice(devices: Device[], withBattery: boolean): Device | null {
  return devices.find((d) => GOOD_RANKS.has(d.conditionRank) && hasCharger(d) && (!withBattery || minBattery(d, 85))) ?? null;
}

/** 充電器が付かない在庫の件数（getMissingChargerCount の純粋 JS 版） */
export function computeMissingChargerCount(devices: Device[]): number {
  let count = 0;
  for (const d of devices) {
    if (d.networkStatus !== null && d.networkStatus.startsWith("充電")) count += 1;
  }
  return count;
}

/** ランクB以上・バッテリー85%以上・max円以下の最安1台（getGoodDeviceUnder の純粋 JS 版。充電器チェックなし） */
export function computeGoodDeviceUnder(devices: Device[], max: number): Device | null {
  return devices.find((d) => GOOD_RANKS.has(d.conditionRank) && minBattery(d, 85) && d.price <= max) ?? null;
}

/** 保証1年の店のランクB以上（充電器あり、任意でバッテリー85%以上）の最安1台（getYearWarrantyDevice の純粋 JS 版） */
export function computeYearWarrantyDevice(devices: Device[], withBattery: boolean): Device | null {
  return (
    devices.find(
      (d) =>
        GOOD_RANKS.has(d.conditionRank) &&
        hasCharger(d) &&
        (!withBattery || minBattery(d, 85)) &&
        YEAR_WARRANTY_SHOP_SET.has(d.shopName),
    ) ?? null
  );
}
