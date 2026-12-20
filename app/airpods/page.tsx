import Link from "next/link";
import type { Metadata } from "next";
import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import AdDisclosure from "@/app/components/AdDisclosure";
import { getModelMarket } from "@/lib/marketStats";
import { hubSummary, hubWebPage, hubTitle } from "@/lib/hubSummary";
import { modelPagePath } from "@/lib/catalog";
import {
  AIRPODS_CATALOG,
  AIRPODS_COMPARE_URL,
  AIRPODS_IDENTIFY_URL,
  AIRPODS_INFO,
  AIRPODS_MODELS,
} from "@/lib/airpodsCatalog";
import { SITE_NAME, SITE_URL, OG_BASE } from "@/lib/site";
import { medianLabel, yen } from "@/lib/format";
import { shopLabels, type Shop } from "@/lib/shops";
import { activeAirpodsShops } from "@/lib/activeShops";

// 中古Apple AirPods（Pro / 無印 / Max）の機種一覧（2026-12-03〜）。在庫はビルド（1日4回）のたびに更新
export const dynamic = "force-static"; // 静的書き出し: ビルド時に1回だけ作る（作り直しは1日4回のビルド）

const TITLE = "中古AirPodsの相場・最安値を世代別に比較（Pro・Max・第2〜5世代）【毎日更新】";

const describe = (shops: Shop[]) =>
  `中古Apple AirPods（AirPods Pro・AirPods・AirPods Max）の相場（中央値）・最安値・在庫数を世代・端子別に比較。片耳のみ・充電ケース単品は除外し、本体セットだけを${shops.length > 0 ? `${shopLabels(shops.slice(0, 3))}など${shops.length}店` : "大手中古ショップ"}の在庫から毎日更新。`;

export async function generateMetadata(): Promise<Metadata> {
  const market = await getModelMarket(AIRPODS_MODELS);
  const title = hubTitle("AirPods", AIRPODS_MODELS, market, TITLE);
  const description = describe(await activeAirpodsShops());
  const total = [...market.values()].reduce((n, r) => n + r.count, 0);
  return {
    title,
    description,
    alternates: { canonical: "/airpods" },
    // 在庫が1件もないあいだ（取り込み前）は noindex（/galaxy-watch・/surface 等と同じ。サイトマップにも入れない）
    robots: total === 0 ? { index: false, follow: true } : undefined,
    openGraph: { ...OG_BASE, title: `${title} | ${SITE_NAME}`, description, url: "/airpods" },
  };
}

const shortChip = (chip: string) =>
  chip.replace(/^Apple\s+/, "").replace("ヘッドフォンチップ", "チップ").replace("（各イヤーカップ）", "");

export default async function AirpodsIndexPage() {
  const [shops, stats] = await Promise.all([activeAirpodsShops(), getModelMarket(AIRPODS_MODELS)]);
  const total = [...stats.values()].reduce((n, r) => n + r.count, 0);
  const summary = hubSummary("AirPods", AIRPODS_MODELS, stats, shops.length);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "中古AirPodsの相場一覧", item: `${SITE_URL}/airpods` },
      ],
    },
    ...hubWebPage("中古AirPodsの相場一覧", "/airpods", summary),
  ];

  return (
    <div className="min-h-screen text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHeader label="AirPods" />

      <main className="max-w-[892px] mx-auto px-4 py-6">
        <nav aria-label="パンくずリスト" className="text-xs text-ink-mute mb-4">
          <Link href="/" className="hover:text-brand-800">トップ</Link>
          <span className="mx-2">›</span>
          <span className="text-ink-sub">中古AirPods</span>
        </nav>

        <h1 className="text-2xl md:text-3xl font-bold mb-1.5">中古AirPodsの相場・最安値（Pro・Max・第2〜5世代）</h1>
        {total > 0 ? (
          <p className="text-sm text-ink-sub mb-1.5">
            {shops.length}社・<strong>{total.toLocaleString()}件</strong>
          </p>
        ) : (
          <p className="text-sm text-ink-sub mb-1.5">在庫準備中</p>
        )}
        {summary && <p className="text-xs text-ink-mute mb-2 leading-relaxed">{summary}</p>}
        <AdDisclosure compact />

        {AIRPODS_CATALOG.map(({ series, models }, idx) => (
          <section key={series} className={idx === 0 ? "mt-4 mb-8" : "my-8"}>
            <h2 className="text-xl font-bold mb-3">{series}</h2>
            <div className="bg-white rounded-xl border border-line overflow-hidden">
              {models.map((model, i) => {
                const s = stats.get(model);
                const info = AIRPODS_INFO[model];
                const meta = [
                  `${info.year}年発売`,
                  shortChip(info.chip),
                  info.anc ? "ノイキャンあり" : "ノイキャンなし",
                  info.portShort,
                ].join("・");
                return (
                  <Link
                    key={model}
                    href={modelPagePath(model)}
                    className={`grid grid-cols-[auto_auto_1fr] md:grid-cols-[1fr_8.5rem_7.5rem_4.5rem] gap-x-5 gap-y-1.5 px-5 py-3 hover:bg-ground items-center ${i > 0 ? "border-t border-line-soft" : ""}`}
                  >
                    <span className="min-w-0 col-span-3 md:col-span-1">
                      <span className="block font-bold text-ink">{model} <span className="text-gray-300">›</span></span>
                      <span className="block text-[11px] text-ink-mute">{meta}</span>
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

        <section className="mt-8 pt-6 border-t border-line-soft space-y-2 text-xs text-ink-mute leading-relaxed">
          {total > 0 ? (
            <p>
              {shopLabels(shops)}の中古AirPods <strong>{total.toLocaleString()}件</strong>を世代・端子別にまとめています。機種名から、状態ランク別・ショップ別の最安値へ。
            </p>
          ) : (
            <p>
              中古AirPods（AirPods Pro・AirPods・AirPods Max）の在庫取り込みを準備しています。
            </p>
          )}
          <p>
            掲載しているのは左右イヤホンと充電ケースが揃った本体セット（AirPods Max は本体）のみです。
            片耳のみ・充電ケース単品・欠品あり・保護ケースやイヤーチップなどの付属品・AirPods（第1世代）は除外しています。
            AirPods はバッテリー最大容量（%）の記載がない店が多いため、状態ランクと保証期間を確認して選ぶのがおすすめです。
          </p>
          <p>
            発売年・搭載チップ・ノイズキャンセリングの有無・充電端子は Apple 公式ページで確認した値です。出典: Apple「<a href={AIRPODS_IDENTIFY_URL} target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">AirPods のモデルを調べる</a>」「<a href={AIRPODS_COMPARE_URL} target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">AirPods を比較する</a>」。
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
