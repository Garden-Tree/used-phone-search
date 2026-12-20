import Link from "next/link";
import type { Metadata } from "next";
import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import AdDisclosure from "@/app/components/AdDisclosure";
import { getModelMarket } from "@/lib/marketStats";
import { hubSummary, hubWebPage, hubTitle } from "@/lib/hubSummary";
import { modelPagePath } from "@/lib/catalog";
import {
  SURFACE_CATALOG,
  SURFACE_INFO,
  SURFACE_LIFECYCLE_URL,
  SURFACE_MODELS,
  SURFACE_OS_URL,
  SURFACE_SKU_URL,
  surfaceJaMonth,
} from "@/lib/surfaceCatalog";
import { SITE_NAME, SITE_URL, OG_BASE } from "@/lib/site";
import { medianLabel, yen } from "@/lib/format";
import { shopLabels, type Shop } from "@/lib/shops";
import { activeSurfaceShops } from "@/lib/activeShops";

// 中古Microsoft Surface（Pro / Laptop / Laptop Go / Go）の機種一覧（2026-12-02〜）。在庫はビルド（1日4回）のたびに更新
export const dynamic = "force-static"; // 静的書き出し: ビルド時に1回だけ作る（作り直しは1日4回のビルド）

const TITLE = "中古Surfaceの相場・最安値を機種別に比較（Pro・Laptop・Go）【毎日更新】";

const describe = (shops: Shop[]) =>
  `中古Microsoft Surface（Surface Pro・Surface Laptop・Surface Laptop Go・Surface Go。Windows 11 対応モデル）の相場（中央値）・最安値・在庫数を機種別に比較。${shops.length > 0 ? `${shopLabels(shops.slice(0, 3))}など${shops.length}店` : "大手中古ショップ"}の在庫から毎日更新。`;

export async function generateMetadata(): Promise<Metadata> {
  const market = await getModelMarket(SURFACE_MODELS);
  const title = hubTitle("Surface", SURFACE_MODELS, market, TITLE);
  const description = describe(await activeSurfaceShops());
  const total = [...market.values()].reduce((n, r) => n + r.count, 0);
  return {
    title,
    description,
    alternates: { canonical: "/surface" },
    // 在庫が1件もないあいだ（取り込み前）は noindex（/galaxy-watch 等と同じ。サイトマップにも入れない）
    robots: total === 0 ? { index: false, follow: true } : undefined,
    openGraph: { ...OG_BASE, title: `${title} | ${SITE_NAME}`, description, url: "/surface" },
  };
}

export default async function SurfaceIndexPage() {
  const [shops, stats] = await Promise.all([activeSurfaceShops(), getModelMarket(SURFACE_MODELS)]);
  const total = [...stats.values()].reduce((n, r) => n + r.count, 0);
  const summary = hubSummary("Surface", SURFACE_MODELS, stats, shops.length);
  const nowYm = new Date().toISOString().slice(0, 7);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "中古Surfaceの相場一覧", item: `${SITE_URL}/surface` },
      ],
    },
    ...hubWebPage("中古Surfaceの相場一覧", "/surface", summary),
  ];

  return (
    <div className="min-h-screen text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHeader label="Surface" />

      <main className="max-w-[892px] mx-auto px-4 py-6">
        <nav aria-label="パンくずリスト" className="text-xs text-ink-mute mb-4">
          <Link href="/" className="hover:text-brand-800">トップ</Link>
          <span className="mx-2">›</span>
          <span className="text-ink-sub">中古Surface</span>
        </nav>

        <h1 className="text-2xl md:text-3xl font-bold mb-1.5">中古Surfaceの相場・最安値（Pro・Laptop・Go）</h1>
        {total > 0 ? (
          <p className="text-sm text-ink-sub mb-1.5">
            {shops.length}社・<strong>{total.toLocaleString()}件</strong>
          </p>
        ) : (
          <p className="text-sm text-ink-sub mb-1.5">在庫準備中</p>
        )}
        {summary && <p className="text-xs text-ink-mute mb-2 leading-relaxed">{summary}</p>}
        <AdDisclosure compact />

        {SURFACE_CATALOG.map(({ series, models }, idx) => (
          <section key={series} className={idx === 0 ? "mt-4 mb-8" : "my-8"}>
            <h2 className="text-xl font-bold mb-3">{series}</h2>
            <div className="bg-white rounded-xl border border-line overflow-hidden">
              {models.map((model, i) => {
                const s = stats.get(model);
                const info = SURFACE_INFO[model];
                const supportActive = info.supportEnd >= nowYm;
                const meta = [
                  `${surfaceJaMonth(info.released)}発売`,
                  info.screen,
                  supportActive
                    ? `更新${surfaceJaMonth(info.supportEnd)}まで`
                    : `更新終了（${surfaceJaMonth(info.supportEnd)}）`,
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
              {shopLabels(shops)}の中古Surface <strong>{total.toLocaleString()}件</strong>を機種別にまとめています。機種名から、メモリ・ストレージ別、状態ランク別の最安値へ。
            </p>
          ) : (
            <p>
              中古Surface（Pro・Laptop・Laptop Go・Go）の在庫取り込みを準備しています。
            </p>
          )}
          <p>
            載せているのは、Windows 11 に対応する主要モデルです
            （Microsoft Learn「<a href={SURFACE_OS_URL} target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">Surface でサポートされているオペレーティング システム</a>」）。
            Surface Pro・Go はキーボード（タイプカバー）が別売りの在庫が多いため、付属品の有無を各店の商品ページで確認してください。
            ほかの Windows ノートパソコンは<Link href="/pc" className="underline hover:text-brand-800">中古パソコンの一覧</Link>へ。
          </p>
          <p>
            発売年月・ドライバーおよびファームウェアのサービス終了年月・画面サイズは Microsoft 公式ドキュメントで確認した値です。出典: Microsoft Learn「<a href={SURFACE_LIFECYCLE_URL} target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">Surface デバイス ドライバーとファームウェアのライフサイクル</a>」「<a href={SURFACE_OS_URL} target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">Surface でサポートされているオペレーティング システム</a>」「<a href={SURFACE_SKU_URL} target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">Surface システム SKU リファレンス</a>」。
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
