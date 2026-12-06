import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Device } from "@/app/components/DeviceCard";
import { matchesModel } from "@/lib/modelMatch";
import type { ModelNameCount } from "@/lib/modelNames";
import type { PcItem } from "@/lib/pcInventory";
import type { PriceHistory } from "@/lib/priceHistory";

/**
 * scripts/export-build-cache.ts が書き出したローカルキャッシュの読み取り（純 fs・DB 非依存）。
 * Next.js のビルドワーカーが何度も Neon を叩く代わりに、最初に1回だけ一括エクスポートした JSON を読む。
 * BUILD_CACHE_DIR が未設定、または manifest.json が無い場合は null を返し、呼び出し側が DB へフォールバックする。
 */

export type CachedModelCount = {
  modelName: string;
  count: number;
  live: number;
  lastUpdated: string | null;
};

export type CachedDeviceTuple = [
  seq: number,
  modelIdx: number,
  mfgIdx: number,
  storage: number,
  color: string,
  conditionRank: string,
  batteryHealth: number | null,
  networkStatus: string | null,
  simUnlocked: 0 | 1,
  carrier: string | null,
  shopIdx: number,
  price: number,
  url: string,
  altPrice: number | null,
  altUrl: string | null,
  memoryGB: number | null,
];

export type CachedBucketFile = {
  shops: string[];
  manufacturers: string[];
  models: string[];
  rows: CachedDeviceTuple[];
};

export type BuildCacheManifest = {
  generatedAt: string;
  modelCounts: CachedModelCount[];
  modelNameToBucket: Record<string, string>;
  priceHistorySlugs: string[];
};

const mem = new Map<string, unknown>();

/** テスト用：メモリキャッシュを空にする */
export function clearBuildCacheMemory(): void {
  mem.clear();
}

/** BUILD_CACHE_DIR が有効で manifest.json が存在する場合のみディレクトリパスを返す */
export function getBuildCacheDir(): string | null {
  const dir = process.env.BUILD_CACHE_DIR?.trim();
  if (!dir) return null;
  return existsSync(join(dir, "manifest.json")) ? dir : null;
}

function readJson<T>(dir: string, relPath: string): T | null {
  const key = `${dir}:${relPath}`;
  if (mem.has(key)) return mem.get(key) as T | null;
  const fullPath = join(dir, relPath);
  if (!existsSync(fullPath)) {
    mem.set(key, null);
    return null;
  }
  const parsed = JSON.parse(readFileSync(fullPath, "utf8")) as T;
  mem.set(key, parsed);
  return parsed;
}

function readManifest(dir: string): BuildCacheManifest | null {
  return readJson<BuildCacheManifest>(dir, "manifest.json");
}

function hydrateDevice(bucket: CachedBucketFile, row: CachedDeviceTuple): Device {
  const [
    seq, modelIdx, mfgIdx, storage, color, conditionRank,
    batteryHealth, networkStatus, simUnlocked, carrier, shopIdx,
    price, url, altPrice, altUrl, memoryGB,
  ] = row;
  return {
    id: `c${seq}`,
    manufacturer: bucket.manufacturers[mfgIdx] ?? "",
    modelName: bucket.models[modelIdx] ?? "",
    storage,
    color,
    conditionRank,
    batteryHealth,
    networkStatus,
    simUnlocked: simUnlocked === 1,
    carrier,
    shopName: bucket.shops[shopIdx] ?? "",
    price,
    url,
    isSoldOut: false,
    altPrice,
    altUrl,
    memoryGB,
  };
}

/** キャッシュされたモデル別件数の一覧（キャッシュ無効なら null） */
export function readCachedModelCounts(): ModelNameCount[] | null {
  const dir = getBuildCacheDir();
  if (!dir) return null;
  const manifest = readManifest(dir);
  if (!manifest) return null;
  return manifest.modelCounts.map(({ modelName, count, live }) => ({ modelName, count, live }));
}

/** バケット（例: iphone-15, other-iphone）の全販売中在庫を復元して返す */
export function readCachedBucketDevices(key: string): Device[] | null {
  const dir = getBuildCacheDir();
  if (!dir) return null;
  const bucket = readJson<CachedBucketFile>(dir, `buckets/${key}.json`);
  if (!bucket) return [];
  return bucket.rows.map((row) => hydrateDevice(bucket, row));
}

/**
 * 1モデル分の販売中在庫と最終更新日時を返す（resolveModelNames([model]) と同一の matchesModel 照合）。
 * 複数バケットにまたがる場合も seq 昇順（= SQL の price ASC, id ASC 順）を保つ
 */
export function readCachedModelDevices(model: string): { devices: Device[]; lastUpdated: Date | null } | null {
  const dir = getBuildCacheDir();
  if (!dir) return null;
  const manifest = readManifest(dir);
  if (!manifest) return null;

  const matched = manifest.modelCounts.filter((r) => matchesModel(model, r.modelName));
  if (matched.length === 0) return { devices: [], lastUpdated: null };

  let lastUpdated: Date | null = null;
  const matchedNames = new Set<string>();
  const bucketKeys = new Set<string>();

  for (const r of matched) {
    matchedNames.add(r.modelName);
    if (r.lastUpdated) {
      const d = new Date(r.lastUpdated);
      if (!lastUpdated || d > lastUpdated) lastUpdated = d;
    }
    if (r.live > 0) {
      const bucketKey = manifest.modelNameToBucket[r.modelName];
      if (bucketKey) bucketKeys.add(bucketKey);
    }
  }

  if (bucketKeys.size === 0) return { devices: [], lastUpdated };

  const collected: { seq: number; device: Device }[] = [];
  for (const bucketKey of bucketKeys) {
    const bucket = readJson<CachedBucketFile>(dir, `buckets/${bucketKey}.json`);
    if (!bucket) continue;
    const allowedIndices = new Set<number>();
    bucket.models.forEach((name, idx) => {
      if (matchedNames.has(name)) allowedIndices.add(idx);
    });
    if (allowedIndices.size === 0) continue;
    for (const row of bucket.rows) {
      if (allowedIndices.has(row[1])) {
        collected.push({ seq: row[0], device: hydrateDevice(bucket, row) });
      }
    }
  }

  if (bucketKeys.size > 1) {
    collected.sort((a, b) => a.seq - b.seq);
  }
  return { devices: collected.map((c) => c.device), lastUpdated };
}

/** 中古パソコンの販売中在庫を返す（キャッシュ無効なら null） */
export function readCachedPcItems(): PcItem[] | null {
  const dir = getBuildCacheDir();
  if (!dir) return null;
  return readJson<PcItem[]>(dir, "pc-items.json");
}

function jstToday(now = new Date()): Date {
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return new Date(Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate()));
}

/** 1モデルの価格推移を返す（180日以内。キャッシュ無効なら null） */
export function readCachedPriceHistory(modelSlug: string, days = 180): PriceHistory | null {
  const dir = getBuildCacheDir();
  if (!dir) return null;
  if (days > 180) return null;
  const manifest = readManifest(dir);
  if (!manifest) return null;
  if (!manifest.priceHistorySlugs.includes(modelSlug)) return {};

  const raw = readJson<PriceHistory>(dir, `price-history/${modelSlug}.json`);
  if (!raw) return {};

  const since = jstToday();
  since.setUTCDate(since.getUTCDate() - days);
  const sinceIso = since.toISOString().slice(0, 10);

  const out: PriceHistory = {};
  for (const [storageKey, points] of Object.entries(raw)) {
    const filtered = points.filter((p) => p.date >= sinceIso);
    if (filtered.length > 0) out[Number(storageKey)] = filtered;
  }
  return out;
}
