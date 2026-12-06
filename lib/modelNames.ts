import prisma, { retryRead } from "@/lib/prisma";
import { readCachedModelCounts } from "@/lib/buildCache";

/**
 * modelName ごとの件数の表（約350行）を、プロセスごとに1回だけ DB から読む。
 * 同時に呼ばれても同じ Promise を返す（以前は同時呼び出しのたびに groupBy が走り、書き出し1回で380回以上・4〜6MB 読んでいた。12/1）。
 * 数分で作り直す（開発サーバー用。書き出しは1プロセス数分なので実質1回）。読めなかったときは覚えず、次の呼び出しでやり直す
 */
export type ModelNameCount = {
  modelName: string;
  /** 売り切れを含む全件 */
  count: number;
  /** 販売中（isSoldOut = false）の件数 */
  live: number;
};

const TTL_MS = 5 * 60 * 1000;
let cached: { promise: Promise<ModelNameCount[]>; expiresAt: number } | null = null;

export function getModelNameCounts(): Promise<ModelNameCount[]> {
  const cachedCounts = readCachedModelCounts();
  if (cachedCounts) return Promise.resolve(cachedCounts);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;
  const promise = retryRead("groupBy", () =>
    prisma.$queryRaw<ModelNameCount[]>`
      SELECT "modelName", count(*)::int AS count, (count(*) FILTER (WHERE NOT "isSoldOut"))::int AS live
      FROM "DeviceInventory" GROUP BY "modelName" ORDER BY "modelName"`,
  );
  const entry = { promise, expiresAt: Date.now() + TTL_MS };
  cached = entry;
  promise.catch(() => { if (cached === entry) cached = null; });
  return promise;
}
