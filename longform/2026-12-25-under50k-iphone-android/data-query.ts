/**
 * 横動画「5万円以下の中古スマホ、iPhoneとAndroidどっちが長く使える？5台勝ち抜き戦」のデータ集計。読むだけ（DB に書かない・全件取得しない）。
 *   npx tsx --tsconfig .claude/tsconfig.longform.json longform/2026-12-25-under50k-iphone-android/data-query.ts > longform/2026-12-25-under50k-iphone-android/data-query.log
 */
import "dotenv/config";
import prisma from "@/lib/prisma";
import { getModelMarket } from "@/lib/marketStats";
import { activeShops } from "@/lib/activeShops";
import { PIXEL_MODELS, PIXEL_INFO, updateUntil } from "@/lib/pixelCatalog";
import { GALAXY_MODELS, GALAXY_RELEASED } from "@/lib/galaxyCatalog";
import { XPERIA_MODELS } from "@/lib/xperiaCatalog";
import { AQUOS_MODELS } from "@/lib/aquosCatalog";
import { OPPO_MODELS } from "@/lib/oppoCatalog";
import { XIAOMI_MODELS } from "@/lib/xiaomiCatalog";
import { androidInfoOf } from "@/lib/androidInfo";
import { specOf } from "@/lib/iphoneSpecs";
import { appleRepair } from "@/lib/appleRepairPrices";

const IPHONES = ["iPhone 11", "iPhone SE (第2世代)", "iPhone 12", "iPhone 12 mini", "iPhone 12 Pro", "iPhone 13", "iPhone 13 mini", "iPhone 13 Pro", "iPhone SE (第3世代)", "iPhone 14"];
const LIMIT = 55000;
const jst = (d: Date) => new Date(d.getTime() + 9 * 3600000).toISOString().replace("T", " ").slice(0, 16);

async function battery(m: string, st: number | null) {
  const base = { modelName: m, isSoldOut: false, NOT: { conditionRank: "J" }, ...(st ? { storage: st } : {}) };
  const known = await prisma.deviceInventory.count({ where: { ...base, batteryHealth: { not: null } } });
  const b85 = await prisma.deviceInventory.count({ where: { ...base, batteryHealth: { gte: 85 } } });
  return known ? `${b85}/${known} (${Math.round((b85 / known) * 100)}%)` : "-";
}

async function main() {
  console.log(`集計 ${jst(new Date())} JST・店 ${(await activeShops()).length}・上限 ${LIMIT}円`);
  console.log("\n== iPhone（相場=最多容量の中央値）\n機種 | 件数 | 相場 | 容量 | 最安 | 発売 | チップ | 画面 | 電池交換 | 電池85%以上");
  const im = await getModelMarket(IPHONES);
  for (const m of IPHONES) {
    const r = im.get(m);
    if (!r) continue;
    const s = specOf(m);
    console.log(`${m} | ${r.count} | ${r.medianPrice} | ${r.medianStorage} | ${r.minPrice} | ${s?.released ?? "-"} | ${s?.chip ?? "-"} | ${(s as { display?: unknown })?.display ?? "-"} | ${appleRepair(m)?.battery ?? "-"} | ${await battery(m, r.medianStorage)}`);
  }
  const groups: [string, string[]][] = [
    ["Pixel", PIXEL_MODELS], ["Galaxy", GALAXY_MODELS], ["Xperia", XPERIA_MODELS],
    ["AQUOS", AQUOS_MODELS], ["OPPO", OPPO_MODELS], ["Xiaomi", XIAOMI_MODELS],
  ];
  console.log(`\n== Android（相場 ${LIMIT}円以下・在庫20件以上）\n機種 | 件数 | 相場 | 容量 | 最安 | 発売 | 更新の期限・方針 | 電池85%以上`);
  for (const [brand, models] of groups) {
    const market = await getModelMarket(models);
    for (const [m, r] of [...market].sort((a, b) => b[1].count - a[1].count)) {
      if (r.medianPrice > LIMIT || r.count < 20) continue;
      const info = androidInfoOf(m);
      const released = brand === "Pixel" ? PIXEL_INFO[m]?.available : brand === "Galaxy" ? GALAXY_RELEASED[m] : info?.released;
      const support = brand === "Pixel" ? `保証 ${updateUntil(m)} まで` : [info?.securityUntil && `セキュリティ ${info.securityUntil}`, info?.osPolicy && `OS ${info.osPolicy}`].filter(Boolean).join("・") || "-";
      console.log(`${m} | ${r.count} | ${r.medianPrice} | ${r.medianStorage ?? "-"} | ${r.minPrice} | ${released ?? "-"} | ${support} | ${await battery(m, r.medianStorage)}`);
    }
  }
  await prisma.$disconnect();
}
main();
