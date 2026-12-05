/**
 * 横動画「iPad（第9世代）、まだ使う？」の数字。読むだけ（DB に書かない）。
 *   npx tsx longform/2026-12-07-ipad9-keep/data-query.ts > longform/2026-12-07-ipad9-keep/data-query.log
 *
 * 在庫（DeviceInventory）は groupBy・count・aggregate と中央値の1行だけ（findMany で全件取得しない）。
 * 公式の値: iPadOS 27 対応・基本仕様（lib/ipadSpecs.ts）、Pencil（lib/ipadPencil.ts）、
 *   バッテリー修理料金（support.apple.com/ja-jp/ipad/repair）、iPad（A16）新品価格（apple.com/jp/shop/buy-ipad/ipad）
 */
import "dotenv/config";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { groupMinPrice, medianPrice, modelWhere, primaryMedian } from "@/lib/modelInventory";
import { activeShops } from "@/lib/activeShops";
import { findShop, IPAD_SHOPS, YEAR_WARRANTY_SHOPS } from "@/lib/shops";
import { IPAD_MODELS } from "@/lib/ipadCatalog";
import { IPAD_SPECS, IPADOS27_MODELS } from "@/lib/ipadSpecs";
import { pencilsFor, pencilNeedsAdapter } from "@/lib/ipadPencil";

type Where = Prisma.DeviceInventoryWhereInput;

const MAIN = "iPad (第9世代)";
const PEERS = [
  "iPad (第8世代)",
  "iPad (第9世代)",
  "iPad (第10世代)",
  "iPad (A16)",
  "iPad Air (第4世代)",
  "iPad Air (第5世代)",
  "iPad Air 11インチ (M2)",
  "iPad mini (第6世代)",
  "iPad mini (A17 Pro)",
];
const NOT_JUNK: Where = { conditionRank: { notIn: ["J", "j", "ジャンク"] } };
const MIN = 5;
const jst = (d: Date | null | undefined) =>
  d ? new Date(d.getTime() + 9 * 3600000).toISOString().replace("T", " ").slice(0, 16) : "-";

async function stat(where: Where) {
  const a = await prisma.deviceInventory.aggregate({
    where,
    _count: { _all: true },
    _min: { price: true },
  });
  const n = a._count._all;
  return { n, min: a._min.price, median: n >= MIN ? await medianPrice(where, n) : null };
}

async function main() {
  console.log(`集計 ${jst(new Date())} JST`);
  const shops = await activeShops(IPAD_SHOPS);
  const ipadLatest = await prisma.deviceInventory.aggregate({
    where: { isSoldOut: false, modelName: { startsWith: "iPad" } },
    _count: { _all: true },
    _max: { updatedAt: true },
  });
  console.log(
    `有効iPad店(config) ${shops.length}店 / iPad全在庫 ${ipadLatest._count._all}件 / 最終更新 ${jst(ipadLatest._max.updatedAt)} JST`,
  );

  let catalogTotal = 0;
  const rawShops = new Set<string>();
  for (const model of IPAD_MODELS) {
    const where = await modelWhere(model);
    for (const s of await groupMinPrice(where, "shopName")) {
      catalogTotal += s.count;
      rawShops.add(s.key);
    }
  }
  const parentShops = new Set(
    [...rawShops].map((n) => {
      const shop = findShop(n);
      return shop?.alias ?? shop?.name ?? n;
    }),
  );
  console.log(
    `カタログ掲載iPad ${catalogTotal}件・${rawShops.size}売り場・${parentShops.size}店（${[...parentShops].join("・")}）`,
  );

  console.log("\n== 1 機種ごと（相場＝在庫がいちばん多い容量の中央値・容量別）");
  for (const m of PEERS) {
    const where = await modelWhere(m);
    const byStorage = await groupMinPrice(where, "storage");
    const byShop = await groupMinPrice(where, "shopName");
    const total = byStorage.reduce((a, r) => a + r.count, 0);
    const primary = await primaryMedian(where, byStorage);
    const spec = IPAD_SPECS[m];
    const pencil = pencilsFor(m).join("・") + (pencilNeedsAdapter(m) ? "（第1世代はアダプタ）" : "");

    const byLines: string[] = [];
    for (const r of [...byStorage].sort((a, b) => Number(a.key) - Number(b.key))) {
      const gb = Number(r.key);
      const st = await stat({ AND: [where, { storage: gb }] });
      byLines.push(`${gb}GB ${st.n}件 中${st.median ?? `(${MIN}件未満)`} 安${st.min}`);
    }

    const noJunkPrimary = primary ? await stat({ AND: [where, { storage: primary.storage }, NOT_JUNK] }) : null;
    console.log(
      `\n-- ${m}（${spec?.released} ${spec?.display}インチ ${spec?.chip} ${spec?.port} ${spec?.auth}）iPadOS27 ${IPADOS27_MODELS.has(m) ? "対応" : "非対応"} / Pencil: ${pencil}`,
    );
    console.log(
      `   全${total}件（${byShop.length}売り場） / 相場 ${primary?.price ?? "-"}(${primary?.storage ?? "-"}GB ${primary?.count ?? 0}件, 非ジャンク中${noJunkPrimary?.median ?? "-"})`,
    );
    console.log(`   容量別: ${byLines.join(" / ")}`);

    // 電池表記あり・1年保証店の在庫（相場容量・全容量）
    const withBattery = await prisma.deviceInventory.count({
      where: { AND: [where, NOT_JUNK, { batteryHealth: { not: null } }] },
    });
    const b85 = await prisma.deviceInventory.count({
      where: { AND: [where, NOT_JUNK, { batteryHealth: { gte: 85 } }] },
    });
    const yearNames = YEAR_WARRANTY_SHOPS.map((s) => s.name);
    const yearCount = await prisma.deviceInventory.count({
      where: { AND: [where, NOT_JUNK, { shopName: { in: yearNames } }] },
    });
    console.log(
      `   電池・保証(非ジャンク): 電池表記あり ${withBattery}件 / 85%以上 ${b85}件 / 保証1年店(${yearNames.join("・")}) ${yearCount}件`,
    );
  }

  console.log(`\n== 2 ${MAIN}（第9世代）と 第8世代の詳細`);
  for (const target of ["iPad (第9世代)", "iPad (第8世代)"]) {
    const where = await modelWhere(target);
    const byStorage = await groupMinPrice(where, "storage");
    const primary = await primaryMedian(where, byStorage);
    if (!primary) continue;
    console.log(`\n▼ ${target}（相場容量 ${primary.storage}GB・${primary.count}件・中央値 ${primary.price}円）`);

    const atPrimary: Where = { AND: [where, { storage: primary.storage }, NOT_JUNK] };
    console.log("  [電池の分布（ジャンク除く）]");
    for (const [name, w] of [
      ["90%以上", { batteryHealth: { gte: 90 } }],
      ["85〜89%", { batteryHealth: { gte: 85, lte: 89 } }],
      ["80〜84%", { batteryHealth: { gte: 80, lte: 84 } }],
      ["80%未満", { batteryHealth: { lt: 80 } }],
      ["不明", { batteryHealth: null }],
    ] as [string, Where][]) {
      const x = await stat({ AND: [atPrimary, w] });
      console.log(`    ${name}: ${x.n}件 中${x.median ?? "-"} 安${x.min ?? "-"}`);
    }

    const shopBat = await prisma.deviceInventory.groupBy({
      by: ["shopName"],
      where: { AND: [atPrimary, { batteryHealth: { not: null } }] },
      _count: { _all: true },
      _min: { batteryHealth: true },
      _max: { batteryHealth: true },
    });
    console.log("  [電池表記のある店（ジャンク除く）]");
    for (const sb of shopBat) {
      console.log(`    ${sb.shopName}: ${sb._count._all}件 (${sb._min.batteryHealth}〜${sb._max.batteryHealth}%)`);
    }

    const carriers = await prisma.deviceInventory.groupBy({
      by: ["carrier"],
      where: atPrimary,
      _count: { _all: true },
      _min: { price: true },
    });
    console.log("  [Wi-Fi / Cellular（carrier列・ジャンク除く）]");
    for (const c of carriers) {
      const med = c._count._all >= MIN ? await medianPrice({ AND: [atPrimary, { carrier: c.carrier }] }, c._count._all) : null;
      console.log(`    ${c.carrier ?? "不明"}: ${c._count._all}件 中${med ?? "-"} 安${c._min.price}`);
    }

    const ranks = await groupMinPrice({ AND: [where, { storage: primary.storage }] }, "conditionRank");
    console.log("  [状態ランク]");
    for (const r of ranks) {
      const med = r.count >= MIN ? await medianPrice({ AND: [where, { storage: primary.storage }, { conditionRank: r.key }] }, r.count) : null;
      console.log(`    ${r.key}: ${r.count}件 中${med ?? "-"} 安${r.minPrice}`);
    }

    const shopsPrimary = await groupMinPrice(atPrimary, "shopName");
    console.log("  [店別在庫（ジャンク除く）]");
    for (const sp of shopsPrimary.sort((a, b) => b.count - a.count)) {
      const sInfo = findShop(sp.key);
      console.log(`    ${sp.key}: ${sp.count}件 安${sp.minPrice} (電池:${sInfo?.battery ?? "?"} 保証:${sInfo?.warrantyShort ?? "?"})`);
    }
  }

  console.log("\n== 3 買い替え候補（第10世代・A16・Air 第4/第5/M2・mini 第6世代）のジャンク除く主要容量＋電池85%以上＋保証1年店");
  for (const m of ["iPad (第10世代)", "iPad (A16)", "iPad Air (第4世代)", "iPad Air (第5世代)", "iPad Air 11インチ (M2)", "iPad mini (第6世代)"]) {
    const where = await modelWhere(m);
    const byStorage = await groupMinPrice(where, "storage");
    const primary = await primaryMedian(where, byStorage);
    if (!primary) continue;
    const atPrimary: Where = { AND: [where, { storage: primary.storage }, NOT_JUNK] };
    const noJunkAll = await stat(atPrimary);
    const b85 = await stat({ AND: [atPrimary, { batteryHealth: { gte: 85 } }] });
    const yearNames = YEAR_WARRANTY_SHOPS.map((s) => s.name);
    const yr = await stat({ AND: [atPrimary, { shopName: { in: yearNames } }] });
    console.log(
      `-- ${m} (${primary.storage}GB): 非ジャンク ${noJunkAll.n}件 中${noJunkAll.median} 安${noJunkAll.min} / 電池85%以上 ${b85.n}件 中${b85.median ?? "-"} / 保証1年店 ${yr.n}件 中${yr.median ?? "-"}`,
    );
  }

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
