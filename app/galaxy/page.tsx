import Link from "next/link";
import type { Metadata } from "next";
import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import AdDisclosure from "@/app/components/AdDisclosure";
import CompareCards from "@/app/components/CompareCards";
import GoodPicks from "@/app/components/GoodPicks";
import { getModelMarket } from "@/lib/marketStats";
import { hubSummary, hubWebPage, hubTitle } from "@/lib/hubSummary";
import { modelPagePath } from "@/lib/catalog";
import { COMPARE_PAIRS, comparePath } from "@/lib/compare";
import { GALAXY_BUDGETS, budgetLabel, budgetPath } from "@/lib/budgets";
import { GALAXY_PICKS, pickPath } from "@/lib/picks";
import { GALAXY_CATALOG, GALAXY_MODELS, GALAXY_RELEASED, isGalaxy } from "@/lib/galaxyCatalog";
import { jaMonth } from "@/lib/pixelCatalog";
import { GALAXY_SPECS } from "@/lib/galaxySpecs";
import { SITE_NAME, SITE_URL, OG_BASE } from "@/lib/site";
import { medianLabel, yen } from "@/lib/format";
import { GALAXY_SHOPS, shopLabels, type Shop } from "@/lib/shops";
import { activeShops } from "@/lib/activeShops";

// Samsung Galaxy の機種一覧（2026-09-30〜）。在庫はビルド（1日4回）のたびに更新
export const dynamic = "force-static"; // 静的書き出し: ビルド時に1回だけ作る（作り直しは1日4回のビルド）

const TITLE = "中古Galaxyの相場・最安値を機種別に比較【毎日更新】";
// 店の数・店名は、いま在庫がある店だけ（lib/activeShops.ts）
const describe = (shops: Shop[]) =>
  // 「型落ち」は本文に入れず description だけに（12/10: GSC で「galaxy 型落ち おすすめ」「ギャラクシー 型落ち おすすめ」が約43位）
  `中古Galaxy（Galaxy S・Z Fold・Z Flip・A シリーズ）の相場（中央値）・最安値・在庫数を機種別に比較。型落ちの旧モデルも含め、${shopLabels(shops.slice(0, 3))}など${shops.length}店の在庫から毎日更新。`;

export async function generateMetadata(): Promise<Metadata> {
  // タイトルの頭に、いちばん安い値段と機種（10/28〜・lib/hubSummary.ts の hubTitle）
  const title = hubTitle("Galaxy", GALAXY_MODELS, await getModelMarket([...GALAXY_MODELS]), TITLE);
  const description = describe(await activeShops(GALAXY_SHOPS));
  return {
    title,
    description,
    alternates: { canonical: "/galaxy" },
    openGraph: { ...OG_BASE, title: `${title} | ${SITE_NAME}`, description, url: "/galaxy" },
  };
}

// よく比べられる組（S の世代違い・無印と Ultra・Z Fold と Z Flip。lib/compare.ts の COMPARE_PAIRS にある組だけ。ほかの組は下にチップで）
const FEATURED_COMPARES: [string, string][] = [
  ["Galaxy S24", "Galaxy S25"],
  ["Galaxy S25", "Galaxy S26"],
  ["Galaxy S24", "Galaxy S24 Ultra"],
  ["Galaxy S25 Ultra", "Galaxy S26 Ultra"],
  ["Galaxy Z Fold6", "Galaxy Z Fold7"],
  ["Galaxy Z Flip6", "Galaxy Z Flip7"],
];

export default async function GalaxyIndexPage() {
  const shops = await activeShops(GALAXY_SHOPS);
  // 相場（中央値）・最安値・件数。/iphone・/ipad・/pixel・機種ページと同じ集計
  const stats = await getModelMarket(GALAXY_MODELS);
  // 「ランクB以上・電池85%以上で選ぶなら」の候補: 在庫の多い順に（10/31〜）
  const pickModels = [...GALAXY_MODELS].sort((a, b) => (stats.get(b)?.count ?? 0) - (stats.get(a)?.count ?? 0));
  const total = [...stats.values()].reduce((n, r) => n + r.count, 0);

  // 冒頭の1文（/iphone と同じ形。AI の概要・「Galaxy 中古 相場」の検索向け。10/28〜）
  const summary = hubSummary("Galaxy", GALAXY_MODELS, stats, shops.length);

  const jsonLd = [{
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "中古Galaxyの相場一覧", item: `${SITE_URL}/galaxy` },
    ],
  }, ...hubWebPage("中古Galaxyの相場一覧", "/galaxy", summary).map((w) => ({ ...w, alternateName: "型落ちGalaxy（ギャラクシー）の中古相場とおすすめ" }))];

  return (
    <div className="min-h-screen text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHeader label="Galaxy" />

      {/* 一覧は1列なので PC でも 860px に（全幅だと機種名と値段の間が 1000px 空いた。11/2） */}
      <main className="max-w-[892px] mx-auto px-4 py-6">
        <nav aria-label="パンくずリスト" className="text-xs text-ink-mute mb-4">
          <Link href="/" className="hover:text-brand-800">トップ</Link>
          <span className="mx-2">›</span>
          <span className="text-ink-sub">中古Galaxy</span>
        </nav>

        <h1 className="text-2xl md:text-3xl font-bold mb-1.5">中古Galaxyの相場・最安値</h1>
        <p className="text-sm text-ink-sub mb-1.5">
          {shops.length}社・<strong>{total.toLocaleString()}件</strong>
        </p>
        {summary && <p className="text-xs text-ink-mute mb-2 leading-relaxed">{summary}</p>}
        <AdDisclosure compact />
        <div className="my-2 flex flex-wrap gap-3 text-xs font-bold text-brand-600">
          <a href="#explore" className="hover:underline underline-offset-4">予算・比較・ガイド ↓</a>
        </div>

        {GALAXY_CATALOG.map((series, idx) => (
          <section key={series.series} className={idx === 0 ? "mt-4 mb-8" : "my-8"}>
            <h2 className="text-xl font-bold mb-3">{series.series}</h2>
            <div className="bg-white rounded-xl border border-line overflow-hidden">
              {series.models.map((model, i) => {
                const s = stats.get(model);
                return (
                  <Link
                    key={model}
                    href={modelPagePath(model)}
                    className={`grid grid-cols-[auto_auto_1fr] md:grid-cols-[1fr_8.5rem_7.5rem_4.5rem] gap-x-5 gap-y-1.5 px-5 py-3 hover:bg-ground items-center ${i > 0 ? "border-t border-line-soft" : ""}`}
                  >
                    <span className="min-w-0 col-span-3 md:col-span-1">
                      <span className="block font-bold text-ink">{model} <span className="text-gray-300">›</span></span>
                      {GALAXY_RELEASED[model] && <span className="block text-[11px] text-ink-mute">{jaMonth(GALAXY_RELEASED[model])}発売（日本）{GALAXY_SPECS[model] && `・${GALAXY_SPECS[model].chip.replace(" for Galaxy", "")}`}</span>}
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

        {/* 目的・予算から探す（/pick/galaxy-…・/galaxy/budget/…）と比較ページ */}
        <section id="explore" className="my-6 scroll-mt-4">
          <h2 className="text-lg font-bold mb-3">目的から探す</h2>
          <div className="flex flex-wrap gap-2">
            {GALAXY_PICKS.map((p) => (
              <Link key={p.slug} href={pickPath(p.slug)}
                className="px-3.5 min-h-10 inline-flex items-center rounded-full text-sm font-bold bg-white border border-line text-ink-sub hover:border-brand-200 hover:text-brand-800">
                {p.title}
              </Link>
            ))}
          </div>
          <h2 className="text-lg font-bold mt-5 mb-3">予算から探す</h2>
          <div className="flex flex-wrap gap-2">
            {GALAXY_BUDGETS.map((max) => (
              <Link key={max} href={budgetPath(max, "galaxy")}
                className="px-3.5 min-h-10 inline-flex items-center rounded-full text-sm font-bold bg-white border border-line text-ink-sub hover:border-brand-200 hover:text-brand-800">
                {budgetLabel(max)}以下
              </Link>
            ))}
          </div>
          <h2 className="text-lg font-bold mt-5 mb-3">よく比べられる組</h2>
          <CompareCards pairs={FEATURED_COMPARES} prices={stats} />
          <h3 className="text-sm font-bold text-ink-sub mt-4 mb-2">ほかの比較</h3>
          <div className="flex flex-wrap gap-2">
            {COMPARE_PAIRS.filter(([a, b]) => isGalaxy(a) && !FEATURED_COMPARES.some(([x, y]) => x === a && y === b)).map(([a, b]) => (
              <Link key={comparePath(a, b)} href={comparePath(a, b)}
                className="px-3.5 min-h-10 inline-flex items-center gap-1 rounded-full text-sm font-bold bg-white border border-line text-ink-sub hover:border-brand-200 hover:text-brand-800">
                {a} <span className="text-ink-mute font-medium">vs</span> {b}
              </Link>
            ))}
          </div>
        </section>

        <GoodPicks models={pickModels} placement="good_pick_list" />
        {/* タブレット（2026-12-02〜）は別の一覧 */}
        <p className="my-4">
          <Link href="/galaxy-tab" className="font-bold text-brand-600 hover:underline underline-offset-4">タブレットは中古Galaxy Tabの相場一覧へ &rarr;</Link>
        </p>
        <p className="my-4">
          <Link href="/galaxy/guide" className="font-bold text-brand-600 hover:underline underline-offset-4">中古Galaxyの選び方 完全ガイド（S・A・Z Fold・Z Flip・キャリア版とSIMフリー） &rarr;</Link>
        </p>

        <section className="mt-8 pt-6 border-t border-line-soft space-y-2 text-xs text-ink-mute leading-relaxed">
          <p>{shopLabels(shops)}の中古Galaxy <strong>{total.toLocaleString()}件</strong>（2022年以降の機種）をまとめています。</p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
