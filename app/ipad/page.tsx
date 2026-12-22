import Link from "next/link";
import type { Metadata } from "next";
import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import VideoEmbed from "@/app/components/VideoEmbed";
import { VIDEOS } from "@/lib/videos";
import AdDisclosure from "@/app/components/AdDisclosure";
import CompareCards from "@/app/components/CompareCards";
import { getModelMarket } from "@/lib/marketStats";
import { hubSummary, hubWebPage, hubTitle } from "@/lib/hubSummary";
import { isIpad, modelPagePath } from "@/lib/catalog";
import { COMPARE_PAIRS, comparePath } from "@/lib/compare";
import { IPAD_CATALOG, IPAD_MODELS } from "@/lib/ipadCatalog";
import { specOf } from "@/lib/iphoneSpecs";
import { SITE_NAME, SITE_URL, OG_BASE } from "@/lib/site";
import { medianLabel, yen } from "@/lib/format";
import { IPAD_SHOPS, shopLabels, type Shop } from "@/lib/shops";
import { activeShops } from "@/lib/activeShops";
import { IPAD_BUDGETS, budgetLabel, budgetPath } from "@/lib/budgets";
import { IPAD_PICKS, pickPath } from "@/lib/picks";

// iPad の機種一覧。在庫はビルド（1日3回）のたびに更新
export const dynamic = "force-static"; // 静的書き出し: ビルド時に1回だけ作る（作り直しは1日3回のビルド）

// AI の根拠の問い「ipad 中古 価格」の Share が 15%（/iphone は「価格・相場一覧」で 63%。12/15 の Bing AI Performance）→ /iphone と同じ「価格・相場一覧」に
const TITLE = "中古iPad 価格・相場一覧【全機種・毎日更新】中古価格と最安値";
// 店の数・店名は、いま在庫がある店だけ（lib/activeShops.ts）
const describe = (shops: Shop[]) =>
  `中古iPad（iPad・iPad mini・iPad Air・iPad Pro）の相場（中央値）・最安値・在庫数を機種別に比較。${shopLabels(shops.slice(0, 3))}など${shops.length}店の在庫から毎日更新。`;

export async function generateMetadata(): Promise<Metadata> {
  // タイトルの頭に、いちばん安い値段と機種（10/28〜・lib/hubSummary.ts の hubTitle）
  const title = hubTitle("iPad", IPAD_MODELS, await getModelMarket([...IPAD_MODELS]), TITLE, IPAD_MODELS, "中古iPad 価格・相場一覧");
  const description = describe(await activeShops(IPAD_SHOPS));
  return {
    title,
    description,
    alternates: { canonical: "/ipad" },
    openGraph: { ...OG_BASE, title: `${title} | ${SITE_NAME}`, description, url: "/ipad" },
  };
}


// よく比べられる組（mini・Air・無印の迷いやすい組。lib/compare.ts の COMPARE_PAIRS にある組だけ。ほかの組は下にチップで）
const FEATURED_COMPARES: [string, string][] = [
  ["iPad mini (第6世代)", "iPad mini (A17 Pro)"],
  ["iPad (第9世代)", "iPad (第10世代)"],
  ["iPad (第10世代)", "iPad (A16)"],
  ["iPad (第10世代)", "iPad Air (第5世代)"],
  ["iPad Air 11インチ (M2)", "iPad Air 11インチ (M3)"],
  ["iPad Air 11インチ (M4)", "iPad Pro 11インチ (M4)"],
];

export default async function IpadIndexPage() {
  const shops = await activeShops(IPAD_SHOPS);
  // 相場（中央値）・最安値・件数。/iphone・機種ページと同じ集計
  const stats = await getModelMarket(IPAD_MODELS);
  const total = [...stats.values()].reduce((n, r) => n + r.count, 0);

  // 冒頭の1文（/iphone と同じ形。AI の概要・「iPad 中古 相場」の検索向け。10/28〜）
  const summary = hubSummary("iPad", IPAD_MODELS, stats, shops.length, (m) => (m.match(/^iPad (mini|Air|Pro)/)?.[1] ?? "無印"));

  const jsonLd = [{
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "中古iPadの価格・相場一覧", item: `${SITE_URL}/ipad` },
    ],
  }, ...hubWebPage("中古iPadの価格・相場一覧", "/ipad", summary)];

  return (
    <div className="min-h-screen text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHeader label="iPad" />

      {/* 一覧は1列なので PC でも 860px に（全幅だと機種名と値段の間が 1000px 空いた。11/2） */}
      <main className="max-w-[892px] mx-auto px-4 py-6">
        <nav aria-label="パンくずリスト" className="text-xs text-ink-mute mb-4">
          <Link href="/" className="hover:text-brand-800">トップ</Link>
          <span className="mx-2">›</span>
          <span className="text-ink-sub">中古iPad</span>
        </nav>

        <h1 className="text-2xl md:text-3xl font-bold mb-1.5">中古iPadの価格・相場一覧</h1>
        <p className="text-sm text-ink-sub mb-1.5">
          {shops.length}社・<strong>{total.toLocaleString()}件</strong>
        </p>
        {summary && <p className="text-xs text-ink-mute mb-2 leading-relaxed">{summary}</p>}
        <AdDisclosure compact />
        <div className="my-2 flex flex-wrap gap-3 text-xs font-bold text-brand-600">
          <a href="#explore" className="hover:underline underline-offset-4">予算・比較・ガイド ↓</a>
        </div>

        {IPAD_CATALOG.map((series, idx) => (
          <section key={series.series} className={idx === 0 ? "mt-4 mb-8" : "my-8"}>
            <h2 className="text-xl font-bold mb-3">{series.series}</h2>
            <div className="bg-white rounded-xl border border-line overflow-hidden">
              {series.models.map((model, i) => {
                const s = stats.get(model);
                const spec = specOf(model);
                return (
                  <Link
                    key={model}
                    href={modelPagePath(model)}
                    className={`grid grid-cols-[auto_auto_1fr] md:grid-cols-[1fr_8.5rem_7.5rem_4.5rem] gap-x-5 gap-y-1.5 px-5 py-3 hover:bg-ground items-center ${i > 0 ? "border-t border-line-soft" : ""}`}
                  >
                    <span className="min-w-0 col-span-3 md:col-span-1">
                      <span className="block font-bold text-ink">{model} <span className="text-gray-300">›</span></span>
                      {spec && <span className="block text-[11px] text-ink-mute">{`${spec.released}・${spec.chip}・${spec.port}`}</span>}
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
        ))}

        {/* 目的・予算から探す（/pick/ipad-…・/ipad/budget/…） */}
        <section id="explore" className="my-6 scroll-mt-4">
          <h2 className="text-lg font-bold mb-3">目的から探す</h2>
          <div className="flex flex-wrap gap-2">
            {IPAD_PICKS.map((p) => (
              <Link key={p.slug} href={pickPath(p.slug)}
                className="px-3.5 min-h-10 inline-flex items-center rounded-full text-sm font-bold bg-white border border-line text-ink-sub hover:border-brand-200 hover:text-brand-800">
                {p.title}
              </Link>
            ))}
          </div>
          <h2 className="text-lg font-bold mt-5 mb-3">予算から探す</h2>
          <div className="flex flex-wrap gap-2">
            {IPAD_BUDGETS.map((max) => (
              <Link key={max} href={budgetPath(max, "ipad")}
                className="px-3.5 min-h-10 inline-flex items-center rounded-full text-sm font-bold bg-white border border-line text-ink-sub hover:border-brand-200 hover:text-brand-800">
                {budgetLabel(max)}以下
              </Link>
            ))}
          </div>
        </section>

        {/* 新型 iPad mini（A20 Pro・10/27 発表）と中古の旧型の比較（10/27〜） */}
        <p className="my-4">
          <Link href="/ipad/ipad-mini-new-vs-used" className="font-bold text-brand-600 hover:underline underline-offset-4">新型iPad mini（A20 Pro）と中古の旧型、いくら違う？ &rarr;</Link>
        </p>

        <p className="my-4">
          <Link href="/ipad/guide" className="font-bold text-brand-600 hover:underline underline-offset-4">中古iPadの選び方 完全ガイド（世代・Pencil・Wi-Fiとセルラー・届いたら見る5つ） &rarr;</Link>
        </p>

        <p className="my-4">
          <Link href="/ipad/how-long" className="font-bold text-brand-600 hover:underline underline-offset-4">中古iPadはいつまで使える？iPadOS 27 対応を機種別に &rarr;</Link>
        </p>

        {/* 使い方別のおすすめを解説した横動画（10/24 公開） */}
        <VideoEmbed video={VIDEOS.ipadDore} heading="使い方別のおすすめを動画で見る" className="my-6" />

        {/* iPad の比較ページ */}
        <section className="my-6">
          <h2 className="text-lg font-bold mb-3">よく比べられる組</h2>
          <CompareCards pairs={FEATURED_COMPARES} prices={stats} />
          <h3 className="text-sm font-bold text-ink-sub mt-4 mb-2">ほかの比較</h3>
          <div className="flex flex-wrap gap-2">
            {COMPARE_PAIRS.filter(([a, b]) => isIpad(a) && !FEATURED_COMPARES.some(([x, y]) => x === a && y === b)).map(([a, b]) => (
              <Link key={comparePath(a, b)} href={comparePath(a, b)}
                className="px-3.5 min-h-10 inline-flex items-center gap-1 rounded-full text-sm font-bold bg-white border border-line text-ink-sub hover:border-brand-200 hover:text-brand-800">
                {a} <span className="text-ink-mute font-medium">vs</span> {b}
              </Link>
            ))}
          </div>
        </section>
        <section className="mt-8 pt-6 border-t border-line-soft space-y-2 text-xs text-ink-mute leading-relaxed">
          <p>{shopLabels(shops)}の中古iPad <strong>{total.toLocaleString()}件</strong>を機種別にまとめています。</p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
