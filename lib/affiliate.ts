import { RAKUTEN_SHOP_NAMES } from "@/lib/rakutenShops";
import { YAHOO_SHOP_NAMES } from "@/lib/yahooShops";
import { AMAZON_SHOP_NAMES } from "@/lib/amazonShops";
import { isGeoYahooUrl } from "@/lib/geoYahoo";

// 楽天アフィリエイトID（公開情報。楽天ウェブサービスのアプリ管理画面に表示される）
const RAKUTEN_AFFILIATE_ID = "5356a96f.f87a73cf.5356a970.2f9f146a";
// 楽天アフィリエイトの計測ID「used」（管理画面で登録・2026-11-25〜）。ブログの記事のリンク（計測IDなし）と成果を分けるため。外すときは空文字に
const RAKUTEN_MEASURE_ID = "_RTLink159572";

/** 楽天の商品URLを楽天アフィリエイト経由のURLにする */
export function rakutenAffiliateUrl(itemUrl: string): string {
  const u = encodeURIComponent(itemUrl);
  return `https://hb.afl.rakuten.co.jp/hgc/${RAKUTEN_AFFILIATE_ID}/${RAKUTEN_MEASURE_ID}?pc=${u}&m=${u}`;
}

/**
 * 楽天市場の検索結果（キーワード）への楽天アフィリエイトのリンク（2026-11-13〜。充電器が付かない時計の「充電ケーブルを楽天で探す」）。
 * 楽天API で取った商品のまわりに置くリンクなので、楽天市場（楽天アフィリエイト）だけにする
 */
export function rakutenSearchAffiliateUrl(keyword: string): string {
  return rakutenAffiliateUrl(`https://search.rakuten.co.jp/search/mall/${encodeURIComponent(keyword)}/`);
}

// もしもアフィリエイト（Yahoo!ショッピング）のID。どれもリンクの URL に出る公開の値（秘密ではない）。
// メディア「中古スマホ一括検索」(shop_site_id 692048)・プロモーション 1225（Yahoo!ショッピング 商品購入 1.54%）
const MOSHIMO_A_ID = "5840289";
const MOSHIMO_P_ID = "1225";
const MOSHIMO_PC_ID = "1925";
const MOSHIMO_PL_ID = "18502";

/** Yahoo!ショッピングの商品URLをもしもアフィリエイト経由のURLにする */
export function moshimoYahooUrl(itemUrl: string): string {
  return `https://af.moshimo.com/af/c/click?a_id=${MOSHIMO_A_ID}&p_id=${MOSHIMO_P_ID}&pc_id=${MOSHIMO_PC_ID}&pl_id=${MOSHIMO_PL_ID}&url=${encodeURIComponent(itemUrl)}`;
}

// ValueCommerce（Yahoo!ショッピングのアフィリエイト）のサイトID・プロモーションID。どちらもリンクの URL に出る公開の値（秘密ではない）。
// ビルド時に Secrets の VC_SID / VC_PID から入る（.github/workflows/scraper.yaml）。未設定のあいだはもしもアフィリエイト経由にする
const VC_SID = process.env.NEXT_PUBLIC_VC_SID ?? "";
const VC_PID = process.env.NEXT_PUBLIC_VC_PID ?? "";

/** Yahoo!ショッピングの商品URLを ValueCommerce 経由のURLにする（呼ぶ側で SID・PID が入っているか確かめる） */
export function valueCommerceUrl(itemUrl: string): string {
  return `https://ck.jp.ap.valuecommerce.com/servlet/referral?sid=${VC_SID}&pid=${VC_PID}&vc_url=${encodeURIComponent(itemUrl)}`;
}

/** Yahoo!ショッピングの商品URLのアフィリエイトリンク。ValueCommerce（2%）のほうが料率が高いので、SID・PID が入ったらそちらを優先。それまではもしも（1.54%）。商品ページへの直リンクにはしない */
export function yahooAffiliateUrl(url: string): string {
  return VC_SID && VC_PID ? valueCommerceUrl(url) : moshimoYahooUrl(url);
}

// A8.net の提携プログラム（ショップ名 → a8mat）。提携が増えたらここに足す（イオシスは審査待ち）
const A8_PROGRAMS: Record<string, string> = {
  "にこスマ": "45IED7+DCGUQI+4O7U+BW0YB",
  "エムモバ": "45IED7+DB9ZIY+5I5M+HUD03",
  "ダイワンテレコム": "45IED7+DD2ACA+3I5Y+ZPD5F",
  // 中古パソコン（PcInventory・2026-10-27〜）。A8 の商品リンク（掲載サイト「中古スマホ一括検索」）。飛び先は各社のサイトの中だけ
  "PC WRAP": "4BE68M+9SGNOA+4U56+BW0YB",
  "Qualit": "4BE68M+9RV82I+50H8+BW0YB",
  // 2026-10-28〜（10/27 提携）。PC next は購入の8%・Be-Stock（中古パソコンショップ・be-stock.com/shop2）は5%（いずれも税抜）
  "PC next": "4BEPQ5+9K4L7E+4X3U+BW0YB",
  "Be-Stock": "4BEPQ5+9ICAE2+3JD0+HUD03",
};

/**
 * 商品ページへのリンク先。A8 提携ショップは A8 経由、楽天API で取得した商品は楽天アフィリエイト経由、
 * Yahoo!ショッピングAPI で取得した商品は ValueCommerce 経由（未提携のあいだはもしも経由）、
 * それ以外は商品ページそのもの。楽天の商品は楽天市場（楽天アフィリエイト）だけにリンクする。
 * 例外はゲオ: 同じ1台の Yahoo!店のボタンを DeviceCard.tsx が並べる（2026-12-23 ユーザー決定。lib/geoYahoo.ts）
 */
export function affiliateUrl(shopName: string, url: string): string {
  if (isGeoYahooUrl(url)) return yahooAffiliateUrl(url); // ゲオの行で、Yahoo!店のほうが安い1台
  if (RAKUTEN_SHOP_NAMES.has(shopName)) return rakutenAffiliateUrl(url);
  if (YAHOO_SHOP_NAMES.has(shopName)) return yahooAffiliateUrl(url);
  // Amazon は Creators API が返す detailPageURL（アソシエイトのタグ付き）をそのまま使う。URL の加工は規約違反
  if (AMAZON_SHOP_NAMES.has(shopName)) return url;
  const a8mat = A8_PROGRAMS[shopName];
  if (a8mat) return `https://px.a8.net/svt/ejp?a8mat=${a8mat}&a8ejpredirect=${encodeURIComponent(url)}`;
  return url;
}

/** リンクがアフィリエイト経由か（Google のガイドラインに従い rel="sponsored" を付ける） */
export function isAffiliateUrl(href: string): boolean {
  return /^https:\/\/px\.a8\.net\/|\.afl\.rakuten\.co\.jp\/|^https:\/\/ck\.jp\.ap\.valuecommerce\.com\/|^https:\/\/af\.moshimo\.com\/|^https:\/\/www\.amazon\.co\.jp\/[^#]*[?&]tag=/.test(href);
}

/** リンクの種類（GA4 の shop_click イベントで、収益になるクリックかを分けるため） */
export function affiliateLinkType(href: string): "rakuten" | "a8" | "vc" | "moshimo" | "amazon" | "direct" {
  if (/\.afl\.rakuten\.co\.jp\//.test(href)) return "rakuten";
  if (/^https:\/\/px\.a8\.net\//.test(href)) return "a8";
  if (/^https:\/\/ck\.jp\.ap\.valuecommerce\.com\//.test(href)) return "vc";
  if (/^https:\/\/af\.moshimo\.com\//.test(href)) return "moshimo";
  if (/^https:\/\/www\.amazon\.co\.jp\/[^#]*[?&]tag=/.test(href)) return "amazon";
  return "direct";
}
