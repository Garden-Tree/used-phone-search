/**
 * 検索 JSON の url の短縮（lib/urlShorten.ts）の回帰テスト（npm run test:url-shorten。違いがあれば exit 1）
 * 「短縮 → 展開」で元の url と1文字も変わらないことを確かめる（リンク先が変わるとアフィリエイトが壊れる）。
 *   - 楽天の店ごとの頭（店名コード・12/5〜）: lib/rakutenShops.ts の全店で、末尾あり・なし・クエリつき
 *   - Yahoo!ショッピングの店ごとの頭（lib/yahooShops.ts の全店）・PCショップの頭・nullable altUrl・shortUrlColumns SQL 生成
 *   - 今までの規則（楽天共通・Yahoo 共通・にこスマ・エムコム・Amazon）と、どれにも当たらない url（pc = 0 のまま返る）
 * 楽天の末尾（/?rafcid=…）は本物を書かない（楽天アプリの ID を含むため）。テスト用の値を loadRakutenTail に渡す。
 * DB には触らない（SQL 側は shortenUrl が同じ規則を JS で当てたもの）。
 */
import { RAKUTEN_SHOPS } from "@/lib/rakutenShops";
import { YAHOO_SHOPS } from "@/lib/yahooShops";
import { GEO_YAHOO_SELLER, geoYahooSku, geoYahooUrl, packAltUrl, unpackAltUrl } from "@/lib/geoYahoo";
import { expandUrl, loadRakutenTail, shortUrlColumns, shortenUrl } from "@/lib/urlShorten";

let fail = 0;
const ng = (msg: string) => {
  fail++;
  console.log("NG: " + msg);
};

const TAIL = "/?rafcid=wsc_i_is_0000000000000000-test";

async function main() {
  await loadRakutenTail(async () => [{ t: TAIL }]);

  const shopCodes = Object.keys(RAKUTEN_SHOPS);
  if (shopCodes.length < 10) ng(`楽天の店が ${shopCodes.length} 店しかない`);

  const yahooCodes = Object.keys(YAHOO_SHOPS);
  if (yahooCodes.length < 7) ng(`Yahoo の店が ${yahooCodes.length} 店しかない`);

  // [url, 短くなるべき文字数（頭＋末尾。0 は短縮なし）]
  const cases: [string, number][] = [];
  for (const code of shopCodes) {
    const head = `https://item.rakuten.co.jp/${code}/`;
    cases.push([`${head}4589000123456${TAIL}`, head.length + TAIL.length]); // 末尾あり（ほぼ全部の楽天の行）
    cases.push([`${head}r-12345-abc/`, head.length]); // 末尾なし
    cases.push([`${head}item_01/?variantId=2`, head.length]); // 別のクエリ
    cases.push([`${head}${TAIL.slice(1)}`, "https://item.rakuten.co.jp/".length + TAIL.length]); // 店の頭の / と末尾の / が重なる → 店の規則は長さが足りず、楽天共通＋末尾で短くなる
    cases.push([`${head}%E4%B8%AD%E5%8F%A4${TAIL}`, head.length + TAIL.length]); // 日本語をエンコードした商品コード
    cases.push([`https://item.rakuten.co.jp/${code}`, "https://item.rakuten.co.jp/".length]); // 店の / がない → 楽天共通の頭
  }
  for (const code of yahooCodes) {
    const head = `https://store.shopping.yahoo.co.jp/${code}/`;
    cases.push([`${head}item-123.html`, head.length]);
    cases.push([`https://store.shopping.yahoo.co.jp/${code}x/item.html`, "https://store.shopping.yahoo.co.jp/".length]); // 前方一致だけでは店別規則に当てない
  }
  cases.push(
    [`https://item.rakuten.co.jp/other-shop/abc${TAIL}`, "https://item.rakuten.co.jp/".length + TAIL.length], // 一覧にない店
    ["https://item.rakuten.co.jp/other-shop/abc/", "https://item.rakuten.co.jp/".length],
    ["https://item.rakuten.co.jp/geo-mobilex/abc/", "https://item.rakuten.co.jp/".length], // 店名の前方一致は店の頭に当てない
    ["https://store.shopping.yahoo.co.jp/shop/item.html", "https://store.shopping.yahoo.co.jp/".length],
    ["https://www.nicosuma.com/products/12345", "https://www.nicosuma.com/products/".length],
    ["https://ec.emcom.site/products/abc", "https://ec.emcom.site/products/".length],
    ["https://www.amazon.co.jp/dp/B0ABCDEFGH", "https://www.amazon.co.jp/dp/".length],
    ["https://www.qualit.jp/shop/g/g12345/", "https://www.qualit.jp/".length],
    ["https://www.pcwrap.com/item/12345", "https://www.pcwrap.com/".length],
    ["https://pcnext.shop/products/12345", "https://pcnext.shop/".length],
    ["https://www.be-stock.com/12345.html", "https://www.be-stock.com/".length],
    ["https://iosys.co.jp/items/smartphone/iphone/12345", 0], // 公式サイト（短縮なし）
    ["http://item.rakuten.co.jp/janpara/x/", 0], // http は当たらない
    ["", 0],
  );

  for (const [url, cut] of cases) {
    const { pc, u } = shortenUrl(url);
    const back = expandUrl(pc, u);
    if (back !== url) ng(`展開が元と違う: ${url} → (${pc}, ${u}) → ${back}`);
    if (url.length - u.length !== cut) ng(`短くなった文字数 ${url.length - u.length}（期待 ${cut}）: ${url}`);
    if ((pc === 0) !== (cut === 0)) ng(`コード ${pc}: ${url}`);
  }

  // 店ごと＋末尾ありのコードは表の先頭（1〜店の数。pc は文字で届くので小さいほど短い）
  for (const code of shopCodes) {
    const { pc } = shortenUrl(`https://item.rakuten.co.jp/${code}/x${TAIL}`);
    if (pc < 1 || pc > shopCodes.length) ng(`${code} のコードが ${pc}`);
  }

  // 短縮していない url（pc = 0）と表にないコードは、そのまま返す（今までの形の url も壊さない）
  for (const url of ["https://item.rakuten.co.jp/janpara/abc/", "https://example.com/a"]) {
    if (expandUrl(0, url) !== url) ng(`pc=0 で url が変わる: ${url}`);
    if (expandUrl(999, url) !== url) ng(`表にないコードで url が変わる: ${url}`);
  }

  // ゲオの Yahoo!店（楽天の行に添える altUrl。2026-12-23〜）
  const geoRow = `https://item.rakuten.co.jp/geo-mobile/2301800101514${TAIL}`;
  const geoAlt = geoYahooUrl("2301800101514");
  if (geoAlt !== "https://store.shopping.yahoo.co.jp/geoshopping/2301800101514.html") ng(`ゲオ Yahoo!店の URL: ${geoAlt}`);
  if (geoAlt.length - shortenUrl(geoAlt).u.length !== `https://store.shopping.yahoo.co.jp/${GEO_YAHOO_SELLER}/`.length) ng("ゲオ Yahoo!店の URL が短くならない");
  if (packAltUrl(geoRow, geoAlt) !== 1) ng("ゲオの altUrl が 1 にならない");
  for (const [url, alt] of [
    [geoRow, geoAlt],
    [geoRow, geoYahooUrl("2399999999999")], // 番号が違えば縮めない
    ["https://ec.emcom.site/products/abc", "https://store.shopping.yahoo.co.jp/mcom2022/a.html"],
  ]) if (unpackAltUrl(url, packAltUrl(url, alt)) !== alt) ng(`altUrl が元に戻らない: ${alt}`);
  if (unpackAltUrl(geoRow, undefined) !== null) ng("altUrl なしが null でない");
  if (geoYahooSku(geoAlt, undefined) !== "2301800101514" || geoYahooSku(undefined, "geoshopping_2301800101514") !== "2301800101514" || geoYahooSku("https://example.com/", "x") !== null) ng("geoYahooSku");

  // nullable な altUrl の扱い
  const nullShort = shortenUrl(null);
  if (nullShort.pc !== 0 || nullShort.u !== null) ng(`shortenUrl(null) が不正: ${JSON.stringify(nullShort)}`);
  if (expandUrl(0, null) !== null) ng("expandUrl(0, null) が null でない");
  if (expandUrl(1, null) !== null) ng("expandUrl(1, null) が null でない");

  // shortUrlColumns の引数なし・altUrl 用の SQL 生成チェック
  const defaultSql = shortUrlColumns().sql;
  if (!defaultSql.includes('"url"') || !defaultSql.includes("AS pc") || !defaultSql.includes("AS u")) {
    ng("shortUrlColumns() の SQL が想定と違う");
  }
  const altSql = shortUrlColumns(undefined, "altUrl", "apc", "au").sql;
  if (
    !altSql.includes('"altUrl"') ||
    !altSql.includes("AS apc") ||
    !altSql.includes("AS au") ||
    !altSql.includes('WHEN "altUrl" IS NULL THEN 0::int') ||
    !altSql.includes('WHEN "altUrl" IS NULL THEN NULL')
  ) {
    ng("shortUrlColumns(altUrl) の SQL が想定と違う");
  }

  console.log(fail === 0 ? `OK（${cases.length} 件・楽天 ${shopCodes.length} 店・Yahoo ${yahooCodes.length} 店）` : `NG ${fail} 件`);
  process.exit(fail === 0 ? 0 : 1);
}

main();
