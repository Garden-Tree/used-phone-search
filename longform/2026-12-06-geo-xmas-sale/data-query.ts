/**
 * ショート「ゲオのクリスマスセール、本当に安い？」の数字。読むだけ（DB に書かない）。
 *   npx tsx longform/2026-12-06-geo-xmas-sale/data-query.ts > longform/2026-12-06-geo-xmas-sale/data-query.log
 *
 * セール価格はゲオの発表（PR TIMES 2026-12-04・中古スマホ 今年最後の大売出し 12/12〜12/31）。
 * 在庫は groupBy・count・aggregate と中央値の1行だけ（findMany で全件取得しない）。
 */
import "dotenv/config";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { groupMinPrice, medianPrice, modelWhere } from "@/lib/modelInventory";
import { findShop, YEAR_WARRANTY_SHOPS } from "@/lib/shops";

type Where = Prisma.DeviceInventoryWhereInput;
const NOT_JUNK: Where = { conditionRank: { notIn: ["J", "j", "ジャンク"] } };
const MIN = 5;
const GEO = "ゲオモバイル（楽天市場店）";
const jst = (d: Date | null | undefined) =>
  d ? new Date(d.getTime() + 9 * 3600000).toISOString().replace("T", " ").slice(0, 16) : "-";

const ITEMS = [
  { model: "iPhone 15", storage: 128, sale: 76780 },
  { model: "iPhone 13", storage: 128, sale: 40480 },
  { model: "iPad (第8世代)", storage: 32, sale: 21780 },
  { model: "Apple Watch SE 3", storage: 40, sale: 29480 },
];

async function stat(where: Where) {
  const a = await prisma.deviceInventory.aggregate({ where, _count: { _all: true }, _min: { price: true } });
  const n = a._count._all;
  return { n, min: a._min.price, median: n >= MIN ? await medianPrice(where, n) : null };
}
const fmt = (s: { n: number; min: number | null; median: number | null }) =>
  `${s.n}件 中${s.median ?? "-"} 安${s.min ?? "-"}`;

async function main() {
  const latest = await prisma.deviceInventory.aggregate({ where: { isSoldOut: false }, _max: { updatedAt: true } });
  console.log(`集計 ${jst(new Date())} JST / 最終更新 ${jst(latest._max.updatedAt)} JST`);
  const yearNames = YEAR_WARRANTY_SHOPS.map((s) => s.name);
  console.log(`保証1年店: ${yearNames.join("・")}`);

  for (const it of ITEMS) {
    const base = await modelWhere(it.model);
    const at: Where = { AND: [base, { storage: it.storage }, NOT_JUNK] };
    const all = await stat(at);
    const below = await prisma.deviceInventory.count({ where: { AND: [at, { price: { lte: it.sale } }] } });
    const shops = await groupMinPrice(at, "shopName");
    console.log(`\n== ${it.model} ${it.storage} / ゲオのセール ${it.sale}円`);
    console.log(`  非ジャンク ${fmt(all)} / ${shops.length}売り場 / セール価格以下 ${below}件`);
    if (all.median) console.log(`  セールと中央値の差 ${all.median - it.sale}円`);

    const b85 = await stat({ AND: [at, { batteryHealth: { gte: 85 } }] });
    const b85below = await prisma.deviceInventory.count({ where: { AND: [at, { batteryHealth: { gte: 85 } }, { price: { lte: it.sale } }] } });
    const yr = await stat({ AND: [at, { shopName: { in: yearNames } }] });
    const yrBelow = await prisma.deviceInventory.count({ where: { AND: [at, { shopName: { in: yearNames } }, { price: { lte: it.sale } }] } });
    const yr85 = await stat({ AND: [at, { shopName: { in: yearNames } }, { batteryHealth: { gte: 85 } }] });
    const geo = await stat({ AND: [at, { shopName: GEO }] });
    console.log(`  電池85%以上 ${fmt(b85)} / うちセール以下 ${b85below}件`);
    console.log(`  保証1年店 ${fmt(yr)} / うちセール以下 ${yrBelow}件 / 保証1年＋電池85%以上 ${fmt(yr85)}`);
    console.log(`  ゲオ楽天市場店 ${fmt(geo)}`);

    const ranks = await groupMinPrice({ AND: [base, { storage: it.storage }] }, "conditionRank");
    console.log("  [状態ランク]");
    for (const r of ranks.sort((a, b) => b.count - a.count).slice(0, 10)) {
      const med = r.count >= MIN ? await medianPrice({ AND: [base, { storage: it.storage }, { conditionRank: r.key }] }, r.count) : null;
      console.log(`    ${r.key}: ${r.count}件 中${med ?? "-"} 安${r.minPrice}`);
    }
    const geoRanks = await groupMinPrice({ AND: [base, { storage: it.storage }, { shopName: GEO }] }, "conditionRank");
    console.log(`  [ゲオ楽天のランク] ${geoRanks.map((r) => `${r.key}:${r.count}件 安${r.minPrice}`).join(" / ")}`);
    console.log("  [店別の最安（安い順）]");
    for (const s of [...shops].sort((a, b) => a.minPrice - b.minPrice).slice(0, 8)) {
      const info = findShop(s.key);
      console.log(`    ${s.key}: ${s.count}件 安${s.minPrice} (電池:${info?.battery ?? "?"} 保証:${info?.warrantyShort ?? "?"})`);
    }
  }
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
