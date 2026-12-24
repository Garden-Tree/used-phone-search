/**
 * ゲオモバイル（楽天市場店）の行に、同じ1台の Yahoo!ショッピング店の価格・URL を添える（altPrice・altUrl。2026-12-23〜）。
 *   npx tsx scripts/link-geo-yahoo.ts <geoshopping-prices.json.gz>
 * Yahoo!店のほうが安い1台は、価格・URL を Yahoo!店にして楽天を添える側に回す（並び順・最安値・相場も安いほうで計算される。同額なら楽天のまま）。
 * 商品番号（1台ごと）が同じ行だけ。Yahoo!店にない行・ファイルがない回は何も添えない（楽天だけの表示に戻る）。
 * 番号の取り違えに備え、価格が半額未満・2倍超の組は結び付けない。DB から行は読まない（Neon の転送量）
 */
import "dotenv/config";
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import prisma from "@/lib/prisma";
import { geoYahooUrl } from "@/lib/geoYahoo";
import { RAKUTEN_GEO_SHOP } from "@/lib/rakutenGeo";

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("使い方: npx tsx scripts/link-geo-yahoo.ts <geoshopping-prices.json.gz>");
  const prices: [string, number][] = existsSync(file) ? JSON.parse(gunzipSync(readFileSync(file)).toString("utf8")).prices : [];
  const [head, tail] = geoYahooUrl("|").split("|");
  const [reset, linked] = await prisma.$transaction(async (tx) => {
    // 前回の結び付けを戻す（楽天の取り込みが見送られた回は、前回の行がそのまま残っているため）
    const swappedBack = await tx.$executeRaw`UPDATE "DeviceInventory" SET price = "altPrice", url = "altUrl", "altPrice" = NULL, "altUrl" = NULL
      WHERE "shopName" = ${RAKUTEN_GEO_SHOP} AND left(url, ${head.length}::int) = ${head}::text AND "altPrice" IS NOT NULL AND "altUrl" IS NOT NULL`;
    const reset = swappedBack + await tx.$executeRaw`UPDATE "DeviceInventory" SET "altPrice" = NULL, "altUrl" = NULL WHERE "shopName" = ${RAKUTEN_GEO_SHOP} AND "altPrice" IS NOT NULL`;
    // 番号は両方とも先に1回ずつ計算してから結合する（行ごとに相手を全部なめると2万件どうしで遅い）
    const linked = prices.length === 0 ? 0 : await tx.$executeRaw`
      WITH m AS MATERIALIZED (
        SELECT DISTINCT ON (sku) sku, price FROM unnest(${prices.map((p) => p[0])}::text[], ${prices.map((p) => p[1])}::int[]) AS t(sku, price) ORDER BY sku, price
      ), o AS MATERIALIZED (
        SELECT id, price, substring(url from '/geo-mobile/([0-9]+)/') AS sku FROM "DeviceInventory"
        WHERE "shopName" = ${RAKUTEN_GEO_SHOP} AND NOT "isSoldOut"
      ), x AS MATERIALIZED (
        SELECT o.id, m.sku, m.price FROM o JOIN m ON m.sku = o.sku
        WHERE m.price * 2 >= o.price AND m.price <= o.price * 2
      )
      UPDATE "DeviceInventory" d SET
        price = least(d.price, x.price),
        url = CASE WHEN x.price < d.price THEN ${head}::text || x.sku || ${tail}::text ELSE d.url END,
        "altPrice" = greatest(d.price, x.price),
        "altUrl" = CASE WHEN x.price < d.price THEN d.url ELSE ${head}::text || x.sku || ${tail}::text END
      FROM x WHERE d.id = x.id`;
    return [reset, linked];
    // 待っている間に Neon が休止していることがあるので、開始も長めに待つ（標準の2秒では P2028 で失敗した・12/24）
  }, { maxWait: 20_000, timeout: 120_000 });
  console.log(`ゲオ Yahoo!店: 価格 ${prices.length} 件・結び付け ${linked} 件（前回分の取り消し ${reset} 件）`);
  if (prices.length === 0) console.log("::warning::ゲオ Yahoo!店の価格が取れていない（今回は楽天市場店だけの表示）");
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
