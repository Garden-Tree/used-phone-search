/** 横動画「親に中古iPhoneを買うならどれ？」の数字。読むだけ（集計クエリのみ・findMany なし） */
import "dotenv/config";
import prisma from "@/lib/prisma";
import { getModelMarket } from "@/lib/marketStats";
import { specOf } from "@/lib/iphoneSpecs";
const MODELS = ["iPhone SE (第2世代)", "iPhone SE (第3世代)", "iPhone 11", "iPhone 12", "iPhone 12 mini", "iPhone 13", "iPhone 13 mini", "iPhone 14", "iPhone 14 Plus", "iPhone 15", "iPhone 15 Plus", "iPhone 16", "iPhone 16 Plus", "iPhone 16e", "iPhone 17e"];
const ONE_YEAR = ["にこスマ", "ダイワンテレコム"];
async function main() {
  console.log("集計", new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" }));
  const mk = await getModelMarket(MODELS);
  for (const m of MODELS) {
    const k = mk.get(m); const sp = specOf(m) as any;
    if (!k) { console.log(m, "相場なし"); continue; }
    const st = k.medianStorage ?? undefined;
    const base = { modelName: m, isSoldOut: false, NOT: { conditionRank: "J" }, ...(st ? { storage: st } : {}) };
    const all = await prisma.deviceInventory.count({ where: base });
    const b85 = await prisma.deviceInventory.count({ where: { ...base, batteryHealth: { gte: 85 } } });
    const bKnown = await prisma.deviceInventory.count({ where: { ...base, batteryHealth: { not: null } } });
    const min85 = await prisma.deviceInventory.aggregate({ where: { ...base, batteryHealth: { gte: 85 } }, _min: { price: true } });
    const w1 = await prisma.deviceInventory.groupBy({ by: ["shopName"], where: { ...base, shopName: { in: ONE_YEAR } }, _min: { price: true }, _count: true });
    console.log([m.padEnd(16), sp ? `${sp.release} ${sp.display}inch ${sp.connector} ${sp.auth}` : "-", `相場 ${k.medianPrice}(${st}GB/${k.count}件)`, `最安 ${k.minPrice}`, `電池85%+ ${b85}/${bKnown}(表記あり)/${all}`, `85%+最安 ${min85._min.price ?? "-"}`, `保証1年: ${w1.map((x) => `${x.shopName} ${x._min.price}(${x._count})`).join(" ") || "-"}`].join(" | "));
  }
  await prisma.$disconnect();
}
main();
