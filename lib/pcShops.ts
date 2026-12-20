/**
 * 中古パソコン（Windows・/pc）の取扱ショップ保証情報（DB・クライアント非依存）。
 * 公式ページ確認日:
 * - PC WRAP・Qualit・ソフマップ・じゃんぱら・イオシス: lib/shops.ts（2026-09-28 / 2026-10-27 確認）
 * - PC next: https://pcnext.shop/ （2026-12-20 確認: 購入後1年間の動作保証・15日間返金保証）
 * - Be-Stock: https://www.be-stock.com/ （2026-12-20 確認: 直販サイトでノートPC・デスクトップPC 1年無償保証）
 */

export type PcShopInfo = {
  name: string;
  label: string;
  warrantyShort: string;
  /** 表用の超簡潔な補足 */
  warrantyNote: string;
  warranty: string;
  yearWarranty?: boolean;
  guaranteeUrl: string;
};

export const PC_SHOP_INFO: PcShopInfo[] = [
  {
    name: "PC WRAP",
    label: "PC WRAP",
    warrantyShort: "保証3年",
    warrantyNote: "訳あり除く・7日返品可",
    warranty: "3年保証（訳あり品除く）・到着7日以内返品可",
    yearWarranty: true,
    guaranteeUrl: "https://www.pcwrap.com/content/guide",
  },
  {
    name: "Qualit",
    label: "Qualit",
    warrantyShort: "保証12ヶ月",
    warrantyNote: "訳ありは10日間",
    warranty: "12カ月（訳あり品は出荷日から10日間）",
    yearWarranty: true,
    guaranteeUrl: "https://www.yrl-qualit.com/html/info.html",
  },
  {
    name: "PC next",
    label: "PC next",
    warrantyShort: "保証1年",
    warrantyNote: "15日返金可・返送料無料",
    warranty: "1年間動作保証（自然故障・返送料無料）・15日間返金保証",
    yearWarranty: true,
    guaranteeUrl: "https://pcnext.shop/pages/warranty",
  },
  {
    name: "Be-Stock",
    label: "Be-Stock",
    warrantyShort: "保証1年",
    warrantyNote: "直販PC本体",
    warranty: "ノート・デスクトップPC 1年無償保証（直販サイト）",
    yearWarranty: true,
    guaranteeUrl: "https://www.be-stock.com/shop2/user_data/support",
  },
  {
    name: "ソフマップ（楽天市場店）",
    label: "ソフマップ（楽天）",
    warrantyShort: "初期不良30日",
    warrantyNote: "返品10日間",
    warranty: "初期不良は到着後30日以内に返金（返品保証10日間）",
    guaranteeUrl: "https://www.rakuten.co.jp/akiba-u-shop/info.html",
  },
  {
    name: "じゃんぱら（楽天市場店）",
    label: "じゃんぱら（楽天）",
    warrantyShort: "商品ごと",
    warrantyNote: "各ページに記載",
    warranty: "商品ごと（商品ページで期間を確認）",
    guaranteeUrl: "https://www.janpara.co.jp/contents/faq/",
  },
  {
    name: "イオシス（楽天市場店）",
    label: "イオシス（楽天）",
    warrantyShort: "保証3ヶ月",
    warrantyNote: "未使用6ヶ月",
    warranty: "中古3ヶ月（未使用品は6ヶ月）",
    guaranteeUrl: "https://iosys.co.jp/guide/support/guarantee.html",
  },
];

export function findPcShop(shopName: string): PcShopInfo | undefined {
  return PC_SHOP_INFO.find((s) => s.name === shopName);
}
