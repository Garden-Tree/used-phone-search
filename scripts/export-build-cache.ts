/**
 * 静的サイトビルド用のローカルキャッシュ（.next-cache/ または BUILD_CACHE_DIR）を Neon から一括生成する。
 *   npx tsx scripts/export-build-cache.ts
 * ビルドワーカーが同じテーブルを何度も読む代わりに、4つのコンパクトなクエリだけで全在庫・PC・価格推移を書き出す。
 */
import "dotenv/config";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Prisma } from "@prisma/client";
import prisma, { retryRead } from "@/lib/prisma";
import { ALL_DEVICE_PAGE_MODELS, modelToSlug, type Device } from "@/lib/catalog";
import { matchesModel } from "@/lib/modelMatch";
import { expandUrl, loadRakutenTail, shortUrlColumns } from "@/lib/urlShorten";
import type { PcItem } from "@/lib/pcInventory";
import { jstToday, type PriceHistory } from "@/lib/priceHistory";
import type { BuildCacheManifest, CachedBucketFile, CachedDeviceTuple } from "@/lib/buildCache";

const OTHER_PREFIX = "other-";

// lib/searchData.ts と同一の機種名→種類判定
const deviceOfName = (name: string): Device | null =>
  name.startsWith("iPhone")
    ? "iphone"
    : name.startsWith("iPad")
      ? "ipad"
      : name.startsWith("Pixel")
        ? "pixel"
        : name.startsWith("Galaxy")
          ? "galaxy"
          : name.startsWith("MacBook") || name.startsWith("Mac mini") || name.startsWith("iMac") || name.startsWith("Mac Studio")
            ? "mac"
            : name.startsWith("Surface ")
              ? "surface"
              : name.startsWith("Xperia")
                ? "xperia"
                : name.startsWith("AQUOS")
                  ? "aquos"
                  : name.startsWith("Apple Watch")
                    ? "watch"
                    : name.startsWith("OPPO ")
                      ? "oppo"
                      : name.startsWith("Xiaomi ")
                        ? "xiaomi"
                        : name.startsWith("Samsung Galaxy Watch")
                          ? "galaxy-watch"
                          : name.startsWith("Google Pixel Watch")
                            ? "pixel-watch"
                            : name.startsWith("AirPods")
                              ? "airpods"
                              : name.startsWith("Samsung Galaxy Tab")
                                ? "galaxy-tab"
                                : null;

function bucketForModelName(modelName: string): string {
  const page = ALL_DEVICE_PAGE_MODELS.find((m) => matchesModel(m, modelName));
  if (page) return modelToSlug(page);
  const device = deviceOfName(modelName);
  return device ? `${OTHER_PREFIX}${device}` : `${OTHER_PREFIX}misc`;
}

type Q1ModelRow = { modelName: string; count: number; live: number; lastUpdated: Date | null };
type Q2Row = {
  mi: number;
  mfi: number;
  storage: number;
  color: string;
  conditionRank: string;
  batteryHealth: number | null;
  networkStatus: string | null;
  simUnlocked: boolean;
  carrier: string | null;
  si: number;
  price: number;
  pc: number;
  u: string;
  altPrice: number | null;
  apc: number;
  au: string | null;
  memoryGB: number | null;
};
type Q3PcRow = Omit<PcItem, "url"> & { pc: number; u: string };
type Q4HistoryRow = { date: string; modelSlug: string; storage: number; minPrice: number; medianPrice: number; count: number };

class BucketBuilder {
  private readonly shopMap = new Map<string, number>();
  private readonly mfgMap = new Map<string, number>();
  private readonly modelMap = new Map<string, number>();
  readonly shops: string[] = [];
  readonly manufacturers: string[] = [];
  readonly models: string[] = [];
  readonly rows: CachedDeviceTuple[] = [];

  private index(map: Map<string, number>, arr: string[], val: string): number {
    const existing = map.get(val);
    if (existing !== undefined) return existing;
    const idx = arr.length;
    arr.push(val);
    map.set(val, idx);
    return idx;
  }

  push(
    seq: number,
    modelName: string,
    manufacturer: string,
    shopName: string,
    r: Q2Row,
    url: string,
    altUrl: string | null,
  ): void {
    const modelIdx = this.index(this.modelMap, this.models, modelName);
    const mfgIdx = this.index(this.mfgMap, this.manufacturers, manufacturer);
    const shopIdx = this.index(this.shopMap, this.shops, shopName);
    this.rows.push([
      seq,
      modelIdx,
      mfgIdx,
      r.storage,
      r.color,
      r.conditionRank,
      r.batteryHealth,
      r.networkStatus,
      r.simUnlocked ? 1 : 0,
      r.carrier,
      shopIdx,
      r.price,
      url,
      r.altPrice,
      altUrl,
      r.memoryGB,
    ]);
  }

  toFile(): CachedBucketFile {
    return {
      shops: this.shops,
      manufacturers: this.manufacturers,
      models: this.models,
      rows: this.rows,
    };
  }
}

function wireBytes(data: unknown): number {
  return Buffer.byteLength(JSON.stringify(data), "utf8");
}

async function main() {
  const startedAt = Date.now();
  const outDir = process.env.BUILD_CACHE_DIR?.trim() || ".next-cache";

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(join(outDir, "buckets"), { recursive: true });
  mkdirSync(join(outDir, "price-history"), { recursive: true });

  // Q1: modelCounts + 辞書用 DISTINCT + 楽天 URL 末尾
  const [modelCounts, shopRows, mfgRows] = await Promise.all([
    retryRead("findMany", () =>
      prisma.$queryRaw<Q1ModelRow[]>`
        SELECT "modelName", count(*)::int AS count, (count(*) FILTER (WHERE NOT "isSoldOut"))::int AS live,
               MAX("updatedAt") FILTER (WHERE NOT "isSoldOut") AS "lastUpdated"
        FROM "DeviceInventory"
        GROUP BY "modelName"
        ORDER BY "modelName"`,
    ),
    retryRead("findMany", () =>
      prisma.$queryRaw<{ shopName: string }[]>`
        SELECT DISTINCT "shopName" FROM "DeviceInventory" WHERE NOT "isSoldOut" ORDER BY 1`,
    ),
    retryRead("findMany", () =>
      prisma.$queryRaw<{ manufacturer: string }[]>`
        SELECT DISTINCT manufacturer FROM "DeviceInventory" WHERE NOT "isSoldOut" ORDER BY 1`,
    ),
    loadRakutenTail((q) => retryRead("findMany", () => prisma.$queryRaw<{ t: string | null }[]>(q))),
  ]);
  const q1Bytes = wireBytes(modelCounts) + wireBytes(shopRows) + wireBytes(mfgRows);

  const liveModels = modelCounts.filter((r) => r.live > 0).map((r) => r.modelName);
  const liveShops = shopRows.map((r) => r.shopName);
  const liveMfgs = mfgRows.map((r) => r.manufacturer);

  const modelNameToBucket: Record<string, string> = {};
  for (const { modelName } of modelCounts) {
    modelNameToBucket[modelName] = bucketForModelName(modelName);
  }

  // Q2: 販売中の DeviceInventory 全件（辞書 ID + URL 短縮）
  let q2Rows: Q2Row[] = [];
  let q2Bytes = 0;
  if (liveModels.length > 0 && liveShops.length > 0 && liveMfgs.length > 0) {
    const modelValues = Prisma.join(liveModels.map((name, i) => Prisma.sql`(${i}::int, ${name}::text)`));
    const mfgValues = Prisma.join(liveMfgs.map((name, i) => Prisma.sql`(${i}::int, ${name}::text)`));
    const shopValues = Prisma.join(liveShops.map((name, i) => Prisma.sql`(${i}::int, ${name}::text)`));
    const urlCols = shortUrlColumns(undefined, "url", "pc", "u");
    const altUrlCols = shortUrlColumns(undefined, "altUrl", "apc", "au");

    q2Rows = await retryRead("findMany", () =>
      prisma.$queryRaw<Q2Row[]>`
        WITH
          m(i, name) AS (VALUES ${modelValues}),
          mf(i, name) AS (VALUES ${mfgValues}),
          s(i, name) AS (VALUES ${shopValues})
        SELECT
          m.i AS mi, mf.i AS mfi, d.storage, d.color, d."conditionRank",
          d."batteryHealth", d."networkStatus", d."simUnlocked", d.carrier,
          s.i AS si, d.price, ${urlCols}, d."altPrice", ${altUrlCols}, d."memoryGB"
        FROM "DeviceInventory" d
        JOIN m ON m.name = d."modelName"
        JOIN mf ON mf.name = d.manufacturer
        JOIN s ON s.name = d."shopName"
        WHERE NOT d."isSoldOut"
        ORDER BY d.price ASC, d.id ASC`,
    );
    q2Bytes = wireBytes(q2Rows);
  }

  const buckets = new Map<string, BucketBuilder>();
  for (let seq = 0; seq < q2Rows.length; seq++) {
    const r = q2Rows[seq];
    const modelName = liveModels[r.mi];
    const manufacturer = liveMfgs[r.mfi];
    const shopName = liveShops[r.si];
    const bucketKey = modelNameToBucket[modelName] ?? bucketForModelName(modelName);
    let builder = buckets.get(bucketKey);
    if (!builder) {
      builder = new BucketBuilder();
      buckets.set(bucketKey, builder);
    }
    builder.push(
      seq,
      modelName,
      manufacturer,
      shopName,
      r,
      expandUrl(r.pc, r.u),
      expandUrl(r.apc, r.au),
    );
  }
  for (const [key, builder] of buckets) {
    writeFileSync(join(outDir, "buckets", `${key}.json`), JSON.stringify(builder.toFile()));
  }

  // Q3: 販売中の PcInventory 全件
  const pcUrlCols = shortUrlColumns();
  const rawPc = await retryRead("findMany", () =>
    prisma.$queryRaw<Q3PcRow[]>`
      SELECT "shopName", "formFactor", maker, "productName", cpu, "cpuFamily", "cpuGen",
             win11, "memoryGB", "storageGB", "storageType", gpu, "screenInch",
             "conditionRank", "rankLabel", stock, price, ${pcUrlCols}
      FROM "PcInventory"
      WHERE NOT "isSoldOut"
      ORDER BY price ASC`,
  );
  const q3Bytes = wireBytes(rawPc);
  const pcItems: PcItem[] = rawPc.map(({ pc, u, productName, ...rest }) => ({
    ...rest,
    productName: productName.replace(/^(\S+)\s+\1(?=\s)/i, "$1"),
    url: expandUrl(pc, u),
  }));
  writeFileSync(join(outDir, "pc-items.json"), JSON.stringify(pcItems));

  // Q4: PriceSnapshot（直近 180 日分）
  const since = jstToday();
  since.setUTCDate(since.getUTCDate() - 180);
  const sinceIso = since.toISOString().slice(0, 10);
  const rawHistory = await retryRead("findMany", () =>
    prisma.$queryRaw<Q4HistoryRow[]>`
      SELECT to_char(date, 'YYYY-MM-DD') AS date, "modelSlug", storage, "minPrice", "medianPrice", count
      FROM "PriceSnapshot"
      WHERE date >= ${sinceIso}::date
      ORDER BY date ASC`,
  );
  const q4Bytes = wireBytes(rawHistory);
  const bySlug = new Map<string, PriceHistory>();
  for (const r of rawHistory) {
    let hist = bySlug.get(r.modelSlug);
    if (!hist) {
      hist = {};
      bySlug.set(r.modelSlug, hist);
    }
    (hist[r.storage] ??= []).push({
      date: r.date,
      minPrice: r.minPrice,
      medianPrice: r.medianPrice,
      count: r.count,
    });
  }
  const priceHistorySlugs = [...bySlug.keys()].sort();
  for (const slug of priceHistorySlugs) {
    writeFileSync(join(outDir, "price-history", `${slug}.json`), JSON.stringify(bySlug.get(slug)));
  }

  // manifest.json は最後に書く
  const manifest: BuildCacheManifest = {
    generatedAt: new Date().toISOString(),
    modelCounts: modelCounts.map((r) => ({
      modelName: r.modelName,
      count: r.count,
      live: r.live,
      lastUpdated: r.lastUpdated ? new Date(r.lastUpdated).toISOString() : null,
    })),
    modelNameToBucket,
    priceHistorySlugs,
  };
  writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest));

  const totalBytes = q1Bytes + q2Bytes + q3Bytes + q4Bytes;
  const elapsedMs = Date.now() - startedAt;
  const fmtKb = (b: number) => `${(b / 1024).toFixed(1)} KB`;
  console.log(
    `Build cache exported to ${outDir} in ${elapsedMs}ms\n` +
      `  Q1 modelCounts (${modelCounts.length} models, ${liveShops.length} shops, ${liveMfgs.length} mfgs): ${fmtKb(q1Bytes)}\n` +
      `  Q2 DeviceInventory (${q2Rows.length} rows, ${buckets.size} buckets): ${fmtKb(q2Bytes)}\n` +
      `  Q3 PcInventory (${pcItems.length} rows): ${fmtKb(q3Bytes)}\n` +
      `  Q4 PriceSnapshot (${rawHistory.length} rows, ${priceHistorySlugs.length} slugs): ${fmtKb(q4Bytes)}\n` +
      `  Total wire JSON: ${(totalBytes / 1048576).toFixed(2)} MB`,
  );
}

main()
  .catch((error) => {
    console.error("Failed to export build cache:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
