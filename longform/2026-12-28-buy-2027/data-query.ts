/**
 * 横動画「2027年、中古iPhoneは待つと下がる？」のデータ集計。読むだけ（DB に書かない・全件取得しない）。
 *   NODE_PATH="$PWD/node_modules" npx tsx --tsconfig .claude/tsconfig.longform.json longform/2026-12-28-buy-2027/data-query.ts > longform/2026-12-28-buy-2027/data-query.log
 * 相場＝今の在庫がいちばん多い容量の中央値。値動きは同じ容量の PriceSnapshot（10/1 から）。
 */
import "dotenv/config";
import prisma from "@/lib/prisma";
import { getModelMarket } from "@/lib/marketStats";
import { activeShops } from "@/lib/activeShops";
import { modelToSlug } from "@/lib/catalog";
import { applePrice } from "@/lib/applePrices";
import { appleRepair } from "@/lib/appleRepairPrices";
import { specOf } from "@/lib/iphoneSpecs";
import { modelWhere } from "@/lib/modelInventory";
import { NOT_JUNK } from "@/lib/budgetStats";

const MODELS = ["iPhone 11", "iPhone SE (第2世代)", "iPhone SE (第3世代)", "iPhone 12 mini", "iPhone 12", "iPhone 13 mini", "iPhone 13", "iPhone 13 Pro", "iPhone 14", "iPhone 14 Pro", "iPhone 15", "iPhone 15 Pro", "iPhone 15 Pro Max", "iPhone 16e", "iPhone 16", "iPhone 16 Pro", "iPhone 16 Pro Max", "iPhone 17e", "iPhone 17", "iPhone Air", "iPhone 17 Pro", "iPhone 17 Pro Max", "iPhone 18 Pro", "iPhone 18 Pro Max"];
const DAYS = ["2026-10-01", "2026-10-15", "2026-11-01", "2026-11-15", "2026-12-01", "2026-12-15", "2026-12-23"];
const jst = (d: Date) => new Date(d.getTime() + 9 * 3600000).toISOString().replace("T", " ").slice(0, 16);

async function main() {
  const shops = await activeShops();
  const total = await prisma.deviceInventory.count({ where: { isSoldOut: false, modelName: { startsWith: "iPhone" } } });
  console.log(`集計 ${jst(new Date())} JST・店 ${shops.length}・iPhone 在庫 ${total}`);
  console.log(["機種", "容量", "相場(今)", "在庫", ...DAYS.map((d) => d.slice(5)), "10/1→今", "%", "85%以上", "新品", "電池交換", "発売", "チップ"].join(" | "));
  const market = await getModelMarket(MODELS);
  for (const m of MODELS) {
    const r = market.get(m);
    if (!r || r.medianStorage == null) { console.log(m, "相場なし"); continue; }
    const st = r.medianStorage;
    const snaps = await prisma.priceSnapshot.findMany({ where: { modelSlug: modelToSlug(m), storage: st, date: { in: DAYS.map((d) => new Date(d)) } }, select: { date: true, medianPrice: true, count: true } });
    const by = new Map(snaps.map((s) => [s.date.toISOString().slice(0, 10), s]));
    const base = { AND: [await modelWhere(m), { storage: st }, NOT_JUNK] }; // modelWhere＝表記ゆれ（SE の書き方など）も含める
    const known = await prisma.deviceInventory.count({ where: { AND: [base, { batteryHealth: { not: null } }] } });
    const b85 = await prisma.deviceInventory.count({ where: { AND: [base, { batteryHealth: { gte: 85 } }] } });
    const first = by.get(DAYS[0])?.medianPrice;
    const s = specOf(m);
    console.log([m, st, r.medianPrice, r.count, ...DAYS.map((d) => (by.get(d) ? `${by.get(d)!.medianPrice}(${by.get(d)!.count})` : "-")), first ? r.medianPrice - first : "-", first ? ((r.medianPrice / first - 1) * 100).toFixed(1) : "-", known ? `${b85}/${known}(${Math.round((b85 / known) * 100)}%)` : "-", applePrice(m, st) ?? "-", appleRepair(m)?.battery ?? "-", s?.released ?? "-", s?.chip ?? "-"].join(" | "));
  }
  await prisma.$disconnect();
}
main();
