import type { MetadataRoute } from "next";
import { ALL_DEVICE_PAGE_MODELS, modelPagePath } from "@/lib/catalog";
import { WEAR_HUB } from "@/app/components/WearIndexView";
import { SURFACE_MODELS } from "@/lib/surfaceCatalog";
import { AIRPODS_MODELS } from "@/lib/airpodsCatalog";
import { GALAXY_TAB_MODELS } from "@/lib/galaxyTabCatalog";
import { COMPARE_PAIRS, comparePath } from "@/lib/compare";
import { PICKS, pickPath } from "@/lib/picks";
import { BUDGETS, GALAXY_BUDGETS, IPAD_BUDGETS, PIXEL_BUDGETS, SUMAHO_BUDGETS, budgetPath, sumahoBudgetPath } from "@/lib/budgets";
import { isSumahoIndexable } from "@/lib/budgetStats";
import { getModelStockCounts, isCompareIndexable, COMPARE_MIN_STOCK } from "@/lib/compareStock";
import { SITE_URL } from "@/lib/site";
import { reportMonths, reportPublished } from "@/lib/monthlyReport";
import prisma from "@/lib/prisma";
import { getPcItems, pcBudgetPath, PC_BUDGETS, PC_BUDGET_MIN_INDEX_ITEMS, PC_MIN_INDEX_ITEMS } from "@/lib/pcInventory";
import { rethrowDuringBuild } from "@/lib/buildGuard";
import { KAITORI_MIN_SHOPS, kaitoriModels, kaitoriPath } from "@/lib/kaitoriModel";

// ビルドのたびに作る（lastmod を在庫の更新に合わせるため）
export const dynamic = "force-static"; // 静的書き出し: ビルド時に1回だけ作る（作り直しは1日3回のビルド）

/**
 * 在庫を最後に取り込んだ時刻。在庫から作るページはどれも、この時刻に中身が変わる。
 * 以前は全 URL を「サイトマップを作った時刻」にしていて、Google には更新の手がかりにならなかった（ideas/2026-09-30.md）。
 * 集計は DB 側で1行だけ返る（Neon の転送量はほぼ増えない）。DB に届かないときは lastmod を付けない
 */
async function lastIngestedAt(): Promise<Date | undefined> {
  try {
    const r = await prisma.deviceInventory.aggregate({ _max: { updatedAt: true } });
    return r._max.updatedAt ?? undefined;
  } catch (error) {
    rethrowDuringBuild(error);
    return undefined;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = await lastIngestedAt();
  const reports = reportMonths();

  // 在庫が少ない比較ページ（どちらかが COMPARE_MIN_STOCK 件未満）は noindex なのでサイトマップからも外す
  const comparePairs: typeof COMPARE_PAIRS = [];
  for (const pair of COMPARE_PAIRS) if (await isCompareIndexable(pair[0], pair[1])) comparePairs.push(pair);
  console.log(`[compare] 比較ページ ${COMPARE_PAIRS.length} 件のうち、在庫が ${COMPARE_MIN_STOCK} 件未満で noindex・サイトマップ除外: ${COMPARE_PAIRS.length - comparePairs.length} 件`);

  // 在庫ゼロの機種ページは noindex なのでサイトマップからも外す（在庫が戻れば次のビルドで載る）
  const stockCounts = await getModelStockCounts();
  const modelPages: MetadataRoute.Sitemap = ALL_DEVICE_PAGE_MODELS.filter((model) => (stockCounts.get(model) ?? 0) > 0).map((model) => ({
    url: `${SITE_URL}${modelPagePath(model)}`,
    lastModified,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  // スマホ全体の予算別ページは、更新が続く機種が少ない予算（noindex）をサイトマップから外す
  const sumahoIndexable: number[] = [];
  for (const max of SUMAHO_BUDGETS) if (await isSumahoIndexable(max)) sumahoIndexable.push(max);

  return [
    { url: SITE_URL, lastModified, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/iphone`, lastModified, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/iphone/price-factors`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/iphone/where-to-buy`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/sim`, lastModified, changeFrequency: "daily", priority: 0.7 },
    // 月次の相場レポート: 終わった月があるときだけ（一覧はレポートが1本もない間は noindex）。終わった月の中身は変わらないので lastmod は公開日（翌月1日）
    ...(reports.length
      ? [
          { url: `${SITE_URL}/iphone/report`, lastModified: new Date(reportPublished(reports[0])), changeFrequency: "monthly" as const, priority: 0.6 },
          ...reports.map((ym) => ({ url: `${SITE_URL}/iphone/report/${ym}`, lastModified: new Date(reportPublished(ym)), changeFrequency: "monthly" as const, priority: 0.6 })),
        ]
      : []),
    { url: `${SITE_URL}/ipad`, lastModified, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/ipad/ipad-mini-new-vs-used`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/mac/macbook-pro-m6-new-vs-used`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/iphone/how-long`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/iphone/bank-app`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/iphone/guide`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/iphone/resale-value`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/iphone/kaitori`, lastModified, changeFrequency: "weekly", priority: 0.7 },
    // 機種ごとの買取価格（11/3〜）。比べられる店が足りない機種は noindex なので入れない
    ...(await kaitoriModels()).filter((k) => k.shops >= KAITORI_MIN_SHOPS).map((k) => ({ url: `${SITE_URL}${kaitoriPath(k.model)}`, lastModified, changeFrequency: "weekly" as const, priority: 0.6 })),
    { url: `${SITE_URL}/iphone/battery`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/ipad/how-long`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/ipad/guide`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/pixel/how-long`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/pixel`, lastModified, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/pixel/guide`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/galaxy`, lastModified, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/galaxy/guide`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/mac`, lastModified, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/mac/guide`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/xperia`, lastModified, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/aquos`, lastModified, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/oppo`, lastModified, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/xiaomi`, lastModified, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/watch`, lastModified, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/watch/guide`, lastModified, changeFrequency: "daily", priority: 0.7 },
    // Galaxy Watch・Pixel Watch の一覧（2026-11-13〜）。在庫が1件もないあいだ（取り込み前）は noindex なので入れない
    ...(["galaxy-watch", "pixel-watch"] as const)
      .filter((kind) => WEAR_HUB[kind].models.some((m) => (stockCounts.get(m) ?? 0) > 0))
      .map((kind) => ({ url: `${SITE_URL}${WEAR_HUB[kind].path}`, lastModified, changeFrequency: "daily" as const, priority: 0.8 })),
    // Surface の一覧（2026-12-02〜）。在庫が1件もないあいだ（取り込み前）は noindex なので入れない
    ...(SURFACE_MODELS.some((m) => (stockCounts.get(m) ?? 0) > 0) ? [{ url: `${SITE_URL}/surface`, lastModified, changeFrequency: "daily" as const, priority: 0.8 }] : []),
    // AirPods の一覧（2026-12-03〜）。在庫が1件もないあいだ（取り込み前）は noindex なので入れない
    ...(AIRPODS_MODELS.some((m) => (stockCounts.get(m) ?? 0) > 0) ? [{ url: `${SITE_URL}/airpods`, lastModified, changeFrequency: "daily" as const, priority: 0.8 }] : []),
    // Galaxy Tab の一覧（2026-12-02〜）。在庫が1件もないあいだは noindex なので入れない
    ...(GALAXY_TAB_MODELS.some((m) => (stockCounts.get(m) ?? 0) > 0) ? [{ url: `${SITE_URL}/galaxy-tab`, lastModified, changeFrequency: "daily" as const, priority: 0.8 }] : []),
    // 中古パソコン（2026-10-27〜）。在庫が少ないあいだ（取り込み前）は noindex なので入れない
    ...(await (async () => {
      const pc = await getPcItems();
      if (pc.length < PC_MIN_INDEX_ITEMS) return [];
      // 予算別は、予算内の在庫（ノート・訳あり以外・Windows 11 対応）が足りるページだけ（ページの noindex と同じ条件）
      const budgets = PC_BUDGETS.filter(
        (max) => pc.filter((p) => p.formFactor === "note" && p.price <= max && p.conditionRank !== "J" && p.win11).length >= PC_BUDGET_MIN_INDEX_ITEMS,
      );
      return [
        { url: `${SITE_URL}/pc`, lastModified, changeFrequency: "daily" as const, priority: 0.7 },
        ...budgets.map((max) => ({ url: `${SITE_URL}${pcBudgetPath(max)}`, lastModified, changeFrequency: "daily" as const, priority: 0.6 })),
      ];
    })()),
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.3 },
    ...PICKS.map((p) => ({
      url: `${SITE_URL}${pickPath(p.slug)}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...BUDGETS.map((max) => ({
      url: `${SITE_URL}${budgetPath(max)}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...IPAD_BUDGETS.map((max) => ({
      url: `${SITE_URL}${budgetPath(max, "ipad")}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...PIXEL_BUDGETS.map((max) => ({
      url: `${SITE_URL}${budgetPath(max, "pixel")}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...GALAXY_BUDGETS.map((max) => ({
      url: `${SITE_URL}${budgetPath(max, "galaxy")}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...sumahoIndexable.map((max) => ({
      url: `${SITE_URL}${sumahoBudgetPath(max)}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...modelPages,
    ...comparePairs.map(([a, b]) => ({
      url: `${SITE_URL}${comparePath(a, b)}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];
}
