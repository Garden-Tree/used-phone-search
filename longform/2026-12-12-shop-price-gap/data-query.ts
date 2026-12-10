/**
 * 横動画「同じ iPhone でも店でいくら違う？」の数字。読むだけ（DB に書かない）。
 *   npx tsx longform/2026-12-12-shop-price-gap/data-query.ts > longform/2026-12-12-shop-price-gap/data-query.log
 *
 * 在庫（DeviceInventory）は groupBy・count・aggregate と中央値の1行だけ（findMany で全件は取らない）。
 * 店の保証・電池表記は lib/shops.ts（公式の店の案内を確認した値）。
 */
import "dotenv/config";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { medianPrice, modelWhere } from "@/lib/modelInventory";
import { activeShops } from "@/lib/activeShops";
import { SHOPS } from "@/lib/shops";

type Where = Prisma.DeviceInventoryWhereInput;
// 店ごとの差を見る機種と容量（中古で在庫が多い順に3つ）
const TARGETS: [string, number][] = [["iPhone 13", 128], ["iPhone SE (第3世代)", 64], ["iPhone 15", 128]];
const RANKS = ["A", "B"];
const MIN_N = 5; // 店ごとの中央値は在庫5件以上だけ
const jst = (d: Date | null | undefined) => (d ? new Date(d.getTime() + 9 * 3600000).toISOString().replace("T", " ").slice(0, 16) : "-");

async function main() {
  console.log(`集計 ${jst(new Date())} JST`);
  const shops = await activeShops();
  console.log(`店 ${shops.length}`);
  const info = new Map(SHOPS.map((s) => [s.name, s]));

  for (const [model, gb] of TARGETS) {
    const where = await modelWhere(model);
    for (const rank of RANKS) {
      const base: Where = { AND: [where, { storage: gb, conditionRank: rank, isSoldOut: false }] };
      const all = await prisma.deviceInventory.aggregate({ where: base, _count: { _all: true }, _min: { price: true }, _max: { price: true } });
      const n = all._count._all;
      console.log(`\n== ${model} ${gb}GB ランク${rank}: 全${n}件 最安 ${all._min.price} 最高 ${all._max.price} 中央値 ${await medianPrice(base, n)}`);
      const groups = await prisma.deviceInventory.groupBy({ by: ["shopName"], where: base, _count: { _all: true }, _min: { price: true } });
      const rows = [];
      for (const g of groups) {
        const c = g._count._all;
        const w: Where = { AND: [base, { shopName: g.shopName }] };
        const med = c >= MIN_N ? await medianPrice(w, c) : null;
        const b85 = await prisma.deviceInventory.count({ where: { AND: [w, { batteryHealth: { gte: 85 } }] } });
        const bNull = await prisma.deviceInventory.count({ where: { AND: [w, { batteryHealth: null }] } });
        rows.push({ shop: g.shopName, c, min: g._min.price, med, b85, bNull });
      }
      rows.sort((a, b) => (a.med ?? 1e9) - (b.med ?? 1e9));
      for (const r of rows) {
        const s = info.get(r.shop);
        console.log(`${r.shop}\t${r.c}件\t安${r.min}\t中${r.med ?? "-"}\t電池85%以上 ${r.b85}/${r.c}・不明 ${r.bNull}\t${s?.warrantyShort ?? "-"}`);
      }
      const meds = rows.filter((r) => r.med !== null).map((r) => r.med!);
      if (meds.length >= 2) console.log(`店の中央値の差: ${Math.max(...meds) - Math.min(...meds)}円（${meds.length}店）`);
    }
  }
  console.log(`\n== 店の保証・電池表記（lib/shops.ts）`);
  for (const s of SHOPS) console.log(`${s.name}\t${s.warranty}\t${(s as { battery?: string }).battery ?? ""}`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
