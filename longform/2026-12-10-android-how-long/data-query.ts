/**
 * 横動画「Android あと何年使える？」のデータ集計。読むだけ（DB に書かない・全件取得しない）。
 *   npx tsx longform/2026-12-10-android-how-long/data-query.ts > longform/2026-12-10-android-how-long/data-query.log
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

const jst = (d: Date) => new Date(d.getTime() + 9 * 3600000).toISOString().replace("T", " ").slice(0, 16);

async function main() {
  console.log(`集計 ${jst(new Date())} JST・店 ${(await activeShops()).length}`);
  const groups: [string, string[]][] = [
    ["Pixel", PIXEL_MODELS], ["Galaxy", GALAXY_MODELS], ["Xperia", XPERIA_MODELS],
    ["AQUOS", AQUOS_MODELS], ["OPPO", OPPO_MODELS], ["Xiaomi", XIAOMI_MODELS],
  ];
  for (const [brand, models] of groups) {
    const market = await getModelMarket(models);
    const total = [...market.values()].reduce((s, r) => s + r.count, 0);
    console.log(`\n== ${brand}（在庫 ${total}件・在庫の多い順）\n機種 | 件数 | 相場(最多容量の中央値) | 容量 | 発売 | 更新の期限・方針`);
    for (const [m, r] of [...market].sort((a, b) => b[1].count - a[1].count)) {
      const info = androidInfoOf(m);
      const released = brand === "Pixel" ? PIXEL_INFO[m]?.available : brand === "Galaxy" ? GALAXY_RELEASED[m] : info?.released;
      const support = brand === "Pixel" ? `保証 ${updateUntil(m)} まで` : [info?.securityUntil && `セキュリティ ${info.securityUntil}`, info?.osPolicy && `OS ${info.osPolicy}`].filter(Boolean).join("・") || "-";
      console.log(`${m} | ${r.count} | ${r.medianPrice} | ${r.medianStorage ?? "-"} | ${released ?? "-"} | ${support}`);
    }
  }
  await prisma.$disconnect();
}
main();
