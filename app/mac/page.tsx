import Link from "next/link";
import type { Metadata } from "next";
import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import AdDisclosure from "@/app/components/AdDisclosure";
import { getModelMarket } from "@/lib/marketStats";
import { hubSummary, hubWebPage, hubTitle } from "@/lib/hubSummary";
import { modelPagePath } from "@/lib/catalog";
import { MAC_DESKTOP_CATALOG, MAC_DESKTOP_INFO, MAC_DESKTOP_MODELS, MAC_INFO, MAC_MODELS } from "@/lib/macCatalog";
import { SITE_NAME, SITE_URL, OG_BASE } from "@/lib/site";
import { medianLabel, yen } from "@/lib/format";
import { shopLabels, type Shop } from "@/lib/shops";
import { activeMacDesktopShops, activeMacShops } from "@/lib/activeShops";

// 中古Mac（MacBook 2026-10-15〜・デスクトップ 2026-11-15〜）の機種一覧。在庫はビルド（1日3回）のたびに更新
export const dynamic = "force-static"; // 静的書き出し: ビルド時に1回だけ作る（作り直しは1日3回のビルド）

// 題は MacBook とデスクトップの両方に（11/15〜。それまで「中古MacBookの…」）
const TITLE = "中古Macの相場・最安値を機種別に比較（MacBook・Mac mini・iMac）【毎日更新】";
// 店の数・店名は、いま MacBook の在庫がある店だけ（lib/activeShops.ts）
const describe = (shops: Shop[]) =>
  `中古Mac（MacBook Air・Pro・Neo と Mac mini・iMac・Mac Studio。macOS 27 Golden Gate に対応する Apple シリコン搭載モデル）の相場（中央値）・最安値・在庫数を機種別に比較。${shopLabels(shops.slice(0, 3))}など${shops.length}店の在庫から毎日更新。`;

export async function generateMetadata(): Promise<Metadata> {
  // タイトルの頭に、いちばん安い値段と機種（10/28〜・lib/hubSummary.ts の hubTitle）
  // 11/15〜 デスクトップも含めて「中古Macは◯円から（…）｜N機種…」
  const market = new Map([...(await getModelMarket([...MAC_MODELS])), ...(await getModelMarket(MAC_DESKTOP_MODELS))]);
  const title = hubTitle("Mac", [...MAC_MODELS, ...MAC_DESKTOP_MODELS], market, TITLE);
  const description = describe(await activeMacShops());
  return {
    title,
    description,
    alternates: { canonical: "/mac" },
    openGraph: { ...OG_BASE, title: `${title} | ${SITE_NAME}`, description, url: "/mac" },
  };
}

// シリーズ（Neo・Air・Pro）ごとに、カタログの順（チップの新しい順）で並べる
const FAMILIES: { family: "Neo" | "Air" | "Pro"; title: string }[] = [
  { family: "Neo", title: "MacBook Neo" },
  { family: "Air", title: "MacBook Air" },
  { family: "Pro", title: "MacBook Pro" },
];

export default async function MacIndexPage() {
  const shops = await activeMacShops();
  // 相場（中央値）・最安値・件数。/pixel・機種ページと同じ集計
  const stats = await getModelMarket(MAC_MODELS);
  const total = [...stats.values()].reduce((n, r) => n + r.count, 0);
  // Mac デスクトップ（2026-11-15〜）。MacBook の件数・相場の文には混ぜない
  const deskStats = await getModelMarket(MAC_DESKTOP_MODELS);
  const deskStock = MAC_DESKTOP_MODELS.filter((m) => (deskStats.get(m)?.count ?? 0) > 0);
  const deskTotal = deskStock.reduce((n, m) => n + (deskStats.get(m)?.count ?? 0), 0);
  const deskShops = deskTotal > 0 ? await activeMacDesktopShops() : [];

  // 冒頭の1文（/iphone と同じ形。AI の概要・「MacBook 中古 相場」の検索向け。10/28〜）
  const summary = hubSummary("MacBook", MAC_MODELS, stats, shops.length);

  const jsonLd = [{
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "中古Macの相場一覧", item: `${SITE_URL}/mac` },
    ],
  }, ...hubWebPage("中古Macの相場一覧", "/mac", summary)];

  return (
    <div className="min-h-screen text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHeader label="Mac" />

      {/* 一覧は1列なので PC でも 860px に（全幅だと機種名と値段の間が 1000px 空いた。11/2） */}
      <main className="max-w-[892px] mx-auto px-4 py-6">
        <nav aria-label="パンくずリスト" className="text-xs text-ink-mute mb-4">
          <Link href="/" className="hover:text-brand-800">トップ</Link>
          <span className="mx-2">›</span>
          <span className="text-ink-sub">中古Mac（MacBook・デスクトップ）</span>
        </nav>

        <h1 className="text-2xl md:text-3xl font-bold mb-1.5">中古Macの相場・最安値（MacBook・Mac mini・iMac）</h1>
        <p className="text-sm text-ink-sub mb-1.5">
          {shops.length}社・MacBook <strong>{total.toLocaleString()}件</strong>
          {deskTotal > 0 && <>・デスクトップ <strong>{deskTotal.toLocaleString()}件</strong></>}
        </p>
        {summary && <p className="text-xs text-ink-mute mb-2 leading-relaxed">{summary}</p>}
        <AdDisclosure compact />
        <div className="my-2 flex flex-wrap gap-3 text-xs font-bold text-brand-600">
          <a href="#guides" className="hover:underline underline-offset-4">選び方ガイド・M6比較 ↓</a>
        </div>

        {FAMILIES.map(({ family, title }, idx) => {
          const models = MAC_MODELS.filter((m) => MAC_INFO[m].family === family);
          return (
            <section key={family} className={idx === 0 ? "mt-4 mb-8" : "my-8"}>
              <h2 className="text-xl font-bold mb-3">{title}</h2>
              <div className="bg-white rounded-xl border border-line overflow-hidden">
                {models.map((model, i) => {
                  const s = stats.get(model);
                  const info = MAC_INFO[model];
                  return (
                    <Link
                      key={model}
                      href={modelPagePath(model)}
                      className={`grid grid-cols-[auto_auto_1fr] md:grid-cols-[1fr_8.5rem_7.5rem_4.5rem] gap-x-5 gap-y-1.5 px-5 py-3 hover:bg-ground items-center ${i > 0 ? "border-t border-line-soft" : ""}`}
                    >
                      <span className="min-w-0 col-span-3 md:col-span-1">
                        <span className="block font-bold text-ink">{model} <span className="text-gray-300">›</span></span>
                        <span className="block text-[11px] text-ink-mute">{`${info.year}年発売・${info.chip}・${info.inch}インチ`}</span>
                      </span>
                      <span className="whitespace-nowrap md:text-right">
                        {s && <><span className="block text-[10px] text-ink-mute">{medianLabel(s.medianStorage, model)}</span><span className="font-bold text-ink">{yen(s.medianPrice)}</span></>}
                      </span>
                      <span className="whitespace-nowrap md:text-right">
                        {s ? <><span className="block text-[10px] text-ink-mute">最安値</span><span className="font-bold text-price">{yen(s.minPrice)}</span></> : <span className="text-gray-300 font-normal text-sm">在庫なし</span>}
                      </span>
                      <span className="text-right self-end whitespace-nowrap text-sm text-ink-mute">{(s?.count ?? 0).toLocaleString()}件</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* MacBook の出典（移動済み: ページ下部 section） */}

        {/* Mac デスクトップ（Mac mini・iMac・Mac Studio。2026-11-15〜）。在庫がある機種だけ（在庫が入るまでは欄ごと出さない。MacBook の件数・相場の文とは分ける） */}
        {deskStock.length > 0 && (
          <section className="my-8">
            <h2 className="text-xl font-bold mb-1">Mac デスクトップ（Mac mini・iMac・Mac Studio）</h2>
            <p className="text-[13px] text-ink-mute mb-3">
              {deskShops.length > 0 && `${shopLabels(deskShops)}の`}中古 <strong>{deskTotal.toLocaleString()}件</strong>。Apple シリコン搭載モデルだけです（Intel は対象外）。
            </p>
            {MAC_DESKTOP_CATALOG.map(({ series, models }) => {
              const rows = models.filter((m) => deskStock.includes(m));
              if (rows.length === 0) return null;
              return (
                <div key={series} className="mb-4">
                  <h3 className="text-base font-bold mb-2">{series}</h3>
                  <div className="bg-white rounded-xl border border-line overflow-hidden">
                    {rows.map((model, i) => {
                      const s = deskStats.get(model);
                      const info = MAC_DESKTOP_INFO[model];
                      return (
                        <Link
                          key={model}
                          href={modelPagePath(model)}
                          className={`grid grid-cols-[auto_auto_1fr] md:grid-cols-[1fr_8.5rem_7.5rem_4.5rem] gap-x-5 gap-y-1.5 px-5 py-3 hover:bg-ground items-center ${i > 0 ? "border-t border-line-soft" : ""}`}
                        >
                          <span className="min-w-0 col-span-3 md:col-span-1">
                            <span className="block font-bold text-ink">{model} <span className="text-gray-300">›</span></span>
                            <span className="block text-[11px] text-ink-mute">{`${info.year}年発売・${info.chip}${info.family === "iMac" ? "・24インチ" : ""}`}</span>
                          </span>
                          <span className="whitespace-nowrap md:text-right">
                            {s && <><span className="block text-[10px] text-ink-mute">{medianLabel(s.medianStorage, model)}</span><span className="font-bold text-ink">{yen(s.medianPrice)}</span></>}
                          </span>
                          <span className="whitespace-nowrap md:text-right">
                            {s && <><span className="block text-[10px] text-ink-mute">最安値</span><span className="font-bold text-price">{yen(s.minPrice)}</span></>}
                          </span>
                          <span className="text-right self-end whitespace-nowrap text-sm text-ink-mute">{(s?.count ?? 0).toLocaleString()}件</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            <p className="text-xs text-ink-mute leading-relaxed">
              出典: Apple「<a href="https://support.apple.com/ja-jp/102852" target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">Mac mini の識別</a>」
              「<a href="https://support.apple.com/ja-jp/108054" target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">iMac の識別</a>」
              「<a href="https://support.apple.com/ja-jp/102231" target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">Mac Studio の識別</a>」
            </p>
          </section>
        )}

        <section id="guides" className="my-8 scroll-mt-4">
          <p className="my-4">
            <Link href="/mac/guide" className="font-bold text-brand-600 hover:underline underline-offset-4">中古MacBookの選び方 完全ガイド（チップ・AirとPro・メモリ・SSD） &rarr;</Link>
          </p>

          {/* 新型 MacBook Pro 14インチ（M6・10/27 発表）と中古の旧型の比較（10/28〜） */}
          <p className="my-4">
            <Link href="/mac/macbook-pro-m6-new-vs-used" className="font-bold text-brand-600 hover:underline underline-offset-4">新型MacBook Pro M6と中古のM5・M4、いくら違う？ &rarr;</Link>
          </p>
        </section>

        <section className="mt-8 pt-6 border-t border-line-soft space-y-2 text-xs text-ink-mute leading-relaxed">
          <p>
            {shopLabels(shops)}の中古MacBook <strong>{total.toLocaleString()}件</strong>
            {deskTotal > 0 && <>・Mac デスクトップ <strong>{deskTotal.toLocaleString()}件</strong></>}
            を機種別にまとめています。機種名から、メモリ・SSD別、状態別の最安値へ。
          </p>
          <p>
            載せているのは、macOS 27 Golden Gate に対応する Apple シリコン搭載モデルと MacBook Neo です
            （Apple 公式「<a href="https://www.apple.com/jp/os/macos/" target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">macOS</a>」）。
            Intel 搭載のモデルは対象外です。メモリと SSD は購入後に増やせないので、同じ機種でも組み合わせごとに値段が違います。
          </p>
          {/* MacBook の出典（MacBook の欄のすぐ下。11/15〜） */}
          <p>
            発売年は Apple 公式の情報です。出典: Apple「<a href="https://support.apple.com/ja-jp/102869" target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">MacBook Air の識別</a>」
            「<a href="https://support.apple.com/ja-jp/108052" target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">MacBook Pro の識別</a>」
            「<a href="https://www.apple.com/jp/macbook-neo/specs/" target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">MacBook Neo の技術仕様</a>」
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
