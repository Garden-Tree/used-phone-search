/**
 * 横動画「iPhone 13・SE 3・12・11・XR…全機種あと何年使える？」まとめ回のデータ集計。読むだけ（DB に書かない）。
 *   npx tsx longform/2026-12-06-how-long-summary/data-query.ts > longform/2026-12-06-how-long-summary/data-query.log
 */
import "dotenv/config";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { medianPrice, modelWhere } from "@/lib/modelInventory";
import { getModelMarket } from "@/lib/marketStats";
import { activeShops } from "@/lib/activeShops";
import { ALL_CATALOG_MODELS } from "@/lib/catalog";
import { appleRepair, APPLE_REPAIR_CHECKED } from "@/lib/appleRepairPrices";
import { applePrice, applePriceStorages, APPLE_PRICES_CHECKED } from "@/lib/applePrices";
import { specOf } from "@/lib/iphoneSpecs";

type Where = Prisma.DeviceInventoryWhereInput;
const MODELS = [
  "iPhone XR",
  "iPhone XS",
  "iPhone 11",
  "iPhone SE (第2世代)",
  "iPhone 12",
  "iPhone 12 mini",
  "iPhone 12 Pro",
  "iPhone 13",
  "iPhone 13 mini",
  "iPhone 13 Pro",
  "iPhone SE (第3世代)",
  "iPhone 14",
  "iPhone 14 Pro",
  "iPhone 15",
  "iPhone 15 Pro",
  "iPhone 16",
  "iPhone 16e",
  "iPhone 17",
  "iPhone 17e",
];
const jst = (d: Date | null | undefined) => (d ? new Date(d.getTime() + 9 * 3600000).toISOString().replace("T", " ").slice(0, 16) : "-");

async function main() {
  console.log(`集計 ${jst(new Date())} JST`);
  const shops = await activeShops();
  const iphone: Where = { isSoldOut: false, modelName: { startsWith: "iPhone" } };
  const total = await prisma.deviceInventory.aggregate({ where: iphone, _count: { _all: true }, _max: { updatedAt: true } });
  console.log(`店 ${shops.length}・iPhone 在庫 ${total._count._all}・最終更新 ${jst(total._max.updatedAt)} JST`);
  console.log(`修理の確認日 ${APPLE_REPAIR_CHECKED}・新品の確認日 ${APPLE_PRICES_CHECKED}`);

  const market = await getModelMarket(MODELS);
  const bbRows = await prisma.buybackPrice.findMany({
    where: { model: { in: MODELS }, shopName: "にこスマ", gradeLabel: "良品" },
    select: { model: true, storage: true, price: true, updatedAt: true },
    orderBy: [{ model: "asc" }, { storage: "asc" }],
  });
  const bbMap = new Map<string, number>();
  for (const b of bbRows) {
    const k = `${b.model}|${b.storage}`;
    if (!bbMap.has(k) || b.price > bbMap.get(k)!) bbMap.set(k, b.price);
  }

  console.log("\n== 全機種一覧（発売年・チップ・iOS27・中古相場・在庫数・電池交換・にこスマ良品買取・新品）");
  for (const m of MODELS) {
    const r = market.get(m);
    const s = specOf(m);
    const rep = appleRepair(m);
    const st = r?.medianStorage ?? 128;
    const sell = bbMap.get(`${m}|${st}`) ?? bbMap.get(`${m}|64`) ?? bbMap.get(`${m}|128`) ?? null;
    const news = applePriceStorages(m).map((gb) => `${gb}GB:${applePrice(m, gb)}`).join(" ");
    console.log(
      `${m.padEnd(20)} | ${s?.released ?? "-"} ${s?.chip ?? "-"} ${s?.port ?? "-"} | iOS27:${ALL_CATALOG_MODELS.includes(m) ? "○" : "×"} | 相場:${r?.medianPrice ?? "-"}(${st}GB/${r?.count ?? 0}件) | 電池交換:${rep?.battery ?? "-"} 画面:${rep?.screen ?? "-"} | 買取(にこスマ良品):${sell ?? "-"} | 新品:${news || "-"}`
    );
  }

  // 主要旧機種（11・SE2・12・13・SE3・14）の電池85%以上割合
  console.log("\n== 主要機種の電池85%以上割合（在庫最多容量・ジャンク除く）");
  const NOT_JUNK: Where = { conditionRank: { notIn: ["J", "j", "ジャンク"] } };
  for (const m of ["iPhone 11", "iPhone SE (第2世代)", "iPhone 12", "iPhone 13", "iPhone SE (第3世代)", "iPhone 14", "iPhone 15"]) {
    const r = market.get(m);
    const st = r?.medianStorage ?? 128;
    const base: Where = { AND: [await modelWhere(m), { storage: st }, NOT_JUNK] };
    const known = await prisma.deviceInventory.count({ where: { AND: [base, { batteryHealth: { not: null } }] } });
    const g85 = await prisma.deviceInventory.count({ where: { AND: [base, { batteryHealth: { gte: 85 } }] } });
    const pct = known ? Math.round((g85 / known) * 100) : 0;
    console.log(`${m} (${st}GB): 85%以上 ${g85}/${known}件 (${pct}%)`);
  }

  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
