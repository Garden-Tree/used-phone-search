/**
 * ゲオの Yahoo!ショッピング店（geoshopping・2026-12-23〜）。在庫の行は作らず、ゲオモバイル（楽天市場店）の行に価格とリンクを添えるだけ。
 * 商品番号は1台ごとで、両店で同じ（12/23 に無作為24台で、在庫・価格・ランクがすべて一致）。
 * 取得は scripts/fetch-yahoo.ts --geo-prices、結び付けは scripts/link-geo-yahoo.ts、表示は DeviceCard.tsx
 */
export const GEO_YAHOO_SELLER = "geoshopping";
export const GEO_YAHOO_SHOP = "ゲオモバイル（Yahoo!ショッピング店）";
const GEO_YAHOO_HEAD = `https://store.shopping.yahoo.co.jp/${GEO_YAHOO_SELLER}/`;

export const geoYahooUrl = (sku: string): string => `${GEO_YAHOO_HEAD}${sku}.html`;
export const isGeoYahooUrl = (url: string): boolean => url.startsWith(GEO_YAHOO_HEAD);

/** ゲオ楽天市場店の商品URL → 商品番号（1台ごとの番号） */
export const geoRakutenSku = (url: string): string | null => url.match(/^https:\/\/item\.rakuten\.co\.jp\/geo-mobile\/(\d+)\//)?.[1] ?? null;

/** Yahoo!店の商品URL（または商品コード geoshopping_<番号>）→ 商品番号 */
export const geoYahooSku = (url: string | undefined, code: string | undefined): string | null =>
  url?.match(/\/geoshopping\/(\d+)\.html/)?.[1] ?? code?.match(/^geoshopping_(\d+)$/)?.[1] ?? null;

/** 検索用 JSON では、楽天のURLから組み立てられる altUrl を 1 と書いて小さくする（ゲオは2万件を超えるため） */
export const packAltUrl = (url: string, altUrl: string): string | 1 => {
  const sku = geoRakutenSku(url);
  return sku && altUrl === geoYahooUrl(sku) ? 1 : altUrl;
};
export const unpackAltUrl = (url: string, alt: string | 1 | null | undefined): string | null => {
  if (alt !== 1) return alt ?? null;
  const sku = geoRakutenSku(url);
  return sku ? geoYahooUrl(sku) : null;
};
