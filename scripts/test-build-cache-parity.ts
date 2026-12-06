import "dotenv/config";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import type { Device } from "@/app/components/DeviceCard";
import { modelToSlug } from "@/lib/catalog";
import { clearBuildCacheMemory } from "@/lib/buildCache";
import { getModelNameCounts } from "@/lib/modelNames";
import { countPcItems, getPcItems } from "@/lib/pcInventory";
import { getPriceHistory } from "@/lib/priceHistory";
import { inventoryFile, inventoryIndex } from "@/lib/searchData";
import {
  getBatteryRows,
  getMedianAt,
  getMemorySsdRankMatrix,
  getModelStats,
  getStorageMedians,
  getStorageRankMatrix,
  type ModelStats,
} from "@/lib/modelStats";
import {
  getGoodConditionMin,
  getGoodDevice,
  getGoodDeviceUnder,
  getGoodRankMin,
  getMissingChargerCount,
  getYearWarrantyDevice,
} from "@/lib/modelBest";

/**
 * DB 直読モードと BUILD_CACHE_DIR=.next-cache モードで、
 * 全集計・在庫リスト・価格推移・PC一覧が 1 円・1 件レベルまで完全一致するかを検証する。
 * 実行前に `npm run build:cache` で `.next-cache/` を作っておく。
 */

const MODELS = [
  "iPhone 13",
  "iPhone SE (第2世代)",
  "iPhone 15 Pro",
  "iPhone 12",
  "iPhone 18 Pro Max",
  "iPad (第9世代)",
  "iPad (A16)",
  "iPad Pro 11インチ (M4)",
  "Pixel 8a",
  "Galaxy S24",
  "MacBook Air 13インチ M4",
  "Mac mini M4",
  "Apple Watch Series 10",
  "Samsung Galaxy Watch7",
  "Google Pixel Watch 3",
  "Xperia 1 VI",
  "AQUOS sense9",
  "OPPO Reno11 A",
  "Xiaomi 14T",
  "Surface Pro (第12世代)",
  "AirPods Pro 2 (USB-C)",
  "Samsung Galaxy Tab S11",
];

const INVENTORY_KEYS = [
  "iphone-13",
  "iphone-se-2nd-gen",
  "ipad-9th-gen",
  "pixel-8a",
  "galaxy-s24",
  "macbook-air-13-m4",
  "apple-watch-series-10",
  "surface-pro-12th-gen",
  "other-iphone",
  "other-ipad",
];

const stripId = (d: Device | null) => {
  if (!d) return null;
  const { id: _id, ...rest } = d;
  return rest;
};

// shop 名が最安同値で並んだとき、PostgreSQL hash agg と挿入順の差だけで落ちないよう同率時のみ名前順で比較する
const sortShops = (rows: ModelStats["byShop"]) =>
  [...rows].sort((a, b) => a.minPrice - b.minPrice || a.key.localeCompare(b.key));

const normalizeStats = (s: ModelStats) => ({
  ...s,
  lastUpdated: s.lastUpdated ? s.lastUpdated.toISOString() : null,
  byShop: sortShops(s.byShop),
  cheapest: s.cheapest.map((d) => stripId(d)),
});

async function snapshotFor(models: string[]) {
  const modelCounts = await getModelNameCounts();
  const pcCount = await countPcItems();
  const pcItems = await getPcItems();
  const invIndex = await inventoryIndex();
  const invFiles = new Map<string, string>();
  for (const key of INVENTORY_KEYS) {
    invFiles.set(key, JSON.stringify(await inventoryFile(key)));
  }

  const perModel = new Map<string, Record<string, unknown>>();
  for (const model of models) {
    const slug = modelToSlug(model);
    const stats = await getModelStats(model);
    const medianStorage = stats.medianStorage ?? 128;
    const good = await getGoodDevice(model, true);
    const year = await getYearWarrantyDevice(model, true);
    perModel.set(model, {
      stats: normalizeStats(stats),
      medianAt: await getMedianAt(model, medianStorage),
      storageMedians: await getStorageMedians(model),
      batteryRows: await getBatteryRows(model),
      storageRank: {
        ...await getStorageRankMatrix(model),
        cells: [...(await getStorageRankMatrix(model)).cells.entries()].sort(([a], [b]) => a.localeCompare(b)),
      },
      memSsdRank: {
        ...await getMemorySsdRankMatrix(model),
        cells: [...(await getMemorySsdRankMatrix(model)).cells.entries()].sort(([a], [b]) => a.localeCompare(b)),
      },
      goodCondMin: await getGoodConditionMin(model),
      goodRankMin: await getGoodRankMin(model),
      goodTrue: stripId(good),
      goodFalse: stripId(await getGoodDevice(model, false)),
      missingCharger: await getMissingChargerCount(model),
      goodUnder50k: stripId(await getGoodDeviceUnder(model, 50000)),
      yearTrue: stripId(year),
      yearFalse: stripId(await getYearWarrantyDevice(model, false)),
      sameGoodAndYear: Boolean(good && year && good.id === year.id),
      priceHistory180: await getPriceHistory(slug, 180),
      priceHistory90: await getPriceHistory(slug, 90),
    });
  }
  return { modelCounts, pcCount, pcItems, invIndexFiles: invIndex.files, invFiles, perModel };
}

async function main() {
  const cacheDir = process.env.BUILD_CACHE_DIR?.trim() || ".next-cache";
  assert(existsSync(`${cacheDir}/manifest.json`), `${cacheDir}/manifest.json が見つかりません。先に npm run build:cache を実行してください`);

  process.env.BUILD_CACHE_DIR = "";
  clearBuildCacheMemory();
  const db = await snapshotFor(MODELS);

  process.env.BUILD_CACHE_DIR = cacheDir;
  clearBuildCacheMemory();
  const cache = await snapshotFor(MODELS);

  assert.deepEqual(cache.modelCounts, db.modelCounts, "modelCounts mismatch");
  assert.equal(cache.pcCount, db.pcCount, "pcCount mismatch");
  assert.deepEqual(cache.pcItems, db.pcItems, "pcItems mismatch");
  assert.deepEqual(cache.invIndexFiles, db.invIndexFiles, "inventoryIndex.files mismatch");

  for (const key of INVENTORY_KEYS) {
    assert.equal(cache.invFiles.get(key), db.invFiles.get(key), `inventoryFile(${key}) mismatch`);
  }

  for (const model of MODELS) {
    assert.deepEqual(cache.perModel.get(model), db.perModel.get(model), `model parity mismatch: ${model}`);
  }

  console.log(`OK（${MODELS.length} 機種・在庫 JSON ${INVENTORY_KEYS.length} ファイル・PC ${db.pcCount} 件・モデル名 ${db.modelCounts.length} 件が DB と完全一致）`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
