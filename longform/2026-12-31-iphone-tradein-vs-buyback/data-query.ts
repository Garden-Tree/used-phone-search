/**
 * 横動画「iPhoneの下取り vs 買取専門店」の数字集計。読むだけ（DB に書かない）。
 *   $env:NODE_PATH="$PWD\node_modules"; npx tsx --tsconfig .claude/tsconfig.longform.json longform/2026-12-31-iphone-tradein-vs-buyback/data-query.ts > longform/2026-12-31-iphone-tradein-vs-buyback/data-query.log
 */
import "dotenv/config";
import prisma from "@/lib/prisma";
import { getModelMarket } from "@/lib/marketStats";
import { activeShops } from "@/lib/activeShops";

const TARGETS = [
  "iPhone SE (第2世代)",
  "iPhone SE (第3世代)",
  "iPhone 12",
  "iPhone 13",
  "iPhone 13 mini",
  "iPhone 13 Pro",
  "iPhone 14",
  "iPhone 14 Pro",
  "iPhone 15",
  "iPhone 15 Pro",
  "iPhone 16",
  "iPhone 16 Pro",
  "iPhone 16e",
];

const jst = (d: Date | null | undefined) =>
  d ? new Date(d.getTime() + 9 * 3600000).toISOString().replace("T", " ").slice(0, 16) : "-";

async function main() {
  console.log(`集計 ${jst(new Date())} JST`);
  const shops = await activeShops();
  const invTotal = await prisma.deviceInventory.aggregate({
    where: { isSoldOut: false, modelName: { startsWith: "iPhone" } },
    _count: { _all: true },
    _max: { updatedAt: true },
  });
  console.log(`販売中ショップ ${shops.length}店 / iPhone在庫 ${invTotal._count._all}件 / 最終更新 ${jst(invTotal._max.updatedAt)} JST`);

  console.log("\n== 1 買取価格（BuybackPrice・64/128/256GB）");
  const bb = await prisma.buybackPrice.findMany({
    where: { model: { in: TARGETS }, storage: { in: [64, 128, 256] } },
    select: { model: true, storage: true, shopName: true, gradeLabel: true, carrier: true, price: true, updatedAt: true },
    orderBy: [{ model: "asc" }, { storage: "asc" }, { price: "desc" }],
  });
  for (const b of bb) {
    console.log(`${b.model} | ${b.storage}GB | ${b.shopName} | ${b.gradeLabel}${b.carrier ? `(${b.carrier})` : ""} | ${b.price}円 | ${jst(b.updatedAt)}`);
  }

  console.log("\n== 2 中古相場（最多容量の中央値・18店）");
  const market = await getModelMarket(TARGETS);
  for (const m of TARGETS) {
    const r = market.get(m);
    console.log(`${m} | ${r?.medianStorage ?? "-"}GB | 中央値 ${r?.medianPrice ?? "-"}円 | ${r?.count ?? 0}件`);
  }

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
