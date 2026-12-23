import { packAltUrl } from "@/lib/geoYahoo";
import { Prisma } from "@prisma/client";
import prisma, { retryRead } from "@/lib/prisma";
import { getModelNameCounts } from "@/lib/modelNames";
import { expandUrl, loadRakutenTail, shortUrlColumns } from "@/lib/urlShorten";
import { readCachedBucketDevices } from "@/lib/buildCache";
import { ALL_DEVICE_PAGE_MODELS, deviceOf, modelToSlug, type Device } from "@/lib/catalog";
import { matchesModel } from "@/lib/modelMatch";

/**
 * 検索ページ用の在庫データ（静的書き出し版）。ビルドのたびに機種ごとの JSON を書き出し（app/data/inventory/[file]/route.ts）、
 * 検索ページはブラウザで読み込んで絞り込む。実行時に DB へ触らないので Neon が起きない。
 *
 * ファイルは「機種ページの機種ごと」（例: iphone-13.json）と、どの機種にも当たらない表記の「種類ごと」（other-iphone.json など）。
 * 機種への振り分けは検索と同じ matchesModel（機種ページの機種名を検索語として、DB の機種名に当てる）
 */

/** ブラウザに渡す1件（配列で持ってファイルを小さくする）。並びは INVENTORY_FIELDS */
export type InventoryRow = [
  modelName: string,
  storage: number,
  color: string,
  conditionRank: string,
  batteryHealth: number | null,
  networkStatus: string | null,
  simUnlocked: 0 | 1,
  carrier: string | null,
  shop: number, // InventoryFile.shops の添字
  price: number,
  url: string,
  // 同じ商品の別の売り場の価格・URL（イオシス公式・エムモバ・ゲオの行だけ。ないときは要素ごと省いてファイルを小さくする）
  altPrice?: number | null,
  altUrl?: string | 1 | null, // 1 = ゲオの Yahoo!店（lib/geoYahoo.ts の unpackAltUrl で url から組み立てる）
  // メモリ(GB)。MacBook の行だけ（storage は SSD の容量）。alt が無い行は null で埋める。iPhone など他の行には付けない（2026-10-15〜）
  memoryGB?: number | null,
];

export type InventoryFile = {
  /** このファイルの機種（other-* は null） */
  model: string | null;
  shops: string[];
  rows: InventoryRow[];
};

export type InventoryIndex = {
  generatedAt: string;
  /** ファイル名（拡張子なし） → 機種名・種類・件数 */
  files: Record<string, { model: string | null; device: Device; count: number }>;
};

const OTHER_PREFIX = "other-";

type RawInventoryRow = {
  modelName: string; storage: number; color: string; conditionRank: string; batteryHealth: number | null;
  networkStatus: string | null; simUnlocked: boolean; carrier: string | null; shopName: string; price: number;
  pc: number; u: string; altPrice: number | null; altUrl: string | null; memoryGB: number | null;
};

// 機種名の先頭で種類を見分ける（DB 版の検索の startsWith と同じく大文字小文字を区別）。どれでもない名前は検索に出さない
const deviceOfName = (name: string): Device | null =>
  name.startsWith("iPhone") ? "iphone" : name.startsWith("iPad") ? "ipad" : name.startsWith("Pixel") ? "pixel" : name.startsWith("Galaxy") ? "galaxy" : name.startsWith("MacBook") || name.startsWith("Mac mini") || name.startsWith("iMac") || name.startsWith("Mac Studio") ? "mac" : name.startsWith("Surface ") ? "surface" : name.startsWith("Xperia") ? "xperia" : name.startsWith("AQUOS") ? "aquos" : name.startsWith("Apple Watch") ? "watch" : name.startsWith("OPPO ") ? "oppo" : name.startsWith("Xiaomi ") ? "xiaomi" : name.startsWith("Samsung Galaxy Watch") ? "galaxy-watch" : name.startsWith("Google Pixel Watch") ? "pixel-watch" : name.startsWith("AirPods") ? "airpods" : name.startsWith("Samsung Galaxy Tab") ? "galaxy-tab" : null;

/** ファイル名（拡張子なし）の一覧。在庫の有無にかかわらず全機種＋種類ごとの other を書き出す（ブラウザ側で 404 を出さないため） */
export function inventoryFileKeys(): string[] {
  return [
    ...ALL_DEVICE_PAGE_MODELS.map(modelToSlug),
    ...(["iphone", "ipad", "pixel", "galaxy", "mac", "surface", "xperia", "aquos", "watch", "oppo", "xiaomi", "galaxy-watch", "pixel-watch", "airpods", "galaxy-tab"] as const).map((d) => `${OTHER_PREFIX}${d}`),
  ];
}

// DB の機種名 → ファイル名。ビルドの各ワーカーで1回だけ作る
let bucketsPromise: Promise<Map<string, string[]>> | null = null;

function buckets(): Promise<Map<string, string[]>> {
  bucketsPromise ??= (async () => {
    const rows = (await getModelNameCounts()).filter((r) => r.live > 0);
    const map = new Map<string, string[]>();
    for (const { modelName } of rows) {
      const page = ALL_DEVICE_PAGE_MODELS.find((m) => matchesModel(m, modelName));
      const device = deviceOfName(modelName);
      if (!page && !device) continue;
      const key = page ? modelToSlug(page) : `${OTHER_PREFIX}${device}`;
      map.set(key, [...(map.get(key) ?? []), modelName]);
    }
    return map;
  })();
  return bucketsPromise;
}

function toInventoryFile(
  model: string | null,
  items: {
    modelName: string; storage: number; color: string; conditionRank: string; batteryHealth: number | null;
    networkStatus: string | null; simUnlocked: boolean; carrier: string | null; shopName: string; price: number;
    url: string; altPrice?: number | null; altUrl?: string | null; memoryGB?: number | null;
  }[],
): InventoryFile {
  const shops = [...new Set(items.map((i) => i.shopName))];
  return {
    model,
    shops,
    rows: items.map((i): InventoryRow => {
      const mem = i.memoryGB ?? null;
      const row: InventoryRow = [
        i.modelName, i.storage, i.color, i.conditionRank, i.batteryHealth, i.networkStatus,
        i.simUnlocked ? 1 : 0, i.carrier, shops.indexOf(i.shopName), i.price, i.url,
      ];
      if (mem !== null) row.push(i.altPrice && i.altUrl ? i.altPrice : null, i.altPrice && i.altUrl ? packAltUrl(i.url, i.altUrl) : null, mem);
      else if (i.altPrice && i.altUrl) row.push(i.altPrice, packAltUrl(i.url, i.altUrl));
      return row;
    }),
  };
}

export async function inventoryFile(key: string): Promise<InventoryFile> {
  const model = key.startsWith(OTHER_PREFIX) ? null : ALL_DEVICE_PAGE_MODELS.find((m) => modelToSlug(m) === key) ?? null;
  const cached = readCachedBucketDevices(key);
  if (cached !== null) return cached.length === 0 ? { model, shops: [], rows: [] } : toInventoryFile(model, cached);

  const names = (await buckets()).get(key) ?? [];
  if (names.length === 0) return { model, shops: [], rows: [] };

  // url は SQL で長い共通の頭・末尾を取って読み、ここで元に戻す（lib/urlShorten.ts。書き出す JSON と url は変わらない）。
  // 読む列は JSON に入れるものだけ。並びは price → id（Prisma の orderBy と同じ）
  await loadRakutenTail((q) => retryRead("rakutenTail", () => prisma.$queryRaw<{ t: string | null }[]>(q)));
  const cols = shortUrlColumns();
  const items = await retryRead("findMany", () =>
    prisma.$queryRaw<RawInventoryRow[]>`
      SELECT "modelName", storage, color, "conditionRank", "batteryHealth", "networkStatus", "simUnlocked", carrier, "shopName", price,
        ${cols}, "altPrice", "altUrl", "memoryGB"
      FROM "DeviceInventory"
      WHERE "modelName" IN (${Prisma.join(names)}) AND NOT "isSoldOut"
      ORDER BY price ASC, id ASC`,
  ).then((rows) => rows.map(({ pc, u, ...rest }) => ({ ...rest, url: expandUrl(pc, u) })));
  return toInventoryFile(model, items);
}

export async function inventoryIndex(): Promise<InventoryIndex> {
  const map = await buckets();
  const countOf = new Map((await getModelNameCounts()).map((c) => [c.modelName, c.live]));
  const files: InventoryIndex["files"] = {};
  for (const key of inventoryFileKeys()) {
    const other = key.startsWith(OTHER_PREFIX);
    const model = other ? null : ALL_DEVICE_PAGE_MODELS.find((m) => modelToSlug(m) === key)!;
    files[key] = {
      model,
      device: other ? (key.slice(OTHER_PREFIX.length) as Device) : deviceOf(model!),
      count: (map.get(key) ?? []).reduce((n, name) => n + (countOf.get(name) ?? 0), 0),
    };
  }
  return { generatedAt: new Date().toISOString(), files };
}
