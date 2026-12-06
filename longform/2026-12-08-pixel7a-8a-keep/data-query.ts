/**
 * 横動画「Pixel 7a・8a、まだ使う？」の数字。読むだけ（DB に書かない）。
 *   npx tsx longform/2026-12-08-pixel7a-8a-keep/data-query.ts > longform/2026-12-08-pixel7a-8a-keep/data-query.log
 */
import "dotenv/config";
import prisma from "@/lib/prisma";
import { groupMinPrice, medianPrice, modelWhere } from "@/lib/modelInventory";
import { getModelMarket } from "@/lib/marketStats";
import { PIXEL_INFO, PIXEL_MODELS } from "@/lib/pixelCatalog";
import { PIXEL_SPECS } from "@/lib/pixelSpecs";
import { officialPrice } from "@/lib/officialPrices";

const NOW = { y: 2026, m: 12 };
const jst = (d: Date | null | undefined) => (d ? new Date(d.getTime() + 9 * 3600000).toISOString().replace("T", " ").slice(0, 16) : "-");

function endOf(model: string) {
  const { available, updateYears } = PIXEL_INFO[model];
  const [y, m] = available.split("-").map(Number);
  const end = { y: y + updateYears, m };
  return { end: `${end.y}/${end.m}`, months: (end.y - NOW.y) * 12 + end.m - NOW.m, updateYears };
}

async function main() {
  console.log(`集計 ${jst(new Date())} JST`);
  const total = await prisma.deviceInventory.aggregate({ where: { isSoldOut: false, modelName: { startsWith: "Pixel" } }, _count: { _all: true }, _max: { updatedAt: true } });
  const shops = await prisma.deviceInventory.groupBy({ by: ["shopName"], where: { isSoldOut: false, modelName: { startsWith: "Pixel" } }, _count: { _all: true } });
  console.log(`Pixel 在庫 ${total._count._all}・${shops.length}売り場・在庫の最終更新 ${jst(total._max.updatedAt)} JST`);

  const models = PIXEL_MODELS.filter((m) => !/Fold/.test(m));
  const market = await getModelMarket(models);
  console.log("機種 | 画面 | チップ | 保証 | 残り月 | 相場 | 容量 | 件数 | 最安 | 1年あたり | 良品(A/B/S)件数 | 良品最安");
  for (const m of models) {
    const e = endOf(m);
    const mk = market.get(m);
    if (!mk) { console.log(`${m} | 在庫なし`); continue; }
    const where = await modelWhere(m);
    const good = await prisma.deviceInventory.aggregate({
      where: { AND: [where, { storage: mk.medianStorage ?? undefined }, { conditionRank: { in: ["S", "A", "B", "未使用", "美品", "良品"] } }] },
      _count: { _all: true },
      _min: { price: true },
    });
    const yearly = e.months > 0 ? Math.round((mk.medianPrice / e.months) * 12) : null;
    const s = PIXEL_SPECS[m];
    console.log([m, `${s?.display}インチ`, s?.chip, `${e.end}(${e.updateYears}年)`, e.months, mk.medianPrice, `${mk.medianStorage}GB`, mk.count, mk.minPrice, yearly ?? "切れ", good._count._all, good._min.price ?? "-"].join(" | "));
    const rows = (await groupMinPrice(where, "storage")).filter((g) => g.count >= 5);
    for (const g of rows) {
      const med = await medianPrice({ AND: [where, { storage: Number(g.key) }] }, g.count);
      console.log(`    ${g.key}GB 中央値 ${med} 最安 ${g.minPrice} ${g.count}件 新品 ${officialPrice(m, Number(g.key)) ?? "-"}`);
    }
  }
}
main().finally(() => prisma.$disconnect());
