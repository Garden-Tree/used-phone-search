/**
 * 横動画「コメントの電池28台を判定」の数字。読むだけ（DB に書かない）。
 *   npx tsx longform/2027-01-04-battery-comments/data-query.ts > longform/2027-01-04-battery-comments/data-query.log
 *
 * 在庫（DeviceInventory）は groupBy・count・aggregate と中央値の1行だけ。買取（BuybackPrice）は iPhone 13 の行だけ（数十行）。
 * 公式の値: iOS 27 対応（lib/catalog.ts）・スペック（lib/iphoneSpecs.ts）・修理（lib/appleRepairPrices.ts）・新品（lib/applePrices.ts）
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
const MAINS = ["iPhone XS", "iPhone 11", "iPhone 11 Pro", "iPhone 12", "iPhone 12 mini", "iPhone 13", "iPhone 13 Pro", "iPhone 13 mini", "iPhone 14", "iPhone SE (第3世代)"];
const PEERS = ["iPhone 8", "iPhone XS", "iPhone 11", "iPhone 11 Pro", "iPhone 12", "iPhone 12 mini", "iPhone 13", "iPhone 13 mini", "iPhone 13 Pro", "iPhone SE (第3世代)", "iPhone 14", "iPhone 14 Pro", "iPhone 15", "iPhone 15 Pro", "iPhone 16", "iPhone 17", "iPhone 17e"];
const NOT_JUNK: Where = { conditionRank: { notIn: ["J", "j", "ジャンク"] } };
const jst = (d: Date | null | undefined) => (d ? new Date(d.getTime() + 9 * 3600000).toISOString().replace("T", " ").slice(0, 16) : "-");

async function stat(where: Where) {
  const a = await prisma.deviceInventory.aggregate({ where, _count: { _all: true }, _min: { price: true } });
  const n = a._count._all;
  return { n, min: a._min.price, median: await medianPrice(where, n) };
}

async function main() {
  console.log(`集計 ${jst(new Date())} JST`);
  const shops = await activeShops();
  const iphone: Where = { isSoldOut: false, modelName: { startsWith: "iPhone" } };
  const total = await prisma.deviceInventory.aggregate({ where: iphone, _count: { _all: true }, _max: { updatedAt: true } });
  console.log(`店 ${shops.length}・iPhone 在庫 ${total._count._all}・最終更新 ${jst(total._max.updatedAt)} JST`);
  console.log(`修理の確認日 ${APPLE_REPAIR_CHECKED}・新品の確認日 ${APPLE_PRICES_CHECKED}`);

  const market = await getModelMarket(PEERS);
  console.log(`\n== 1 機種ごと（相場＝在庫がいちばん多い容量の中央値）・128GB と 256GB の中央値`);
  for (const m of PEERS) {
    const r = market.get(m);
    const s = specOf(m);
    const rep = appleRepair(m);
    const where = await modelWhere(m);
    const by = [];
    for (const gb of [64, 128, 256]) {
      const x = await stat({ AND: [where, { storage: gb }] });
      if (x.n >= 5) by.push(`${gb}GB ${x.n}件 中${x.median} 安${x.min}`);
    }
    const news = applePriceStorages(m).map((gb) => `${gb}GB ${applePrice(m, gb)}`).join(" ");
    console.log(`-- ${m}（${s?.released} ${s?.display}インチ ${s?.chip} ${s?.port} ${s?.auth}）iOS27 ${ALL_CATALOG_MODELS.includes(m) ? "対応" : "非対応"} 相場 ${r?.medianPrice ?? "-"}(${r?.medianStorage ?? "-"}GB) 全${r?.count ?? 0}件 / ${by.join(" / ")} / 電池交換 ${rep?.battery ?? "-"} 画面 ${rep?.screen ?? "-"} / 新品 ${news || "-"}`);
  }

  console.log(`\n== 2 買取（64・128GB）の買取（全店・全グレード）`);
  const bb = await prisma.buybackPrice.findMany({ where: { model: { in: MAINS }, storage: { in: [64, 128] } }, select: { model: true, shopName: true, storage: true, gradeLabel: true, carrier: true, price: true, updatedAt: true }, orderBy: [{ model: "asc" }, { price: "desc" }] });
  for (const b of bb) console.log(`${b.model} ${b.storage}GB ${b.shopName} ${b.gradeLabel}${b.carrier ? `（${b.carrier}）` : ""} ${b.price}円 更新 ${jst(b.updatedAt)}`);

  console.log(`\n== 3 電池85%以上の割合（在庫がいちばん多い容量・電池の数字が分かる在庫・ジャンク除く）`);
  for (const m of PEERS) {
    const gb = market.get(m)?.medianStorage;
    if (!gb) continue;
    const base: Where = { AND: [await modelWhere(m), { storage: gb }, NOT_JUNK] };
    const known = await prisma.deviceInventory.count({ where: { AND: [base, { batteryHealth: { not: null } }] } });
    const good = await stat({ AND: [base, { batteryHealth: { gte: 85 } }] });
    console.log(`${m} ${gb}GB: ${good.n}/${known} (${known ? Math.round((100 * good.n) / known) : 0}%) 85%以上の中央値 ${good.median ?? "-"}`);
  }
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
