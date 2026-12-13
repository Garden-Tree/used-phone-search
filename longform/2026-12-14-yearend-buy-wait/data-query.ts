/**
 * 横動画「年末に買う？初売りまで待つ？」の数字。読むだけ（PriceSnapshot の数日分と、相場の容量だけ）。
 *   scripts/ にコピーして npx tsx で実行（D: のジャンクション上だと dotenv が見つからない）
 * 相場＝いまの在庫がいちばん多い容量の中央値（getModelMarket）。同じ容量の PriceSnapshot を日付ごとに並べる。
 */
import "dotenv/config";
import prisma from "@/lib/prisma";
import { getModelMarket } from "@/lib/marketStats";
import { modelToSlug } from "@/lib/catalog";
import { applePrice } from "@/lib/applePrices";

const MODELS = ["iPhone SE (第3世代)", "iPhone 12", "iPhone 13", "iPhone 13 mini", "iPhone 13 Pro", "iPhone 14", "iPhone 14 Pro", "iPhone 15", "iPhone 15 Pro", "iPhone 15 Pro Max", "iPhone 16", "iPhone 16e", "iPhone 16 Pro", "iPhone 16 Pro Max", "iPhone 17", "iPhone Air", "iPhone 17 Pro", "iPhone 17 Pro Max", "iPhone 11", "iPhone SE (第2世代)"];
const DAYS = ["2026-10-15", "2026-11-01", "2026-11-15", "2026-11-27", "2026-12-01", "2026-12-07", "2026-12-11", "2026-12-13"];

async function main() {
  const latest = await prisma.priceSnapshot.aggregate({ _max: { date: true } });
  console.log("最新の記録日", latest._max.date?.toISOString().slice(0, 10));
  console.log(["機種", "容量", ...DAYS.map((d) => d.slice(5)), "10/15→今", "11/1→今", "12/1→今", "件数(今)"].join("\t"));
  const counts: string[] = [];
  const markets = await getModelMarket(MODELS);
  for (const m of MODELS) {
    const mk0 = markets.get(m);
    if (!mk0 || mk0.medianStorage == null) { console.log(m, "相場なし"); continue; }
    const mk = { storage: mk0.medianStorage, median: mk0.medianPrice };
    const slug = modelToSlug(m);
    const rows = await prisma.priceSnapshot.findMany({
      where: { modelSlug: slug, storage: mk.storage, date: { in: DAYS.map((d) => new Date(d)) } },
      select: { date: true, medianPrice: true, count: true },
    });
    const by = new Map(rows.map((r) => [r.date.toISOString().slice(0, 10), r]));
    const v = DAYS.map((d) => by.get(d)?.medianPrice ?? null);
    const now = v[v.length - 1];
    const diff = (i: number) => (v[i] != null && now != null ? now - v[i]! : "");
    console.log([m, `${mk.storage}GB`, ...v.map((x) => x ?? "-"), diff(0), diff(1), diff(4), by.get(DAYS[DAYS.length - 1])?.count ?? "-"].join("\t"));
    counts.push(`${m} ${mk.storage}GB 件数 ` + DAYS.map((d) => `${d.slice(5)}:${by.get(d)?.count ?? "-"}`).join(" ") + ` / 新品 ${applePrice(m, mk.storage) ?? "-"}`);
  }
  console.log("\n" + counts.join("\n"));
  await prisma.$disconnect();
}
main();
