import type { Metadata } from "next";
import { getModelMarket } from "@/lib/marketStats";
import { hubTitle } from "@/lib/hubSummary";
import AndroidIndexView, { ANDROID_HUB, androidDescribe } from "@/app/components/AndroidIndexView";
import { SITE_NAME, OG_BASE } from "@/lib/site";
import { activeGalaxyTabShops } from "@/lib/activeShops";

// 中古Galaxy Tab（Samsung のタブレット）の機種一覧（2026-12-02〜）。在庫はビルド（1日4回）のたびに更新。中身は app/components/AndroidIndexView.tsx
export const dynamic = "force-static"; // 静的書き出し: ビルド時に1回だけ作る（作り直しは1日4回のビルド）

const TITLE = "中古Galaxy Tabの相場・最安値を機種別に比較【毎日更新】";

export async function generateMetadata(): Promise<Metadata> {
  const hub = ANDROID_HUB["galaxy-tab"];
  const market = await getModelMarket([...hub.models]);
  const title = hubTitle("Galaxy Tab", hub.models, market, TITLE);
  const description = androidDescribe("galaxy-tab", await activeGalaxyTabShops());
  const total = [...market.values()].reduce((n, r) => n + r.count, 0);
  return {
    title,
    description,
    alternates: { canonical: hub.path },
    // 在庫が1件もないあいだ（取り込み前）は noindex（/galaxy-watch と同じ。サイトマップにも入れない）
    robots: total === 0 ? { index: false, follow: true } : undefined,
    openGraph: { ...OG_BASE, title: `${title} | ${SITE_NAME}`, description, url: hub.path },
  };
}

export default function GalaxyTabIndexPage() {
  return <AndroidIndexView kind="galaxy-tab" />;
}
