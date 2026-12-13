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
    <div data-placement="geo_sale" className="flex flex-col gap-1.5 px-3.5 py-3 bg-[#FFF7ED] border border-[#FED7AA] rounded-xl text-[13px] text-ink">
      <p className="font-bold text-[#9A3412]">ゲオの年末セール（12/12〜12/31）</p>
      <p>
        {model} {s.storage}が <b className="text-[15px]">{s.price.toLocaleString()}円</b>
        {diff ? <>（この機種の相場より約{(Math.round(diff / 1000) / 10).toFixed(1)}万円安い）</> : null}。
        全国のゲオとゲオオンラインストアで、数に限りがあります。ランク・電池の数字は発表に書かれていないので、買う前に商品ページで確かめてください。
      </p>
      <p className="inline-flex items-center gap-1.5">
        <span className="text-[10px] text-ink-mute border border-line rounded px-1 py-px leading-none bg-white">PR</span>
        <a href={`https://px.a8.net/svt/ejp?a8mat=${A8MAT}`} target="_blank" rel="sponsored noopener noreferrer"
          data-shop-click="" data-shop="ゲオオンラインストア" data-model={model} data-link-type="a8"
          className="font-bold text-brand-600 hover:text-brand-800 underline underline-offset-2">
          ゲオオンラインストアを見る ›
        </a>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`https://www15.a8.net/0.gif?a8mat=${A8MAT}`} width={1} height={1} alt="" className="border-0" />
      </p>
      <p className="text-[11px] text-ink-mute">出典: ゲオの発表（PR TIMES 2026/12/4）。オンラインストアは内容が一部異なる場合があります。</p>
    </div>
  );
}
