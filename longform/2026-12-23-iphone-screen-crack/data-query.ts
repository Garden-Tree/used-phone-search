/** 横動画「iPhoneの画面割れ、直す？売って中古に買い替える？」の数字。読むだけ（集計クエリと買取の小さい表のみ・findMany は買取表だけ） */
import "dotenv/config";
import prisma from "@/lib/prisma";
import { getModelMarket } from "@/lib/marketStats";
import { appleRepair } from "@/lib/appleRepairPrices";
const MODELS = ["iPhone SE (第2世代)", "iPhone SE (第3世代)", "iPhone 11", "iPhone 12 mini", "iPhone 12", "iPhone 12 Pro", "iPhone 13 mini", "iPhone 13", "iPhone 13 Pro", "iPhone 14", "iPhone 14 Pro", "iPhone 15", "iPhone 15 Pro", "iPhone 16e", "iPhone 16", "iPhone 16 Pro", "iPhone 17e", "iPhone 17"];
async function main() {
  console.log("集計", new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" }));
  const mk = await getModelMarket(MODELS);
  const bb = await prisma.buybackPrice.findMany({ where: { model: { in: MODELS }, shopName: "にこスマ", grade: { in: ["A", "B", "C"] } }, select: { model: true, storage: true, grade: true, price: true, updatedAt: true } });
  console.log("買取の更新", bb.reduce((d, r) => (r.updatedAt > d ? r.updatedAt : d), new Date(0)).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" }));
  console.log("機種 | 相場(容量/件) 最安 | 画面修理 | にこスマ 良品A / 本体割れB / 機能不良C（同じ容量） | 直す差(A-B-修理) | 割れ売り→中古(相場-B)");
  for (const m of MODELS) {
    const k = mk.get(m); const rp = appleRepair(m);
    if (!k) { console.log(m, "相場なし"); continue; }
    const st = k.medianStorage;
    const g = (gr: string) => bb.find((r) => r.model === m && r.storage === st && r.grade === gr)?.price;
    const A = g("A"), B = g("B"), C = g("C");
    const fix = A != null && B != null && rp ? A - B - rp.screen : null;
    console.log([m.padEnd(16), `${k.medianPrice}(${st}GB/${k.count}) 最安${k.minPrice}`, `画面${rp?.screen ?? "-"} 電池${rp?.battery ?? "-"}`, `A ${A ?? "-"} / B ${B ?? "-"} / C ${C ?? "-"}`, `直す差 ${fix ?? "-"}`, `割れ売り→中古 ${B != null ? k.medianPrice - B : "-"}`].join(" | "));
  }
  console.log("\n== 中古の電池85%以上の割合（在庫最多容量・ジャンク除く・電池の表記あり）");
  for (const m of ["iPhone 12", "iPhone 13", "iPhone 13 mini", "iPhone SE (第3世代)", "iPhone 14"]) {
    const st = mk.get(m)?.medianStorage;
    const base = { modelName: m, isSoldOut: false, NOT: { conditionRank: "J" }, ...(st ? { storage: st } : {}) };
    const known = await prisma.deviceInventory.count({ where: { ...base, batteryHealth: { not: null } } });
    const b85 = await prisma.deviceInventory.count({ where: { ...base, batteryHealth: { gte: 85 } } });
    console.log(`${m} (${st}GB): 85%以上 ${b85}/${known}件 (${Math.round((b85 / known) * 100)}%)`);
  }
  await prisma.$disconnect();
}
main();
