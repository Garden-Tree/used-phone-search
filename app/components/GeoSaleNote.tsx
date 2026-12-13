/**
 * ゲオの年末セール（2026/12/12〜12/31・PR TIMES 2026/12/4「中古スマホ 今年最後の大売出し」）の案内とゲオオンラインストアへのリンク（A8・掲載サイト「中古スマホ一括検索」）。
 * 2026-12-13〜。横動画「年末に買う？待つ？」（12/14）の概要欄から iPhone 13・15 のページへ送り、ここでリンクする
 * （A8 の備考: YouTube で紹介するときは広告主の事前チェックが必要なので、動画の概要欄には直接貼らない）。
 * ゲオ公式 EC はスクレイピングしない（STATE.md）ので、在庫や値段は出さず、発表の値段だけを書く。
 * クリックは shop_click（placement=geo_sale・shop_name=ゲオオンラインストア・link_type=a8）。12/31 を過ぎたビルドでは出さない。
 */
const A8MAT = "45IED7+DQR996+4J34+5YRHE";
const SALE_END = "2026-12-31";

/** 発表の値段（128GB・税込） */
const SALE_PRICES: Record<string, { storage: string; price: number }> = {
  "iPhone 13": { storage: "128GB", price: 40480 },
  "iPhone 15": { storage: "128GB", price: 76780 },
};

export function hasGeoSale(model: string, today = new Date()): boolean {
  const jst = new Date(today.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
  return jst <= SALE_END && model in SALE_PRICES;
}

export default function GeoSaleNote({ model, median }: { model: string; median?: number | null }) {
  const s = SALE_PRICES[model];
  if (!s) return null;
  const diff = median && median > s.price ? median - s.price : null;
  return (
    <div data-placement="geo_sale" className="relative overflow-hidden rounded-xl border-2 border-[#DC2626] bg-white">
      <p className="flex items-center justify-between bg-[#DC2626] px-3.5 py-1.5 text-[14px] font-bold text-white">
        <span>ゲオの年末セール</span>
        <span className="text-[12px]">12/31まで</span>
      </p>
      <div className="flex flex-col gap-2.5 px-3.5 py-3">
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-[13px] text-ink-sub">{model} {s.storage}</span>
          <b className="text-[26px] leading-none text-[#DC2626]">{s.price.toLocaleString()}<span className="text-[15px]">円</span></b>
          {diff ? <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[12px] font-bold text-[#B91C1C]">相場より約{(Math.round(diff / 1000) / 10).toFixed(1)}万円安い</span> : null}
        </p>
        <a href={`https://px.a8.net/svt/ejp?a8mat=${A8MAT}`} target="_blank" rel="sponsored noopener noreferrer"
          data-shop-click="" data-shop="ゲオオンラインストア" data-model={model} data-link-type="a8"
          className="flex h-12 items-center justify-center gap-2 rounded-lg bg-[#DC2626] text-[15px] font-bold text-white shadow-sm hover:bg-[#B91C1C] active:scale-[0.99]">
          ゲオオンラインストアで見る <span aria-hidden>›</span>
          <span className="rounded border border-white/70 px-1 text-[10px] leading-tight">PR</span>
        </a>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`https://www15.a8.net/0.gif?a8mat=${A8MAT}`} width={1} height={1} alt="" className="absolute h-px w-px border-0" />
        <p className="text-[11px] text-ink-mute">数量限定。ランク・電池は商品ページで確認を（出典: ゲオの発表 2026/12/4）</p>
      </div>
    </div>
  );
}
