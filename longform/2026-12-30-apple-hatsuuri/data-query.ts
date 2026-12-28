/**
 * 横動画「Appleの初売りと中古、どっちが安い？」のデータ集計。読むだけ（DB に書かない・全件取得しない）。
 *   NODE_PATH="$PWD/node_modules" npx tsx --tsconfig .claude/tsconfig.longform.json longform/2026-12-30-apple-hatsuuri/data-query.ts > longform/2026-12-30-apple-hatsuuri/data-query.log
 * 機種×容量ごとに、全体・状態別・電池別の件数と中央値を出す（ジャンク除く）。
 */
import "dotenv/config";
import prisma from "@/lib/prisma";
import { modelWhere } from "@/lib/modelInventory";
import { NOT_JUNK } from "@/lib/budgetStats";
import { applePrice } from "@/lib/applePrices";

const TARGETS: [string, number][] = [["iPhone 17e", 256], ["iPhone 17", 256], ["iPhone 16", 128], ["iPhone 16", 256], ["iPhone 16 Plus", 128], ["iPhone 16e", 128], ["iPhone Air", 256], ["iPhone 17 Pro", 256], ["iPhone 18 Pro", 256], ["iPhone 15", 128], ["iPhone 15 Pro", 256]];

async function stat(where: object) {
  const count = await prisma.deviceInventory.count({ where });
  if (!count) return "0件";
  const pick = async (skip: number) => (await prisma.deviceInventory.findFirst({ where, orderBy: { price: "asc" }, skip, select: { price: true } }))!.price;
  const mid = Math.floor((count - 1) / 2);
  const med = count % 2 ? await pick(mid) : Math.round(((await pick(mid)) + (await pick(mid + 1))) / 2);
  return `中央 ${med} / 最安 ${await pick(0)} (${count}件)`;
}

async function main() {
  console.log("集計", new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 16), "JST");
  for (const [m, st] of TARGETS) {
    const base = [await modelWhere(m), { storage: st }, NOT_JUNK];
    const nw = applePrice(m, st);
    console.log(`\n## ${m} ${st}GB 新品 ${nw ?? "-"}`);
    console.log("全体", await stat({ AND: base }));
    for (const g of ["S", "A", "B", "C"]) console.log(`状態${g}`, await stat({ AND: [...base, { conditionRank: g }] }));
    console.log("電池85+", await stat({ AND: [...base, { batteryHealth: { gte: 85 } }] }), "| 電池95+", await stat({ AND: [...base, { batteryHealth: { gte: 95 } }] }));
    if (nw) for (const card of [0, 8000, 12000, 16000]) console.log(`新品−${card} = ${nw - card} より安い中古`, await prisma.deviceInventory.count({ where: { AND: [...base, { price: { lt: nw - card } }] } }), "件");
  }
  await prisma.$disconnect();
}
main();
