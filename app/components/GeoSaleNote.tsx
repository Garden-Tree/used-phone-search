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
    <div data-placement="geo_sale" className="relative flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-xl border border-line bg-white px-3.5 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink-sub">
          ゲオの年末セール・12/31まで
          <span className="rounded border border-line px-1 text-[10px] font-normal leading-tight text-ink-mute">PR</span>
        </p>
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-[13px] text-ink-sub">{s.storage}</span>
          <b className="text-[20px] leading-tight text-ink">{s.price.toLocaleString()}円</b>
          {diff ? <span className="text-[13px] font-bold text-[#C62828]">相場 −{diff.toLocaleString()}円</span> : null}
        </p>
      </div>
      <a href={`https://px.a8.net/svt/ejp?a8mat=${A8MAT}`} target="_blank" rel="sponsored noopener noreferrer"
        data-shop-click="" data-shop="ゲオオンラインストア" data-model={model} data-link-type="a8"
        className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-800 sm:w-auto">
        ゲオで見る <span aria-hidden>›</span>
      </a>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`https://www15.a8.net/0.gif?a8mat=${A8MAT}`} width={1} height={1} alt="" className="absolute h-px w-px border-0" />
    </div>
  );
}
