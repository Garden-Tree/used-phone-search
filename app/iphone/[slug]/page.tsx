import GeoSaleNote, { hasGeoSale } from "@/app/components/GeoSaleNote";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowDown, Check, ChevronDown } from "lucide-react";
import { DeviceList, type Device } from "@/app/components/DeviceCard";
import CheapestRows from "@/app/components/CheapestRows";
import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import VideoEmbed from "@/app/components/VideoEmbed";
import { videoForModel } from "@/lib/videos";
import { REPAIR_STATUS_TEXT, repairStatus } from "@/lib/appleVintage";
import { appleRepair } from "@/lib/appleRepairPrices";
import {
  ALL_CATALOG_MODELS,
  ALL_DEVICE_PAGE_MODELS,
  ALL_PAGE_MODELS,
  IPHONE_CATALOG,
  badgesOf,
  DEVICE_HUB,
  deviceOf,
  isIpad,
  modelPagePath,
  modelToSlug,
  seriesOf,
  siblingModels,
  slugToModel,
} from "@/lib/catalog";
import { getBatteryRows, getMedianAt, getMemorySsdRankMatrix, getModelStats, getStorageMedians, getStorageRankMatrix, macCellKey, type MemorySsdRankMatrix, type PriceRow, type StorageRankMatrix } from "@/lib/modelStats";
import { MAC_DESKTOP_INFO, MAC_INFO } from "@/lib/macCatalog";
import { SURFACE_INFO, SURFACE_LIFECYCLE_URL, SURFACE_OS_URL, SURFACE_SKU_URL, isSurfaceSupported, surfaceJaMonth } from "@/lib/surfaceCatalog";
import { WATCH_INFO, WATCHOS27_IPHONE, isWatchOS27 } from "@/lib/watchCatalog";
import { GALAXY_WATCH_INFO, GALAXY_WATCH_SOURCE } from "@/lib/galaxyWatchCatalog";
import { PIXEL_WATCH_INFO, PIXEL_WATCH_SOURCE } from "@/lib/pixelWatchCatalog";
import { AIRPODS_COMPARE_URL, AIRPODS_IDENTIFY_URL, AIRPODS_INFO } from "@/lib/airpodsCatalog";
import { GALAXY_TAB_INFO, galaxyTabSupportUrl } from "@/lib/galaxyTabCatalog";
import { SPEC_ROWS, specOf, specSourceName, specUrl } from "@/lib/iphoneSpecs";
import { IPADOS27_MODELS } from "@/lib/ipadSpecs";
import { PIXEL_INFO, jaMonth, updateUntil, updateYearsLeft } from "@/lib/pixelCatalog";
import { GALAXY_RELEASED } from "@/lib/galaxyCatalog";
import { androidInfoOf, codeRows, isAndroidJp, releasedSentence, supportSentence, updateRows, updateSource } from "@/lib/androidInfo";
import { comparePath, comparesFor } from "@/lib/compare";
import { getPriceHistory } from "@/lib/priceHistory";
import { BUDGET_NAMES, budgetLabel, budgetPath, type BudgetDevice } from "@/lib/budgets";
import { smallestBudgetFor } from "@/lib/budgetStats";
import PriceHistoryChart from "@/app/components/PriceHistoryChart";
import PriceBand from "@/app/components/PriceBand";
import StatTiles from "@/app/components/StatTiles";
import HeatCells, { type HeatRow } from "@/app/components/HeatCells";
import ShopBars from "@/app/components/ShopBars";
import StackedBar from "@/app/components/StackedBar";
import Sparkline, { recentPoints } from "@/app/components/Sparkline";
import InspectionTips, { inspectionTips } from "@/app/components/InspectionTips";
import { getGoodDevice, getMissingChargerCount, getYearWarrantyDevice } from "@/lib/modelBest";
import ChargerNote from "@/app/components/ChargerNote";
import PickSummary from "@/app/components/PickSummary";
import PickPair from "@/app/components/PickPair";
import { getBuyNowStats } from "@/lib/buyNow";
import { getBreakdown, getRankSMax, getShopBars, type Breakdown, type ShopBarRow } from "@/lib/modelBreakdown";
import { SITE_NAME, SITE_URL, OG_BASE } from "@/lib/site";
import { medianLabel, yen, storageLabel } from "@/lib/format";
import { findShop, shopsFor } from "@/lib/shops";
import { appleCheckedJa, applePriceSource, newVsUsed } from "@/lib/applePrices";
import { newVsUsedOfficial, officialCheckedJa, officialPriceSource } from "@/lib/officialPrices";
import NewVsUsedSection from "@/app/components/NewVsUsedSection";
import RepairOrReplace from "@/app/components/RepairOrReplace";
import BuybackPrices from "@/app/components/BuybackPrices";
import { getModelBuyback } from "@/lib/buybackPrices";
import IpadGuide from "@/app/components/IpadGuide";
import { buildFaq, buildSummary, modelDescription } from "@/lib/modelFaq";
import { BUYBACK_PROGRAMS, INSURANCE_PROGRAMS, REPAIR_PROGRAMS } from "@/lib/buyback";
import ModelGuide, { type SourceItem } from "@/app/components/ModelGuide";
import PriceWeeklyTable from "@/app/components/PriceWeeklyTable";
import StorageMedianTable from "@/app/components/StorageMedianTable";
import { buyFacts, buyVerdict, type BuyFact, dailyRows, monthlyRows, moveOf, seriesFor, trendOf, weeklyRows } from "@/lib/modelGuide";
import { sameBudgetModels } from "@/lib/sameBudget";
import { buildDay, screenPeers, watchPeers } from "@/lib/peerMarkets";
import { WatchGenerations, WatchOs27Line } from "@/app/components/WatchPeerTables";
import ScreenPeers from "@/app/components/ScreenPeers";
import { SIM_PLANS } from "@/lib/simPlans";
import SimTile from "@/app/components/SimTile";
import ModelSimCalc from "@/app/components/ModelSimCalc";
import { nextGeneration } from "@/lib/nextGeneration";
import { kaitoriPath } from "@/lib/kaitoriModel";
import { searchRel } from "@/lib/searchRel";

// スクレイパーの後にビルドするので、在庫はその時点のもの

/**
 * Google の表示減の検証で 10/19 の版の構成に近づける機種（11/12〜12/10）。
 * 12/10 判定で終了: iPad Pro 11 第3世代は表示 55→2（10/15-11/11 → 11/13-12/7）で、軽くしても戻らなかった（サイト全体は -42%）。いまは空
 */
const LEGACY_LAYOUT_MODELS = new Set<string>();

/** 選び方ガイド（/<種類>/guide）がある種類と、その呼び名 */
const GUIDE_KINDS: Partial<Record<string, string>> = { iphone: "iPhone", ipad: "iPad", mac: "Mac", watch: "Apple Watch", galaxy: "Galaxy", pixel: "Pixel" };

export const dynamic = "force-static"; // 静的書き出し: ビルド時に1回だけ作る（作り直しは1日3回のビルド）

// カタログ外のslugは404
export const dynamicParams = false;

export function generateStaticParams() {
  return ALL_PAGE_MODELS.map((model) => ({ slug: modelToSlug(model) }));
}

type Props = { params: Promise<{ slug: string }> };

const searchHref = (model: string, extra: Record<string, string> = {}) =>
  `/search?${new URLSearchParams({ model, ...extra }).toString()}`;

// 見出しに最安値と新品の価格を入れる機種（試し）。Google は title でなく h1 を検索結果に出している（ideas/2026-11-04.md）
const H1_PRICE_MODELS = new Set(["iPhone 18 Pro"]);

// title・description に容量ごとの相場（中央値）と件数を入れる試し（11/25〜・ideas/2026-11-19-growth.md の打ち手3）。
// ChatGPT の答えは容量ごとの幅で、引用されているサイトは description に「最安〜・相場」の2つの数字や容量ごとの相場を置いている
const CAPACITY_META_MODELS = new Set(["iPhone 15 Pro"]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const model = slugToModel(slug);
  if (!model) return {};

  const stats = await getModelStats(model);
  // 検索は「機種名 中古 最安値」がほとんどなので、タイトルに最安値の金額を入れる（10/17〜。在庫がないときは従来の形）。
  // 公式で新品を売っている機種は「相場」の代わりに新品との差（いちばん小さい容量の最安と公式価格）を入れる（10/23〜。
  // 18 Pro Max などの新しい機種は表示が多いのに 10位前後でクリックが少なく、新品との差を知りたい検索が多いと見た）
  const nv = stats.count === 0 ? [] : deviceOf(model) === "iphone" ? newVsUsed(model, stats.byStorage) : newVsUsedOfficial(model, stats.byStorage);
  const nvMin = nv[0];
  const tail = !nvMin ? "相場" : H1_PRICE_MODELS.has(model) ? `新品は${yen(nvMin.newPrice)}` : nvMin.diff > 0 ? `新品より${yen(nvMin.diff)}安い` : `新品${yen(nvMin.newPrice)}と比較`;
  // 末尾は年月（11/10〜。ChatGPT が引用した相場サイトは題に【2026年11月】。毎日更新は1日3回のビルドで月が変わればそのまま変わる）
  const ym = new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "long" }).replace(/\s/g, "");
  const title = stats.minPrice !== null ? `${model} 中古の最安値 ${yen(stats.minPrice)}〜｜${tail}【${ym}】` : `${model} 中古の相場・最安値【${ym}】`;
  let description = modelDescription(model, stats);
  let finalTitle = title;
  if (CAPACITY_META_MODELS.has(model) && stats.minPrice !== null && stats.medianPrice !== null) {
    // 容量は件数の多い順に3つまで取り、小さい順に並べる
    const rows = (await getStorageMedians(model)).filter((r) => r.medianPrice !== null && r.count >= 5).sort((a, b) => b.count - a.count).slice(0, 3).sort((a, b) => a.storage - b.storage);
    finalTitle = `${model} 中古の最安値 ${yen(stats.minPrice)}〜・相場 ${yen(stats.medianPrice)}（${storageLabel(stats.medianStorage ?? 0, model)}）【${ym}】`;
    if (rows.length >= 2) {
      const caps = rows.map((r) => `${storageLabel(r.storage, model)} ${yen(r.medianPrice!)}（${r.count.toLocaleString()}件）`).join("・");
      description = `${model}の中古相場（中央値）は${caps}。最安は${yen(stats.minPrice)}〜。${stats.shopCount}店の${stats.count.toLocaleString()}件を容量・状態ランク・バッテリーで比較（毎日更新）。`;
    }
  }
  const path = modelPagePath(model);

  return {
    title: finalTitle,
    description,
    alternates: { canonical: path },
    openGraph: { ...OG_BASE, title: `${finalTitle} | ${SITE_NAME}`, description, url: path },
    // 在庫ゼロの薄いページはインデックスさせない
    robots: stats.count === 0 ? { index: false, follow: true } : undefined,
  };
}

const CARD = "bg-white border border-line rounded-xl";
const LINK = "text-brand-600 hover:text-brand-800";

/** 折りたたみ1つ分（ネイティブの details）。中身は閉じていても HTML に入る */
function Accordion({ title, hint, badge, children, open }: { title: string; hint?: string; badge?: number; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-line-soft last:border-b-0">
      <summary className="min-h-12 flex items-center justify-between gap-3 px-3.5 text-sm cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-ground">
        <span className="flex items-center gap-2.5">
          {badge !== undefined && (
            <span className="w-7 h-7 rounded-lg bg-inspect-50 border border-inspect-line text-inspect-700 flex items-center justify-center text-xs font-bold" aria-hidden="true">{badge}</span>
          )}
          <span className="font-bold">{title}</span>
        </span>
        <span className="flex items-center gap-1 text-xs text-ink-mute">
          {hint}
          <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" aria-hidden="true" />
        </span>
      </summary>
      <div className="px-3.5 pb-3.5">{children}</div>
    </details>
  );
}

/** 条件ごとの最安値の一覧（行がその条件の検索結果へのリンク） */
function PriceList({ rows, labelOf, hrefOf, baseline, note }: {
  rows: PriceRow[];
  labelOf: (key: string) => string;
  hrefOf: (key: string) => string;
  /** 渡すと、最安値の下に「この値段との差」を出す */
  baseline?: number | null;
  note?: string;
}) {
  if (rows.length === 0) return <p className="text-xs text-ink-mute">在庫がありません。</p>;
  return (
    <div>
      {rows.map((r) => (
        <Link key={r.key} href={hrefOf(r.key)} rel={searchRel(hrefOf(r.key))} className="flex items-center justify-between gap-3 py-2.5 border-t border-line-soft first:border-t-0 hover:bg-ground">
          <span className="flex flex-col min-w-0">
            <span className="text-[13px] font-bold">{labelOf(r.key)}</span>
            <span className="text-[11px] text-ink-mute">{r.count.toLocaleString()}件</span>
          </span>
          <span className="text-right whitespace-nowrap">
            <span className="text-[15px] font-bold text-price">{yen(r.minPrice)}</span>
            {baseline != null && (
              <span className="block text-[11px] text-ink-mute">
                {r.minPrice > baseline ? `+${(r.minPrice - baseline).toLocaleString()}円` : "最安値と同じ"}
              </span>
            )}
          </span>
        </Link>
      ))}
      {note && <p className="pt-2 border-t border-line-soft text-[11px] text-ink-mute leading-relaxed">{note}</p>}
    </div>
  );
}


// ランクの意味は目安（基準は店ごとに違う）。S・A・B・C 以外は説明を付けない
const RANK_HINT: Record<string, string> = { S: "未使用・新品同様", A: "美品", B: "小傷あり", C: "目立つ傷" };

/** 容量（Apple Watch はサイズ）× ランクの最安値 → ヒートマップの行。セルは今までと同じ検索へのリンク */
function storageHeat(model: string, matrix: StorageRankMatrix): HeatRow[] {
  return matrix.storages.map((st) => ({
    label: storageLabel(st, model),
    cells: matrix.ranks.map((r) => {
      const cell = matrix.cells.get(`${st}:${r}`);
      return cell ? { minPrice: cell.minPrice, count: cell.count, href: searchHref(model, { storage: String(st), rank: r }) } : null;
    }),
  }));
}

/** MacBook のメモリ／SSD × ランクの最安値 → ヒートマップの行（メモリ・SSD は購入後に増やせない） */
function memorySsdHeat(model: string, matrix: MemorySsdRankMatrix): HeatRow[] {
  return matrix.combos.map((c) => ({
    label: `${c.memoryGB ? `${c.memoryGB}GB / ` : ""}${storageLabel(c.storage)}`,
    cells: matrix.ranks.map((r) => {
      const cell = matrix.cells.get(macCellKey(c.memoryGB, c.storage, r));
      return cell
        ? { minPrice: cell.minPrice, count: cell.count, href: searchHref(model, { ...(c.memoryGB ? { memory: String(c.memoryGB) } : {}), storage: String(c.storage), rank: r }) }
        : null;
    }),
  }));
}


// 店によってバッテリーの表記が違うので、表の数え方を短く書いておく（lib/shops.ts の battery）
// 注記に出すのは、その機種を扱っている店だけ（Pixel は3店など）
function batteryNote(model: string): string {
  const shops = shopsFor(model);
  const labelsWith = (battery: string) => shops.filter((s) => s.battery === battery).map((s) => s.label).join("・");
  const over80 = labelsWith("over80");
  const none = labelsWith("none");
  return `未使用品を含む。${over80 ? `${over80}は80%の行だけ。` : ""}${none ? `${none}は未使用品だけ。` : ""}`;
}

/** 最安の個体を一言で（「ランクC・バッテリー80%未満」など）。電池の表記は在庫の行（DeviceCard）と同じ考え方 */
function describeDevice(d: Device): string {
  const h = d.batteryHealth;
  let bat = "";
  if (h !== null) {
    if (h === 100) bat = "・バッテリー100%";
    else if (findShop(d.shopName)?.battery === "over80") bat = h >= 80 ? "・バッテリー80%以上" : "・バッテリー80%未満";
    else bat = `・バッテリー${h}%`;
  }
  return `ランク${d.conditionRank}${bat}`;
}


/** 段組み（columns-2）の中の1枚: 途中で折らず、下に余白 */
export default async function ModelPage({ params }: Props) {
  const { slug } = await params;
  const model = slugToModel(slug);
  if (!model) notFound();

  const device = deviceOf(model);
  // MacBook（2026-10-15〜）: 容量×ランクの代わりにメモリ／SSD×ランク、結論はバッテリーの条件なし、予算別ページはまだない
  const mac = device === "mac";
  // Microsoft Surface（2026-12-02〜）: MacBook と同じくメモリ／ストレージ×ランク、バッテリーの条件なし、予算別・買取・回線は出さない
  const surface = device === "surface";
  // Apple Watch（2026-10-15〜）: サイズ（mm）×ランクの表、結論はバッテリーの条件なし（MacBook と同じ）、予算別・検品・買取・回線の枠は出さない
  // Galaxy Watch・Pixel Watch（2026-11-13〜）も同じ形（サイズ×ランク・バッテリーの条件なし）。watchOS・世代ごとの表など Apple Watch だけのものは appleWatch
  const appleWatch = device === "watch";
  const watch = appleWatch || device === "galaxy-watch" || device === "pixel-watch";
  // Apple AirPods（2026-12-03〜）: storage=0 統一（容量なし）、結論はバッテリーの条件なし（Mac/Watch と同じ）、予算別・検品・買取・回線の枠は出さない
  const airpods = device === "airpods";
  const noBatteryFilter = mac || surface || watch || airpods;
  // Xperia・AQUOS・Apple Watch（2026-10-15〜）・OPPO・Xiaomi（2026-11-12〜）・Surface（2026-12-02〜）・AirPods（2026-12-03〜）・Galaxy Tab（2026-12-02〜）も予算別ページはまだない
  const budgetDevice: BudgetDevice | null = device === "mac" || surface || airpods || device === "xperia" || device === "aquos" || watch || device === "oppo" || device === "xiaomi" || device === "galaxy-tab" ? null : device;
  const emptyMatrix: StorageRankMatrix = { storages: [], ranks: [], cells: new Map() };
  const [stats, historyRaw, batteryRows, storageRows, matrix, macMatrix, budget, goodDevice, statTiles, yearDevice] = await Promise.all([
    getModelStats(model),
    getPriceHistory(slug),
    airpods ? Promise.resolve([] as PriceRow[]) : getBatteryRows(model),
    airpods ? Promise.resolve([]) : getStorageMedians(model),
    mac || surface || airpods ? Promise.resolve(emptyMatrix) : getStorageRankMatrix(model),
    mac || surface ? getMemorySsdRankMatrix(model) : Promise.resolve(null),
    budgetDevice ? smallestBudgetFor(model, budgetDevice) : Promise.resolve(null),
    getGoodDevice(model, !noBatteryFilter),
    getBuyNowStats(model),
    getYearWarrantyDevice(model, !noBatteryFilter),
  ]);
  const goodMin = goodDevice?.price ?? null;
  // 今日の記録の件数は、いまの在庫の件数に合わせる（11/10〜。記録は取り込みの途中の時点なので、容量別の表と1件ずれていた）
  const todayIso = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
  const liveCount = (gb: number) => (gb === 0 ? stats.count : stats.byStorage.find((r) => Number(r.key) === gb)?.count);
  const history = Object.fromEntries(Object.entries(historyRaw).map(([k, pts]) => {
    const last = pts[pts.length - 1];
    const live = liveCount(Number(k));
    return [k, last && last.date === todayIso && live !== undefined ? [...pts.slice(0, -1), { ...last, count: live }] : pts];
  })) as typeof historyRaw;
  // 図の集計（在庫があるときだけ。どれも DB 側の groupBy / aggregate）
  const emptyBreakdown: Breakdown = { ranks: [], battery: { b90: 0, b85: 0, b80: 0, over80: 0, low: 0, unknown: 0 }, batteryKnown: 0, total: 0 };
  const [shopRows, breakdown, rankSMax]: [ShopBarRow[], Breakdown, number | null] = stats.count > 0
    ? await Promise.all([getShopBars(model), getBreakdown(model), getRankSMax(model)])
    : [[], emptyBreakdown, null];
  const heatRanks = (mac || surface) && macMatrix ? macMatrix.ranks : matrix.ranks;
  const heatRows = (mac || surface) && macMatrix ? memorySsdHeat(model, macMatrix) : storageHeat(model, matrix);
  const sparkPoints = recentPoints(history[0] ?? []);
  // Google の表示減の検証（11/12〜・ideas/2026-11-12.md「午後: 表示減の原因の検証」）: この機種だけ 10/19 の版の構成に近づける
  // （相場の推移・週ごと・同じ予算・出典のガイド・条件ごとの最安の3行・回線のタイルを出さない）。2週で GSC の表示が戻るかを見る。対照は iPad Pro 11インチ (第4世代)
  const legacyLayout = LEGACY_LAYOUT_MODELS.has(model);
  // 充電器が付かない在庫の件数（Galaxy Watch・Pixel Watch だけ。在庫の一覧の下に「充電器は別に必要です」を出す。2026-11-13〜）
  const missingChargerCount = stats.count > 0 && watch && !appleWatch ? await getMissingChargerCount(model) : 0;
  const spec = specOf(model);
  const macInfo = MAC_INFO[model];
  const deskInfo = MAC_DESKTOP_INFO[model];
  const surfaceInfo = SURFACE_INFO[model];
  const watchInfo = WATCH_INFO[model];
  // Galaxy Watch・Pixel Watch の基本情報（公式で確かめた値だけ。lib/galaxyWatchCatalog.ts・pixelWatchCatalog.ts）
  const galaxyWatchInfo = GALAXY_WATCH_INFO[model];
  const pixelWatchInfo = PIXEL_WATCH_INFO[model];
  const airpodsInfo = AIRPODS_INFO[model];
  // Galaxy Tab の基本情報（Samsung 日本の公式で確かめた値だけ。lib/galaxyTabCatalog.ts。2026-12-02〜）
  const galaxyTabInfo = GALAXY_TAB_INFO[model];
  const hub = DEVICE_HUB[device];
  const listPath = hub.path;
  // Mac デスクトップ（2026-11-15〜）は /mac の中の「Mac デスクトップ」の欄へ（パンくずの名前だけ変える。MacBook のページは今までどおり）
  const listName = deskInfo ? "中古Mac（MacBook・デスクトップ）" : hub.name;
  const pixel = PIXEL_INFO[model];
  const pixelUntil = updateUntil(model);
  // 保証の残り（ビルドのたびに作り直すので、その時点の年月で計算する）
  const nowYm = new Date().toISOString().slice(0, 7);
  const pixelLeft = updateYearsLeft(model, nowYm);
  // Xperia・AQUOS（2026-10-15〜）: メーカーの公式資料の値（型番・OS 更新・セキュリティ更新。lib/androidInfo.ts）
  const androidInfo = androidInfoOf(model);
  const androidUpdates = updateRows(model, nowYm);
  const androidCodes = codeRows(model);
  const series = seriesOf(model);
  const siblings = siblingModels(model);
  const path = modelPagePath(model);

  // 同じシリーズのチップ（カタログの並び順）
  const chipModels = [model, ...siblings].sort((a, b) => ALL_DEVICE_PAGE_MODELS.indexOf(a) - ALL_DEVICE_PAGE_MODELS.indexOf(b));

  // 前後のシリーズへの導線
  const seriesIdx = series ? IPHONE_CATALOG.indexOf(series) : -1;
  const neighborSeries = seriesIdx >= 0 ? [IPHONE_CATALOG[seriesIdx - 1], IPHONE_CATALOG[seriesIdx + 1]].filter(Boolean) : [];

  const hasStock = stats.count > 0;
  const cheapest5 = stats.cheapest.slice(0, 5);
  const cheapestDevice = stats.cheapest[0];
  const isIphone = deviceOf(model) === "iphone";
  const video = videoForModel(model);
  const has64GB = stats.byStorage.some((r) => r.key === "64");
  const tips = isIphone ? inspectionTips({ model, has64GB }) : [];
  const updatedText = stats.lastUpdated
    ? stats.lastUpdated.toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })
    : null;

  // 「いつまで使えるか」は、このページに出している確認済みの情報（Pixel のアップデート保証・iOS/iPadOS の対応）がある機種だけ
  const supportAnswer: string | null =
    pixel && pixelUntil && pixelLeft !== undefined
      ? (pixelLeft > 0
        ? `Google のアップデート保証は販売開始（${jaMonth(pixel.available)}）から${pixel.updateYears}年で、${jaMonth(pixelUntil)}までです（残り約${pixelLeft}年）。`
        : `Google のアップデート保証（販売開始から${pixel.updateYears}年・${jaMonth(pixelUntil)}まで）は終わっています。`)
      : isIpad(model)
        ? (IPADOS27_MODELS.has(model) ? `${model}は iPadOS 27 に対応しています。` : `${model}は iPadOS 27 には対応していません。`)
        : mac
          ? `${model}は macOS 27 Golden Gate に対応しています。`
        : surfaceInfo
          ? `${model}は Windows 11 に対応しています（Microsoft 公式）。ドライバーとファームウェアの更新期限は${surfaceJaMonth(surfaceInfo.supportEnd)}${surfaceInfo.supportEnd >= nowYm ? "まで" : "で終了"}です。`
        : appleWatch
          ? (isWatchOS27(model) ? `${model}は watchOS 27 に対応しています（Apple 公式）。使うには、${WATCHOS27_IPHONE}が必要です。` : `${model}は watchOS 27 には対応していません（Apple 公式）。`)
        : isAndroidJp(model)
          ? supportSentence(model, nowYm)
        : isIphone
          ? `${ALL_CATALOG_MODELS.includes(model) ? `${model}は iOS 27 に対応しています。` : `${model}は iOS 27 には対応していないため、サブ機・撮影用向けです。`}Apple の修理は${REPAIR_STATUS_TEXT[repairStatus(model).status]}（Apple 公式）。${appleRepair(model) ? `バッテリー交換は Apple で${yen(appleRepair(model)!.battery)}です。` : ""}ほかの機種との比べ方は「中古iPhoneはいつまで使える？機種別の一覧」にまとめています。`
          : null;
  // 新品（Apple 公式）との差。公式価格を確かめた機種だけ（lib/applePrices.ts）。容量ごとの最安は上の集計（stats.byStorage）をそのまま使う
  // 新品（公式）との差。iPhone は Apple 公式、Pixel・Galaxy は Google ストア・Samsung 公式（lib/officialPrices.ts）
  const newRows = !hasStock ? [] : isIphone ? newVsUsed(model, stats.byStorage) : newVsUsedOfficial(model, stats.byStorage);
  const newSource = isIphone
    ? (() => { const u = applePriceSource(model); return u ? { name: "Apple 公式", url: u } : null; })()
    : officialPriceSource(model);
  const newCheckedJa = isIphone ? appleCheckedJa() : officialCheckedJa();
  const faqs = hasStock && stats.minPrice !== null
    ? buildFaq({
        model, isIphone, isMac: mac, isSurface: surface, isAirpods: airpods, isWatch: watch, minPrice: stats.minPrice, medianPrice: stats.medianPrice, medianStorage: stats.medianStorage,
        cheapestNote: cheapestDevice ? describeDevice(cheapestDevice) : null,
        goodMin, count: stats.count, shopCount: stats.shopCount, updatedText, byShop: stats.byShop, supportAnswer, newVsUsed: newRows, newSourceName: newSource?.name, newCheckedJa,
        // iPhone と iPad（iPad も じゃんぱら・ソフマップ・にこスマ・モバステなどが電池の%を書く。10/25〜）
        battery85: isIphone || device === "ipad" ? (() => { const b = batteryRows.find((r) => r.key === "85"); return b ? { minPrice: b.minPrice, count: b.count } : null; })() : null,
        byRank: isIphone ? stats.byRank : undefined,
        ios27: isIphone ? ALL_CATALOG_MODELS.includes(model) : undefined,
      })
    : [];

  // ページ冒頭の1文（日付は更新時刻と同じ stats.lastUpdated の日付。なければ今日（JST））
  const summaryDate = (stats.lastUpdated ?? new Date()).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric" });
  const minStorageRow = [...stats.byStorage].filter((r) => r.count > 0).sort((a, b) => a.minPrice - b.minPrice)[0];
  const topShops = [...new Set(
    [...stats.byShop]
      .sort((a, b) => b.count - a.count)
      .map((r) => findShop(r.key)?.label ?? r.key.replace(/（.*）$/, "")),
  )].slice(0, 3);
  const summaryNote = isIphone
    ? (ALL_CATALOG_MODELS.includes(model) ? "iOS 27 に対応。" : "iOS 27 には非対応。")
    : isIpad(model)
      ? (IPADOS27_MODELS.has(model) ? "iPadOS 27 に対応。" : "iPadOS 27 には非対応。")
      : appleWatch
        ? (isWatchOS27(model) ? "watchOS 27 に対応。" : "watchOS 27 には非対応。")
        : mac
          ? "macOS 27 に対応。"
          : undefined;
  const summary = hasStock && stats.minPrice !== null
    ? buildSummary({
        model, dateText: summaryDate, minPrice: stats.minPrice, minStorage: minStorageRow && stats.byStorage.length > 1 ? storageLabel(minStorageRow.key, model) : null,
        medianPrice: stats.medianPrice, medianStorage: stats.medianStorage, shopCount: stats.shopCount, count: stats.count, newVsUsed: newRows, newSourceName: newSource?.name, storageRows,
        goodMin, noBatteryFilter, topShops, note: summaryNote,
      })
    : null;

  // 「今買うのはあり？」「中古相場の推移」「同じ予算の他機種」「データの出典」（2026-10-23〜。lib/modelGuide.ts・components/ModelGuide.tsx）
  const medianSeries = seriesFor(history, stats.medianStorage);
  const trend = trendOf(medianSeries);
  // 最新 OS への対応（確かめた情報がある種類だけ。なければ結論に入れない）
  const supported: boolean | undefined = isIphone ? ALL_CATALOG_MODELS.includes(model)
    : isIpad(model) ? IPADOS27_MODELS.has(model)
    : appleWatch ? isWatchOS27(model)
    : pixel && pixelLeft !== undefined ? pixelLeft > 0
    : undefined;
  const osName = isIphone ? "iOS 27" : isIpad(model) ? "iPadOS 27" : appleWatch ? "watchOS 27" : pixel ? "Google のアップデート保証" : undefined;
  const newMin = newRows[0];
  const verdict = hasStock ? buyVerdict({ model, trend, supported, osName, newDiff: newMin ? newMin.diff : null }) : [];
  // 「今買うべき？」（10/25〜。10/27〜 数字と記号だけ。lib/modelGuide.ts の buyFacts）: 最安値・相場・件数は要約カードにあるので出さない
  const battery85 = !noBatteryFilter ? (() => { const b = batteryRows.find((r) => r.key === "85"); return b ? { minPrice: b.minPrice, count: b.count } : null; })() : null;
  // 最新 OS・アップデートは「iOS 27: ○」の形で（確かめた種類だけ）
  const surfaceSup = isSurfaceSupported(model, nowYm);
  const osFacts: BuyFact[] =
    pixel && pixelUntil && pixelLeft !== undefined ? [{ label: "アップデート保証", value: pixelLeft > 0 ? `${jaMonth(pixelUntil)}まで` : "終了", tone: pixelLeft > 0 ? "flat" : "up" }]
    : isAndroidJp(model) ? androidUpdates
    : mac ? [{ label: "macOS 27", value: "○", tone: "down" }]
    : surfaceInfo && surfaceSup !== undefined ? [{ label: "Windows 11", value: "○", tone: "down" }, { label: "ドライバー更新", value: surfaceSup ? `${surfaceJaMonth(surfaceInfo.supportEnd)}まで` : "終了", tone: surfaceSup ? "flat" : "up" }]
    : osName && supported !== undefined ? [{ label: osName, value: supported ? "○" : "×", tone: supported ? "down" : "up" }]
    : [];
  const facts = hasStock ? buyFacts({ trend, os: osFacts, battery85 }) : [];
  // 「今買うべき？」は枠をやめて「よくある質問」の1問にする（10/27〜。画面の文字を減らし、検索・AI 向けの問いと答えは FAQ と JSON-LD に残す）
  if (faqs.length > 0 && (verdict.length > 0 || facts.length > 0)) {
    const t = trend && trend.from.medianPrice > 0 ? trend : null;
    const parts = [
      ...verdict,
      t ? `直近${t.days}日の相場の変化は${moveOf(t.diff, t.from.medianPrice).text.replace(/^[→↘↗] /, "")}。` : "",
      ...osFacts.map((f) => `${f.label}: ${f.value}。`),
      battery85 && battery85.count > 0 ? `電池85%以上は${battery85.count.toLocaleString()}件・${yen(battery85.minPrice)}から。` : "",
    ].filter(Boolean);
    faqs.splice(1, 0, { q: `${model}の中古は今買うべき？`, a: parts.join("") });
  }
  // 週ごとの相場の表（10/25〜。グラフの下。相場の容量の記録、なければ全容量）
  const weekly = weeklyRows(medianSeries);
  const storageKind = watch ? "サイズ" : mac ? "SSD" : surface ? "ストレージ" : "容量";
  const galaxy = device === "galaxy";
  // Galaxy は「同じ予算」の代わりに「同じ ○インチの相場」（11/12〜。lib/peerMarkets.ts）。Apple Watch は世代ごとの相場と watchOS 27 の線
  const [wPeers, sPeers] = await Promise.all([
    hasStock && appleWatch ? watchPeers(model, stats.medianStorage) : Promise.resolve(null),
    hasStock && galaxy ? screenPeers(model, stats.medianStorage) : Promise.resolve(null),
  ]);
  // 同じ画面サイズの表が出ない Galaxy（比べる機種がない）は今までどおり「同じ予算」
  const same = hasStock && stats.medianPrice !== null && !sPeers ? await sameBudgetModels(model, stats.medianPrice) : [];
  const peerDay = buildDay();
  const guideSources: SourceItem[] = [
    { label: "在庫", text: `${stats.shopCount}店・${stats.count.toLocaleString()}件・1日3回` },
    { label: "推移", text: "毎日記録" },
    ...(newSource && newRows.length > 0 ? [{ label: "新品価格", text: `${newSource.name}・税込・${newCheckedJa}`, href: newSource.url }] : []),
    ...(spec ? [{ label: "スペック", text: specSourceName(spec, model), href: specUrl(spec) }] : []),
  ];

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
        { "@type": "ListItem", position: 2, name: listName, item: `${SITE_URL}${listPath}` },
        { "@type": "ListItem", position: 3, name: `${model} 中古`, item: `${SITE_URL}${path}` },
      ],
    },
    ...(stats.minPrice !== null && stats.maxPrice !== null
      ? [{
          "@context": "https://schema.org",
          "@type": "Product",
          name: `${model}（中古）`,
          brand: { "@type": "Brand", name: hub.brand },
          itemCondition: "https://schema.org/UsedCondition",
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "JPY",
            lowPrice: stats.minPrice,
            highPrice: stats.maxPrice,
            offerCount: stats.count,
            availability: "https://schema.org/InStock",
          },
        }]
      : []),
    // ページの更新日と要約（AI の検索が引用するときに日付と数字をそのまま取れるように。10/23〜）
    ...(summary
      ? [{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `${model} 中古の相場・最安値`,
          url: `${SITE_URL}${path}`,
          description: summary,
          ...(stats.lastUpdated ? { dateModified: stats.lastUpdated.toISOString() } : {}),
        }]
      : []),
    ...(faqs.length > 0
      ? [{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }]
      : []),
  ];


  // ---- 要約（スマホは上のカード、PC は右の固定サマリー。同じ部品を2か所に出す） ----
  const hasPrices = hasStock && stats.minPrice !== null && stats.medianPrice !== null;
  const rankMin = new Map(stats.byRank.map((r) => [r.key, r.minPrice]));
  const rankSMin = rankMin.get("S") ?? null;

  // 在庫0件のときの数字（今までの表示）
  const statCells = [
    { label: "最安値", value: stats.minPrice !== null ? yen(stats.minPrice) : "-", accent: true },
    { label: medianLabel(stats.medianStorage, model), value: stats.medianPrice !== null ? yen(stats.medianPrice) : "-" },
    { label: "在庫", value: `${stats.count.toLocaleString()}件`, sub: `${stats.shopCount}店` },
  ];
  const statBlock = (vertical: boolean) => (
    <div className={`grid border border-line rounded-xl bg-white ${vertical ? "grid-cols-1 divide-y divide-line" : "grid-cols-3 divide-x divide-line"}`}>
      {statCells.map((c) => (
        <div key={c.label} className={`px-3 py-2.5 flex ${vertical ? "justify-between items-baseline" : "flex-col gap-0.5"}`}>
          <span className="text-[11px] text-ink-mute">{c.label}</span>
          <span className={`text-[19px] font-bold leading-tight ${c.accent ? "text-price" : ""}`}>
            {c.value}
            {c.sub && <span className={`text-xs font-normal text-ink-mute ${vertical ? "ml-1" : "block"}`}>{vertical ? "・" : ""}{c.sub}</span>}
          </span>
        </div>
      ))}
    </div>
  );

  const listButton = (
    <a href="#list" className="h-12 rounded-xl bg-brand-600 hover:bg-brand-800 text-white flex items-center justify-center gap-1.5 text-sm font-bold">
      在庫を見る
      <ArrowDown className="w-[18px] h-[18px]" aria-hidden="true" />
    </a>
  );

  const priceBand = hasPrices ? <PriceBand min={stats.minPrice!} median={stats.medianPrice!} rankSMin={rankSMin} rankSMax={rankSMax} /> : null;

  // 安心ライン: 条件に合う在庫がなければ出さない（MacBook・Apple Watch・AirPods はバッテリーの条件なし）
  const safeLine = (pc: boolean) =>
    goodMin === null ? null : (
      <div className={`bg-[#ECFDF5] border border-[#A7F3D0] flex items-center gap-2.5 ${pc ? "rounded-[10px] px-3 py-2.5" : "rounded-xl px-3.5 py-3"}`}>
        {!pc && <Check className="w-[22px] h-[22px] text-safe shrink-0" aria-hidden="true" />}
        <div className="flex flex-col">
          <span className="text-[11px] text-[#065F46]">{noBatteryFilter ? "ランクB以上なら" : "ランクB以上・バッテリー85%以上なら"}</span>
          <Link href={noBatteryFilter ? searchHref(model, { minRank: "B" }) : searchHref(model, { minRank: "B", minBattery: "85" })} rel="nofollow" className="text-lg font-bold text-safe hover:underline underline-offset-2">
            {yen(goodMin)}〜
          </Link>
        </div>
      </div>
    );

  // 条件ごとの最安の3行（どれでも → ランクB以上・電池85%以上 → ＋保証1年の店）。保証が1年ある店の在庫があるときだけ。
  // 11/3〜 一覧の上から価格のカードの中へ移した（ChatGPT から来た人の最初の画面に、保証1年の店の1台まで入れる。ideas/2026-11-03.md）
  const pickRows = cheapestDevice && yearDevice && !legacyLayout
    ? [
        { label: "どれでも", device: cheapestDevice, placement: "first_any" },
        ...(goodDevice ? [{ label: noBatteryFilter ? "ランクB以上" : "ランクB以上・電池85%以上", device: goodDevice, placement: "first_good" }] : []),
        { label: "＋保証1年の店", device: yearDevice, placement: "first_warranty" },
      ]
    : null;

  const summaryCard = (pc: boolean) => (
    // PC の固定バーは詰める（11/15 ユーザー「右の固定バーが下まで見えてない」: 高さ 約1,170px が画面 949px に入らなかった）
    <div className={`bg-white border border-line rounded-xl flex flex-col ${pc ? "p-3.5 gap-2.5" : "p-3.5 gap-3"}`}>
      {pc && <p className="text-sm font-bold">{model}</p>}
      {pc ? (
        <>
          <a href="#list" className="flex flex-col rounded-lg -mx-1 px-1 py-0.5 hover:bg-ground active:bg-ground transition-colors">
            <span className="text-[11px] text-ink-mute">最安値</span>
            <span className="text-[32px] font-bold text-price leading-[1.1]">{stats.minPrice!.toLocaleString()}<span className="text-[15px]">円</span></span>
          </a>
          <div className="flex justify-between">
            <div className="flex flex-col"><span className="text-[11px] text-ink-mute">{medianLabel(stats.medianStorage, model)}</span><span className="text-xl font-bold">{yen(stats.medianPrice!)}</span></div>
            <div className="flex flex-col items-end"><span className="text-[11px] text-ink-mute">在庫</span><span className="text-xl font-bold">{stats.count.toLocaleString()}件 <span className="text-[11px] font-normal text-ink-mute">{stats.shopCount}店</span></span></div>
          </div>
        </>
      ) : (
        <a href="#list" className="flex items-end justify-between gap-2 rounded-lg -mx-1 px-1 py-0.5 hover:bg-ground active:bg-ground transition-colors">
          <div className="flex flex-col"><span className="text-[11px] text-ink-mute">最安値</span><span className="text-[32px] font-bold text-price leading-[1.1]">{stats.minPrice!.toLocaleString()}<span className="text-sm">円</span></span></div>
          <div className="flex flex-col items-end"><span className="text-[11px] text-ink-mute">{medianLabel(stats.medianStorage, model)}</span><span className="text-xl font-bold leading-[1.1]">{stats.medianPrice!.toLocaleString()}<span className="text-xs">円</span></span></div>
        </a>
      )}
      {!pc && pickRows && <PickSummary rows={pickRows} embedded />}
      {priceBand}
      <StatTiles tiles={statTiles} compact={pc} />
      {pc && (pickRows ? <PickSummary rows={pickRows} embedded compact /> : safeLine(true))}
      {pc ? <a href="#list" className="h-10 rounded-xl bg-brand-600 hover:bg-brand-800 text-white flex items-center justify-center gap-1.5 text-sm font-bold">在庫を見る<ArrowDown className="w-[18px] h-[18px]" aria-hidden="true" /></a> : listButton}
      <Link href={goodMin !== null ? (noBatteryFilter ? searchHref(model, { minRank: "B" }) : searchHref(model, { minRank: "B", minBattery: "85" })) : searchHref(model)} rel="nofollow"
        className="text-xs font-medium text-brand-600 hover:text-brand-800 text-center py-0.5">
        条件で絞り込んで探す（{stats.count.toLocaleString()}件）›
      </Link>
    </div>
  );

  // ---- 回線・買取（PR）のタイル。リンク・data-shop-click・rel は今までと同じ。1x1 の計測画像は下で1回だけ出す ----
  const showSim = hasStock && !legacyLayout && (device === "iphone" || device === "pixel" || device === "galaxy" || device === "xperia" || device === "aquos" || device === "oppo" || device === "xiaomi");
  const showBuyback = hasStock && !mac && !surface && !watch && !airpods;
  const showRepair = hasStock && device === "iphone";
  // 「直す？買い替える？」の1つ上の世代の相場（この機種の相場と同じ容量。在庫3件以上のときだけ。DB は件数と中央値の1行）
  const nextModel = showRepair ? nextGeneration(model) : null;
  const nextAt = nextModel && stats.medianStorage !== null ? await getMedianAt(nextModel, stats.medianStorage) : null;
  const nextGen = nextModel && nextAt && nextAt.count >= 3 && nextAt.median !== null ? { model: nextModel, median: nextAt.median } : null;
  // 店ごとの買取価格（iPhone・表 BuybackPrice・週1回）。タイルは相場の容量（なければいちばん小さい容量）の行だけ、全容量は「買取価格（店ごと）」に
  const buyback = showBuyback && isIphone ? await getModelBuyback(model) : [];
  const buybackRow = buyback.find((r) => r.storage === stats.medianStorage) ?? buyback[0] ?? null;
  // 買取のタイル（10/25〜 切り出し）。スマホは要約カードの直下に出していた（買取は1件あたりの報酬が高いのに3週で15クリックだった）が、
  // 11/3〜 安い在庫の下へ（最初の画面は条件ごとの最安の3行。買取のクリックが減ったら戻す）。
  // 10/27〜 相場の1行と各社の説明文は出さない（文字を減らす）
  const buybackTile = showBuyback ? (
    <div className="bg-white border border-line rounded-xl p-3 flex flex-col gap-1">
      <span className="flex items-center gap-1.5 text-[10px] text-ink-mute">今のスマホを売る</span>
      {buybackRow && (
        <div className="flex flex-col">
          <span className="text-[11px] text-ink-sub">{model}（{storageLabel(buybackRow.storage, model)}）の買取価格・きれいな状態</span>
          {[...buybackRow.cells].sort((a, b) => b.price - a.price).map((c, i) => (
            <a key={c.shop} href={c.href} target="_blank" rel={c.linkType === "a8" ? "sponsored nofollow noopener" : "nofollow noopener"}
              data-shop-click="" data-shop={`${c.shop}（買取）`} data-model={model} data-link-type={c.linkType}
              className="flex items-center justify-between gap-2 py-1 hover:bg-ground rounded">
              <span className="text-[13px] font-bold text-ink">{c.shop}<span className="ml-1 text-[10px] font-normal text-ink-mute">{c.label}</span></span>
              <span className={`text-[13px] font-bold tabular-nums ${i === 0 ? "text-price" : "text-ink"}`}>{yen(c.price)} <span className="text-ink-mute font-normal" aria-hidden="true">›</span></span>
            </a>
          ))}
          {buyback.length > 1 && <a href="#kaitori" className="text-[11px] text-brand-600 hover:underline underline-offset-2 py-0.5">ほかの容量の買取価格 ›</a>}
          <span className="text-[10px] text-ink-mute mt-1">ほかの買取店</span>
        </div>
      )}
      {BUYBACK_PROGRAMS.filter((p) => !(buybackRow && buybackRow.cells.some((c) => c.shop === p.name))).map((p) => (
        <a
          key={p.name}
          href={p.href}
          target="_blank"
          rel="sponsored nofollow noopener"
          data-shop-click=""
          data-shop={`${p.name}（買取）`}
          data-model={model}
          data-link-type="a8"
          className="block py-1 hover:bg-ground rounded"
        >
          <span className="text-[13px] font-bold text-ink">{p.name} <span className="text-ink-mute" aria-hidden="true">›</span></span>
        </a>
      ))}
    </div>
  ) : null;
  // 回線のタイル（app/components/SimTile.tsx）。スマホは要約の下・買取の上に出す（ページの下の方では回線のクリックが3週で2件だった）。
  // 12/2〜 相場があるページは「中古の機種＋回線で月いくら？」（ModelSimCalc・案C）に置き換え。相場がないページ（価格なし）は今までの SimTile
  const simTile = showSim ? (hasPrices ? <ModelSimCalc model={model} bodyPrice={stats.medianPrice!} storageText={stats.medianStorage ? storageLabel(stats.medianStorage, model) : null} updatedText={updatedText} /> : <SimTile model={model} />) : null;
  // withBuyback=false はスマホ用（買取・回線は上に出したので、ここでは「直す？買い替える？」＋修理だけ）
  const prTiles = (extra: string, withBuyback = true) =>
    (showSim && withBuyback) || (showBuyback && withBuyback) || showRepair ? (
      <div className={`grid gap-2 items-start grid-cols-1 ${extra}`}>
        {withBuyback && simTile}
        {withBuyback && buybackTile}
        {showRepair && <RepairOrReplace model={model} medianPrice={stats.medianPrice} medianStorage={stats.medianStorage} next={nextGen} />}
      </div>
    ) : null;

  // ---- 図のカード ----
  const heatTitle = mac ? "メモリ／SSD × ランクの最安値" : surface ? "メモリ／ストレージ × ランクの最安値" : watch ? "サイズ × ランクの最安値" : "容量 × ランクの最安値";
  const showHeat = !airpods && hasStock && heatRows.length > 0;
  const showShops = hasStock && shopRows.length > 2;
  const showSpark = sparkPoints.length >= 2;

  const priceLists = (
    <>
      {/* MacBook・Surface・Apple Watch はバッテリーの表記がない店が多いので、在庫がなければ出さない。Mac デスクトップ・AirPods は電池%がないので出さない（Mac デスクトップは11/15〜、AirPods は12/3〜） */}
      {!deskInfo && !airpods && !(noBatteryFilter && batteryRows.length === 0) && (
        <Accordion title="バッテリー最大容量別の最安値" hint="80〜95%">
          {/* 多くの店で最大容量は値段に反映されていないので、少し足すだけで状態のよい個体が買えることを見せる */}
          <PriceList rows={batteryRows} labelOf={(k) => `${k}%以上`}
            hrefOf={(k) => searchHref(model, { minBattery: k })} baseline={stats.minPrice} note={batteryNote(model)} />
        </Accordion>
      )}
      <Accordion title="状態ランク別の最安値" hint={stats.byRank.map((r) => r.key).join("・")}>
        <PriceList rows={stats.byRank} labelOf={(k) => `ランク ${k}${RANK_HINT[k] ? ` ${RANK_HINT[k]}` : ""}`}
          hrefOf={(k) => searchHref(model, { rank: k })} />
      </Accordion>
    </>
  );

  return (
    <div className="min-h-screen bg-ground text-ink font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <SiteHeader label="価格比較" />

      <main className="max-w-[1360px] mx-auto pb-24 md:pb-10 md:px-4 min-[1392px]:px-0 md:pt-5 md:grid md:grid-cols-[minmax(0,1fr)_340px] md:gap-6 md:items-start">
        {/* 左の本文。広い PC（1360px〜）は2列のグリッド。md〜1359px は右の欄があって狭いので1列（md:order で、スマホとは並びを変える） */}
        <div className="min-w-0 px-4 md:px-0 pt-3 md:pt-0 grid grid-cols-1 min-[1360px]:grid-cols-2 gap-3.5 md:gap-4 content-start">
          <div className="min-[1360px]:col-span-2 flex flex-col gap-1.5">
            <nav aria-label="パンくずリスト" className="text-[11px] md:text-xs text-ink-mute">
              <Link href="/" className={LINK}>トップ</Link>
              <span className="mx-1.5">›</span>
              <Link href={listPath} className={LINK}>{listName}</Link>
              <span className="mx-1.5">›</span>
              <span>{model}</span>
            </nav>

            <h1 className="text-[22px] md:text-[28px] leading-[1.3] font-bold">
              {H1_PRICE_MODELS.has(model) && stats.minPrice !== null && newRows[0]
                ? <>{model} 中古の最安値 <span className="text-price">{yen(stats.minPrice)}</span>〜｜新品は{yen(newRows[0].newPrice)}</>
                : isIpad(model)
                  ? <>{model} <span className="inline-block">中古の相場・最安値</span></>
                  : <>{model} 中古の相場・最安値</>}
            </h1>

            {/* 冒頭の要約文: AI 検索と検索エンジンが引用しやすいよう、h1 の直後の最初の段落に1文だけ置く（日付・最安・相場・店数・件数。ideas/2026-10-19・10-23）。
                ほかの場所では同じ数字を文で繰り返さない（10/27〜 画面の文字を減らす） */}
            {summary && (
              <p className="text-[13px] md:text-sm text-ink-sub leading-relaxed">
                {summary}
                <Link href="/about#data" className={`${LINK} ml-1 whitespace-nowrap`}>集計の方法</Link>
              </p>
            )}
            {/* 銀行アプリの iOS の引き上げ（12/25〜）。iOS 27 非対応の旧機種だけに出す */}
            {isIphone && !ALL_CATALOG_MODELS.includes(model) && (
              <Link href="/iphone/bank-app" className="text-[13px] font-bold text-brand-600 hover:underline underline-offset-4">銀行アプリが使えなくなるiPhoneはどれ？ &rarr;</Link>
            )}
            <p className="text-[11px] md:text-xs text-ink-mute leading-relaxed">
              {updatedText && stats.lastUpdated && <>更新 <time dateTime={stats.lastUpdated.toISOString()}>{updatedText}</time> ・ </>}
              <span className="inline-block mr-1 px-1 py-px rounded border border-line font-bold">PR</span>
              広告を含みます
            </p>
            {/* 新型 iPad mini（A20 Pro・10/27 発表）との比較ページへ（10/27〜） */}
            {(model === "iPad mini (A17 Pro)" || model === "iPad mini (第6世代)") && (
              <p className="text-[12px] md:text-[13px]">
                <Link href="/ipad/ipad-mini-new-vs-used" className={`${LINK} font-bold`}>新型iPad mini（A20 Pro）と比べる &rarr;</Link>
              </p>
            )}

            {chipModels.length > 1 && (
              <nav aria-label="同じシリーズの機種" className="flex gap-1.5 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 md:flex-wrap pt-1">
                {chipModels.map((m) =>
                  m === model ? (
                    <span key={m} aria-current="page" className="shrink-0 h-8 px-3 rounded-full bg-brand-800 text-white text-xs flex items-center">{m}</span>
                  ) : (
                    <Link key={m} href={modelPagePath(m)} className="shrink-0 h-8 px-3 rounded-full bg-white border border-gray-300 text-ink text-xs flex items-center hover:border-brand-600">{m}</Link>
                  ),
                )}
              </nav>
            )}
          </div>

          {/* スマホ: 要約カードと安心ライン。PC は右の固定サマリーに出す */}
          <div className="md:hidden flex flex-col gap-2.5">
            {hasPrices ? summaryCard(false) : statBlock(false)}
            {/* 3行があるときは「ランクB以上・電池85%以上」はその2行目に入っている */}
            {!pickRows && safeLine(false)}
            {simTile}
          </div>

          {!hasStock ? (
            <div className={`${CARD} text-center py-14 px-4 min-[1360px]:col-span-2`}>
              <p className="text-ink-sub text-base">現在、{model}の在庫はありません。</p>
              <p className="text-xs text-ink-mute mt-2">在庫は1日3回更新されます。同じシリーズの他モデルもチェックしてみてください。</p>
            </div>
          ) : (
            <>
              {/* ゲオの年末セール（12/12〜12/31・iPhone 13・15）の案内と A8 リンク（12/13〜。横動画の概要欄から送る） */}
              {hasGeoSale(model) && (
                <div className="min-[1360px]:col-span-2">
                  <GeoSaleNote model={model} median={stats.medianStorage === 128 ? stats.medianPrice : null} />
                </div>
              )}
              {newRows.length > 0 && newSource && <NewVsUsedSection model={model} rows={newRows} source={newSource} checkedJa={newCheckedJa} />}
              {/* 容量別の相場（文字だけの節。検索・AI が数字を読めるように。10/25〜）。「今買うべき？」の枠は 10/27 によくある質問へ移した */}
              {storageRows.length >= 2 && (
                <div className="min-[1360px]:col-span-2">
                  <StorageMedianTable model={model} rows={storageRows} kind={storageKind}
                    hrefOf={(st) => searchHref(model, { storage: String(st) })} />
                </div>
              )}
              {/* Apple Watch: 同じシリーズの世代ごとの相場（相場の表の下・在庫の前。11/12〜） */}
              {wPeers && (
                <div className="min-[1360px]:col-span-2">
                  <WatchGenerations model={model} peers={wPeers} day={peerDay} />
                </div>
              )}
              {/* 12/2〜 左に「容量×ランク」と「状態ランクの内訳」、右に「どの店が安い？」（内訳が店の下にあって左の下が空いていた。ユーザー）。
                  2列の PC（1360px〜）だけ左右の列にし、それより狭い画面は display: contents で 容量×ランク → 内訳 → 店 の順に縦に並ぶ */}
              <div className={`contents ${showShops ? "min-[1360px]:grid min-[1360px]:grid-cols-2 min-[1360px]:gap-4 min-[1360px]:items-start" : ""} min-[1360px]:col-span-2 md:order-1`}>
                <div className="contents min-[1360px]:flex min-[1360px]:flex-col min-[1360px]:gap-4">
                  {showHeat && (
                    <div className="md:order-1">
                      <HeatCells title={heatTitle} ranks={heatRanks} rows={heatRows} labelWidth={mac || surface ? 88 : 52} />
                    </div>
                  )}
                  <div className="md:order-2">
                    <StackedBar breakdown={breakdown} rankMin={rankMin} rankHref={(r) => searchHref(model, { rank: r })} />
                  </div>
                </div>
                {showShops && (
                  <div className="md:order-3">
                    <ShopBars rows={shopRows} hrefOf={(shopName) => searchHref(model, { shop: shopName })} />
                  </div>
                )}
              </div>

              <section id="list" className="md:order-5 min-[1360px]:col-span-2 flex flex-col gap-2 scroll-mt-16">
                <h2 className="text-[17px] font-bold">在庫</h2>
                <div className="flex gap-1.5 overflow-x-auto">
                  {[
                    { label: "すべて", href: searchHref(model), current: true },
                    // MacBook・Surface・Apple Watch・AirPods はバッテリーを書かない店が多い（イオシス・ソフマップ・ゲオ）ので、代わりにランクB以上
                    noBatteryFilter
                      ? { label: "ランクB以上", href: searchHref(model, { minRank: "B" }) }
                      : { label: "バッテリー85%以上", href: searchHref(model, { minBattery: "85" }) },
                    { label: "ランクA以上", href: searchHref(model, { minRank: "A" }) },
                    ...(yearDevice ? [{ label: "保証1年", href: searchHref(model, { warranty: "1" }) }] : []),
                  ].map((c) => (
                    <Link key={c.label} href={c.href} rel="nofollow"
                      className={`shrink-0 h-9 px-3.5 rounded-full border text-[13px] flex items-center ${
                        c.current ? "bg-brand-800 border-brand-800 text-white" : "bg-white border-gray-300 text-ink hover:border-brand-600"
                      }`}>
                      {c.label}
                    </Link>
                  ))}
                </div>
                <DeviceList>
                  {/* 条件つきの1台を先に（11/6〜・案2B）。11/8〜 電池85%以上の1台と保証1年の店（lib/shops.ts の yearWarranty）の1台を同じカードの2行に
                      （別の枠だった保証1年の1台は1週0クリック。同じ商品なら1行に見出し2つ）。placement は good_pick／warranty_pick のまま */}
                  <PickPair
                    good={goodDevice ? { device: goodDevice, label: noBatteryFilter ? "ランクB以上で最安" : "電池85%以上で最安", placement: "good_pick" } : null}
                    year={yearDevice ? { device: yearDevice, label: "保証1年で最安", placement: "warranty_pick" } : null}
                    baseline={stats.minPrice} />
                  {(goodDevice || yearDevice) && <p className="px-3.5 pt-3 pb-1 text-[12px] font-bold text-ink-sub">条件なしでいちばん安い</p>}
                  <CheapestRows devices={cheapest5.filter((d) => d.id !== goodDevice?.id && d.id !== yearDevice?.id)} />
                  {goodMin !== null ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-line-soft">
                      <Link
                        href={noBatteryFilter ? searchHref(model, { minRank: "B" }) : searchHref(model, { minRank: "B", minBattery: "85" })}
                        rel="nofollow"
                        className="flex items-center justify-center h-12 px-3 text-sm font-bold text-safe hover:bg-ground"
                      >
                        {noBatteryFilter ? "ランクB以上で探す ›" : "ランクB以上・電池85%以上で探す ›"}
                      </Link>
                      <Link href={searchHref(model)} rel="nofollow" className={`flex items-center justify-center h-12 px-3 text-sm font-bold hover:bg-ground ${LINK}`}>
                        {stats.count.toLocaleString()}件すべて見る ›
                      </Link>
                    </div>
                  ) : (
                    <Link href={searchHref(model)} rel="nofollow" className={`flex items-center justify-center h-12 text-sm font-bold hover:bg-ground ${LINK}`}>
                      {stats.count.toLocaleString()}件すべて見る ›
                    </Link>
                  )}
                </DeviceList>
                {missingChargerCount > 0 && <ChargerNote model={model} count={missingChargerCount} />}
              </section>

              {/* スマホ: 買取（PR）は安い在庫の下（11/3〜。最初の画面は買う人向けの3行を優先。それまでは要約カードの直下） */}
              {buybackTile && <div className="md:hidden">{buybackTile}</div>}

              {hasStock && !legacyLayout && (
                <div className="md:order-5 min-[1360px]:col-span-2">
                  <ModelGuide model={model} verdict={verdict}
                    daily={dailyRows(medianSeries)} monthly={monthlyRows(medianSeries)} same={same} sameSlot={sPeers ? <ScreenPeers peers={sPeers} day={peerDay} /> : undefined} sources={guideSources} factorsHref={isIphone ? "/iphone/price-factors" : undefined} />
                </div>
              )}

              {/* 最安値の推移（30日）。容量別・長い期間のグラフ（クライアント部品）は折りたたみの中 */}
              <div className="md:order-4 min-[1360px]:col-span-2 flex flex-col gap-2">
                {showSpark ? (
                  <>
                    <Sparkline points={sparkPoints} />
                    <details className="group bg-white border border-line rounded-xl">
                      <summary className="min-h-11 flex items-center justify-between gap-3 px-3.5 text-[13px] cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-ground rounded-xl">
                        <span className="font-bold">{airpods ? "長い期間のグラフ" : "容量別・長い期間のグラフ"}</span>
                        <ChevronDown className="w-4 h-4 text-ink-mute transition-transform group-open:rotate-180" aria-hidden="true" />
                      </summary>
                      <div className="px-3.5 pb-3.5"><PriceHistoryChart history={history} model={model} defaultStorage={stats.medianStorage} /></div>
                    </details>
                  </>
                ) : (
                  <section className={`${CARD} p-3.5 flex flex-col gap-2`}>
                    <h2 className="text-[15px] font-bold">最安値の推移</h2>
                    <PriceHistoryChart history={history} model={model} defaultStorage={stats.medianStorage} />
                  </section>
                )}
                {/* 週ごとの相場（文字の表。グラフは絵なので、同じ記録を表でも出す。10/25〜） */}
                {weekly.length >= 2 && !legacyLayout && (
                  <PriceWeeklyTable model={model} rows={weekly} />
                )}
              </div>

              {/* 選び方ガイドへ（11/23〜。ガイドの入口が一覧ページにしかなく PV 0 だった）。ガイドのある6種だけ */}
              {GUIDE_KINDS[device] && (
                <p className="md:order-6 min-[1360px]:col-span-2 text-sm">
                  <Link href={`/${device}/guide`} data-placement="guide_link" className="font-bold text-brand-600 hover:underline underline-offset-4">
                    中古{GUIDE_KINDS[device]}の選び方 完全ガイド（どれを買う・電池とランク・届いたら見ること） &rarr;
                  </Link>
                </p>
              )}

              {/* 折りたたみ。スマホは1枚のカード、PC は2列 */}
              <div className="md:order-6 min-[1360px]:col-span-2 bg-white border border-line rounded-xl overflow-hidden md:bg-transparent md:border-0 md:rounded-none md:overflow-visible md:grid min-[1360px]:grid-cols-2 md:gap-4 md:items-start">
                <div className="md:bg-white md:border md:border-line md:rounded-xl md:overflow-hidden">
                  {/* 運営者（検品担当）の視点。iPhone のみ */}
                  {isIphone && tips.length > 0 && (
                    <Accordion title="検品担当が見るポイント" badge={tips.length}>
                      <InspectionTips model={model} has64GB={has64GB} embedded />
                    </Accordion>
                  )}
                  {buyback.length > 0 && (
                    <div id="kaitori" className="scroll-mt-16">
                      <Accordion title="買取価格（店ごと）" hint={buybackRow?.best ? `最高 ${yen(buybackRow.best.price)}` : undefined} open>
                        <BuybackPrices rowLabel="容量" model={() => model}
                          rows={buyback.map((r) => ({ key: String(r.storage), label: <span className="font-bold">{storageLabel(r.storage, model)}</span>, cells: r.cells, best: r.best }))} />
                        <p className="text-[11px] text-ink-mute leading-relaxed mt-2">
                          店が表示している上限の目安（きれいな状態・週1回取得）。実際の査定は状態で下がります。<Link href={kaitoriPath(model)} data-kaitori-link="model" data-model={model} className="text-brand-600 underline underline-offset-2">売って買い替えると差額いくら？ ›</Link> <Link href="/iphone/kaitori" data-kaitori-link="model-list" data-model={model} className="text-brand-600 underline underline-offset-2">ほかの機種の買取価格 ›</Link>
                        </p>
                      </Accordion>
                    </div>
                  )}
                  <Accordion title="店ごとの保証" hint={`${stats.byShop.length}店`}>
                    <div>
                      {stats.byShop.map((r) => {
                        const s = findShop(r.key);
                        return (
                          <div key={r.key} className="py-2.5 border-t border-line-soft first:border-t-0">
                            <Link href={searchHref(model, { shop: r.key })} rel="nofollow" className="flex items-center justify-between gap-2 hover:bg-ground">
                              <span className="flex flex-col gap-0.5 min-w-0">
                                <span className="text-[13px] font-bold">{r.key}</span>
                                {s && (noBatteryFilter
                                  ? <span className="text-[11px] text-safe">{s.warrantyShort}</span>
                                  : <span className="text-[11px] text-safe">{s.warrantyShort}・{s.redRomShort}</span>)}
                              </span>
                              <span className="text-[15px] font-bold text-price whitespace-nowrap">{yen(r.minPrice)}</span>
                            </Link>
                            {s && (noBatteryFilter
                              ? <p className="mt-1 text-[11px] text-ink-mute leading-snug">保証は商品ごとに違います。詳しくは<a href={s.guaranteeUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">{s.label}の公式ページ</a>で確認してください。</p>
                              : <p className="mt-1 text-[11px] text-ink-mute leading-snug">保証: {s.warranty}／赤ロム: {s.redRom}</p>)}
                          </div>
                        );
                      })}
                      <p className="pt-2 border-t border-line-soft text-[11px] text-ink-mute leading-relaxed">
                        各店の公式ページで確認
                        {isIphone && <> ・ <Link href="/iphone/where-to-buy" className={`${LINK} underline underline-offset-2`}>どこで買う？</Link></>}
                      </p>
                    </div>
                  </Accordion>
                  {priceLists}
                </div>
                <div className="border-t border-line-soft md:border-t-0 md:bg-white md:border md:border-line md:rounded-xl md:overflow-hidden">
                {/* 基本スペック（確かめた機種だけ。lib/iphoneSpecs.ts） */}
                {spec && (
                  <Accordion title={`${model}の基本スペック`} hint={spec.released}>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                      {SPEC_ROWS.map((r) => (
                        <div key={r.label} className="contents">
                          <dt className="text-ink-mute font-bold">{r.label}</dt>
                          <dd>{r.value(spec)}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-3 text-[11px] text-ink-mute">
                      出典: <a href={specUrl(spec)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">{specSourceName(spec, model)}</a>
                      {spec.extraSource && <>・<a href={spec.extraSource.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">{spec.extraSource.name}</a></>}
                    </p>
                  </Accordion>
                )}
                {/* MacBook の基本スペック（Apple 公式で確かめた値だけ。lib/macCatalog.ts の MAC_INFO） */}
                {macInfo && (
                  <Accordion title={`${model}の基本スペック`} hint={`${macInfo.year}年発売`}>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                      <dt className="text-ink-mute font-bold">発売</dt>
                      <dd>{macInfo.year}年</dd>
                      <dt className="text-ink-mute font-bold">チップ</dt>
                      <dd>{macInfo.chip}</dd>
                      <dt className="text-ink-mute font-bold">画面サイズ</dt>
                      <dd>{macInfo.inch}インチ</dd>
                      <dt className="text-ink-mute font-bold">対応 OS</dt>
                      <dd>macOS 27 Golden Gate に対応</dd>
                      <dt className="text-ink-mute font-bold">Apple の識別名</dt>
                      <dd>{macInfo.appleName}</dd>
                    </dl>
                    <p className="mt-3 text-[11px] text-ink-mute leading-relaxed">
                      出典: Apple{" "}
                      {macInfo.family === "Neo"
                        ? <a href="https://www.apple.com/jp/macbook-neo/specs/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">MacBook Neo の技術仕様</a>
                        : macInfo.family === "Air"
                          ? <a href="https://support.apple.com/ja-jp/102869" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">サポート（MacBook Air の識別）</a>
                          : <a href="https://support.apple.com/ja-jp/108052" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">サポート（MacBook Pro の識別）</a>}
                      ・<a href="https://www.apple.com/jp/os/macos/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">macOS の対応機種</a>
                      {/^M[12] (Pro|Max)$/.test(macInfo.chip) && "。チップは機種名どおりで、Apple の識別ページの本文には記載がありません"}
                    </p>
                  </Accordion>
                )}
                {/* Mac デスクトップ（Mac mini・iMac・Mac Studio。2026-11-15〜）の基本スペック（Apple 公式の識別ページで確かめた値だけ。lib/macCatalog.ts の MAC_DESKTOP_INFO） */}
                {deskInfo && (
                  <Accordion title={`${model}の基本スペック`} hint={`${deskInfo.year}年発売`}>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                      <dt className="text-ink-mute font-bold">発売</dt>
                      <dd>{deskInfo.year}年</dd>
                      <dt className="text-ink-mute font-bold">チップ</dt>
                      <dd>{deskInfo.chip}</dd>
                      {deskInfo.family === "iMac" && (
                        <>
                          <dt className="text-ink-mute font-bold">画面サイズ</dt>
                          <dd>24インチ</dd>
                        </>
                      )}
                      <dt className="text-ink-mute font-bold">対応 OS</dt>
                      <dd>macOS 27 Golden Gate に対応</dd>
                      <dt className="text-ink-mute font-bold">Apple の識別名</dt>
                      <dd>{deskInfo.appleName}</dd>
                    </dl>
                    <p className="mt-3 text-[11px] text-ink-mute leading-relaxed">
                      出典: Apple{" "}
                      <a href={deskInfo.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">
                        サポート（{deskInfo.family === "mini" ? "Mac mini" : deskInfo.family === "iMac" ? "iMac" : "Mac Studio"} の識別）
                      </a>
                      ・<a href="https://www.apple.com/jp/os/macos/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">macOS の対応機種</a>
                    </p>
                  </Accordion>
                )}
                {/* Surface の基本情報（Microsoft 公式ドキュメントで確認した値だけ。lib/surfaceCatalog.ts の SURFACE_INFO） */}
                {surfaceInfo && (
                  <Accordion title={`${model}の基本情報`} hint={`${surfaceJaMonth(surfaceInfo.released)}発売`}>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                      <dt className="text-ink-mute font-bold">発売</dt>
                      <dd>{surfaceJaMonth(surfaceInfo.released)}</dd>
                      <dt className="text-ink-mute font-bold">画面サイズ</dt>
                      <dd>{surfaceInfo.screen}</dd>
                      <dt className="text-ink-mute font-bold">タイプ</dt>
                      <dd>{surfaceInfo.formNote}</dd>
                      <dt className="text-ink-mute font-bold">対応 OS</dt>
                      <dd>Windows 11 に対応</dd>
                      <dt className="text-ink-mute font-bold">ドライバー更新期限</dt>
                      <dd>{surfaceJaMonth(surfaceInfo.supportEnd)}{surfaceInfo.supportEnd >= nowYm ? "まで" : "（終了）"}</dd>
                    </dl>
                    <p className="mt-3 text-[11px] text-ink-mute leading-relaxed">
                      出典: Microsoft Learn「<a href={SURFACE_LIFECYCLE_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">Surface デバイス ドライバーとファームウェアのライフサイクル</a>」・
                      「<a href={SURFACE_OS_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">Surface でサポートされている OS</a>」・
                      「<a href={SURFACE_SKU_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">システム SKU リファレンス</a>」。
                      CPU や付属品（キーボード・電源アダプタ）の有無は在庫ごとに異なるため、各店の商品ページで確認してください。
                    </p>
                  </Accordion>
                )}
                {/* Apple Watch の基本情報（Apple 公式で確かめた値だけ。発売年は公式のページにないので載せない。lib/watchCatalog.ts の WATCH_INFO） */}
                {/* watchOS 27 に対応するいちばん安い機種（基本情報のすぐ上。Ultra は出さない。11/12〜） */}
                {wPeers?.os27 && (
                  <div className="border-b border-line-soft">
                    <WatchOs27Line model={model} peers={wPeers} day={peerDay} flat />
                  </div>
                )}
                {watchInfo && (
                  <Accordion title={`${model}の基本情報`} hint={isWatchOS27(model) ? "watchOS 27 対応" : "watchOS 27 非対応"}>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                      <dt className="text-ink-mute font-bold">ケースのサイズ</dt>
                      <dd>{watchInfo.sizes.map((s) => `${s}mm`).join("・")}</dd>
                      <dt className="text-ink-mute font-bold">通信方式</dt>
                      <dd>{watchInfo.cellularOnly ? "GPS+Cellular（Cellular モデルのみ）" : "GPS／GPS+Cellular"}</dd>
                      <dt className="text-ink-mute font-bold">対応 OS</dt>
                      <dd>{isWatchOS27(model) ? "watchOS 27 に対応" : "watchOS 27 には対応していません"}</dd>
                      {isWatchOS27(model) && (
                        <>
                          <dt className="text-ink-mute font-bold">必要な iPhone</dt>
                          <dd>{WATCHOS27_IPHONE}</dd>
                        </>
                      )}
                    </dl>
                    <p className="mt-3 text-[11px] text-ink-mute leading-relaxed">
                      出典: Apple <a href="https://support.apple.com/ja-jp/108056" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">サポート（Apple Watch を識別する）</a>
                      ・<a href="https://www.apple.com/jp/watchos/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">watchOS の対応機種</a>
                    </p>
                  </Accordion>
                )}
                {/* Galaxy Watch・Pixel Watch の基本情報（2026-11-13〜。公式で確かめた値だけ。発売年月・更新の期限は確かめられていないので載せない） */}
                {(galaxyWatchInfo || pixelWatchInfo) && (
                  <Accordion title={`${model}の基本情報`} hint={(galaxyWatchInfo ?? pixelWatchInfo)!.sizes.map((s) => `${s}mm`).join("・")}>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                      <dt className="text-ink-mute font-bold">ケースのサイズ</dt>
                      <dd>{(galaxyWatchInfo ?? pixelWatchInfo)!.sizes.map((s) => `${s}mm`).join("・")}</dd>
                      <dt className="text-ink-mute font-bold">通信方式</dt>
                      <dd>{galaxyWatchInfo ? (galaxyWatchInfo.carriers.length === 1 ? `${galaxyWatchInfo.carriers[0]}（${galaxyWatchInfo.carriers[0]} モデルのみ）` : galaxyWatchInfo.carriers.join("／")) : "Wi-Fi（Bluetooth／Wi-Fi）／LTE（4G LTE）"}</dd>
                      {pixelWatchInfo && (
                        <>
                          <dt className="text-ink-mute font-bold">対応するスマートフォン</dt>
                          <dd>{pixelWatchInfo.android}のスマートフォン（ほとんどの機種）</dd>
                        </>
                      )}
                    </dl>
                    <p className="mt-3 text-[11px] text-ink-mute leading-relaxed">
                      出典: <a href={(galaxyWatchInfo ? GALAXY_WATCH_SOURCE : PIXEL_WATCH_SOURCE).url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">{(galaxyWatchInfo ? GALAXY_WATCH_SOURCE : PIXEL_WATCH_SOURCE).name}</a>
                      。日本で売られているモデルの情報です。
                    </p>
                  </Accordion>
                )}
                {/* Apple AirPods の基本スペック（2026-12-03〜。Apple 公式で確認した値だけ。lib/airpodsCatalog.ts） */}
                {airpodsInfo && (
                  <Accordion title={`${model}の基本スペック`} hint={`${airpodsInfo.year}年発売`}>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                      <dt className="text-ink-mute font-bold">発売年</dt>
                      <dd>{airpodsInfo.year}年</dd>
                      <dt className="text-ink-mute font-bold">チップ</dt>
                      <dd>{airpodsInfo.chip}</dd>
                      <dt className="text-ink-mute font-bold">アクティブノイズキャンセリング</dt>
                      <dd>{airpodsInfo.anc ? "あり" : "なし"}</dd>
                      <dt className="text-ink-mute font-bold">充電端子・ケース</dt>
                      <dd>{airpodsInfo.connector}</dd>
                    </dl>
                    <p className="mt-3 text-[11px] text-ink-mute leading-relaxed">
                      出典: Apple{" "}
                      <a href={AIRPODS_IDENTIFY_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">サポート（AirPods のモデルを調べる）</a>
                      ・<a href={airpodsInfo.specUrl ?? AIRPODS_COMPARE_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">{airpodsInfo.specUrl ? "技術仕様" : "AirPods を比較する"}</a>
                      。このページは左右＋充電ケースが揃った本体セットのみ集計しています。
                    </p>
                  </Accordion>
                )}
                {/* Galaxy Tab の基本情報（確かめた項目だけ。発売年月・チップは公式で確かめられないので出さない。lib/galaxyTabCatalog.ts） */}
                {galaxyTabInfo && (galaxyTabInfo.inch || galaxyTabInfo.panel || galaxyTabInfo.sPen) && (
                  <Accordion title={`${model}の基本情報`} hint={galaxyTabInfo.inch ? `${galaxyTabInfo.inch.toFixed(1)}インチ` : undefined}>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                      {galaxyTabInfo.inch && (
                        <>
                          <dt className="text-ink-mute font-bold">画面サイズ</dt>
                          <dd>{galaxyTabInfo.inch.toFixed(1)}インチ</dd>
                        </>
                      )}
                      {galaxyTabInfo.panel && (
                        <>
                          <dt className="text-ink-mute font-bold">画面の種類</dt>
                          <dd>{galaxyTabInfo.panel}</dd>
                        </>
                      )}
                      {galaxyTabInfo.sPen && (
                        <>
                          <dt className="text-ink-mute font-bold">Sペン</dt>
                          <dd>付属（新品の場合。中古は付属品を商品ページで確認）</dd>
                        </>
                      )}
                      <dt className="text-ink-mute font-bold">通信</dt>
                      <dd>Wi-Fi モデル</dd>
                    </dl>
                    <p className="mt-3 text-[11px] text-ink-mute leading-relaxed">
                      出典: Samsung{" "}
                      <a href={galaxyTabSupportUrl(model)!} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">サポート（{galaxyTabInfo.code}）</a>
                      {galaxyTabInfo.productUrl && <>・<a href={galaxyTabInfo.productUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">製品ページ</a></>}
                      。日本で売られている Wi-Fi モデルの情報です。
                    </p>
                  </Accordion>
                )}
                {/* Pixel のアップデート保証（Google 公式の年数と販売開始の年月から。lib/pixelCatalog.ts） */}
                {pixel && pixelUntil && (
                  <Accordion title={`${model}のアップデート保証`} hint={`${jaMonth(pixelUntil)}まで`}>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                      <dt className="text-ink-mute font-bold">販売開始</dt>
                      <dd>{jaMonth(pixel.available)}（米国 Google ストア）</dd>
                      <dt className="text-ink-mute font-bold">保証の年数</dt>
                      <dd>販売開始から{pixel.updateYears}年（OS・セキュリティ）</dd>
                      <dt className="text-ink-mute font-bold">保証の終わり</dt>
                      <dd>{jaMonth(pixelUntil)}ごろ</dd>
                    </dl>
                    <p className="mt-3 text-[11px] text-ink-mute leading-relaxed">
                      出典: Google「<a href="https://support.google.com/pixelphone/answer/4457705" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">Pixel のアップデート保証期間</a>」
                      「<a href="https://support.google.com/pixelphone/answer/15738422" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">デバイスが利用可能になった時期</a>」。
                      保証の終わりは、販売開始の年月に年数を足したものです。
                    </p>
                  </Accordion>
                )}
                {/* Xperia・AQUOS・OPPO・Xiaomi の型番とアップデート（メーカーの公式資料の値。未確認の項目は出さない。lib/androidInfo.ts）。
                    型番が1つも確かめられていない OPPO・Xiaomi の機種は、発売の文だけを「基本情報」として出す */}
                {androidInfo && (androidCodes.length > 0 || androidUpdates.length > 0 || releasedSentence(model)) && (
                  <Accordion title={androidCodes.length > 0 || androidUpdates.length > 0 ? `${model}の型番とアップデート` : `${model}の基本情報`} hint={androidUpdates.find((r) => r.label === "セキュリティ更新")?.value}>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                      {androidUpdates.map((r) => (
                        <div key={r.label} className="contents">
                          <dt className="text-ink-mute font-bold">{r.label}</dt>
                          <dd>{r.value}</dd>
                        </div>
                      ))}
                      {androidCodes.map((r) => (
                        <div key={r.label} className="contents">
                          <dt className="text-ink-mute font-bold">型番（{r.label}）</dt>
                          <dd>{r.value}</dd>
                        </div>
                      ))}
                    </dl>
                    {releasedSentence(model) && <p className="mt-3 text-[13px] leading-[1.7] text-gray-700">{releasedSentence(model)}</p>}
                    <p className="mt-3 text-[11px] text-ink-mute leading-relaxed">
                      出典: {updateSource(model).map((src, i) => (
                        <span key={src.url}>{i > 0 && "・"}<a href={src.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-600">{src.name}</a></span>
                      ))}。
                      {androidUpdates.some((r) => r.label === "セキュリティ更新") && "セキュリティ更新の終わりはメーカーの法人向け資料の値です。"}
                      {androidUpdates.length === 0 && "OS・セキュリティ更新の期間は、公式の記載を確かめられていないので載せていません。"}
                    </p>
                  </Accordion>
                )}
                {/* Galaxy の発売時期（lib/galaxyCatalog.ts。紹介文を外したので折りたたみの中に残す） */}
                {deviceOf(model) === "galaxy" && GALAXY_RELEASED[model] && (
                  <Accordion title={`${model}の基本情報`} hint={jaMonth(GALAXY_RELEASED[model])}>
                    <p className="text-[13px] leading-[1.7] text-gray-700">日本では{jaMonth(GALAXY_RELEASED[model])}に発売されました。</p>
                  </Accordion>
                )}
                {/* モデルの特徴 */}
                {series && (
                  <Accordion title={`${model}の特徴`}>
                    <div className="flex flex-wrap gap-1.5">
                      {badgesOf(model).map((b) => (
                        <span key={b} className="px-2.5 py-1 rounded-full text-xs bg-ground text-ink-sub border border-line">{b}</span>
                      ))}
                    </div>
                  </Accordion>
                )}
                  {faqs.length > 0 && (
                    <Accordion title="よくある質問" hint={`${faqs.length}件`}>
                      <div className="flex flex-col gap-3">
                        {faqs.map((f) => (
                          <div key={f.q} className="flex flex-col gap-1">
                            <h3 className="text-[13px] font-bold"><span className="text-brand-600 mr-1">Q.</span>{f.q}</h3>
                            <p className="text-[13px] leading-[1.7] text-gray-700"><span className="font-bold text-price mr-1">A.</span>{f.a}</p>
                          </div>
                        ))}
                        {isIphone && (
                          <Link href="/iphone/how-long" className="text-[13px] font-bold text-brand-600 hover:underline underline-offset-4">中古iPhoneはいつまで使える？機種別の一覧 &rarr;</Link>
                        )}
                      </div>
                    </Accordion>
                  )}
                </div>
              </div>

              {/* Proと無印を比べた横動画（iPhone 13〜17 の無印・Pro・Pro Max。lib/videos.ts） */}
              {video && (
                <div className="md:order-6 min-[1360px]:col-span-2">
                  <VideoEmbed video={video} heading={video.heading} />
                </div>
              )}
              {/* iPad の選ぶときの目安 */}
              {device === "ipad" && (
                <div className="md:order-6 min-[1360px]:col-span-2">
                  <IpadGuide model={model} byStorage={stats.byStorage} />
                </div>
              )}

              {/* スマホ: 修理のタイル（回線は要約の下・買取は安い在庫の下） */}
              {prTiles("md:hidden", false)}
              {/* PC: 買取と「直す？買い替える？」は本文に置く（右の固定サマリーは回線まで。下が画面からはみ出して見えなかった・ユーザー 10/27） */}
              {(showBuyback || showRepair) && (
                <div className="hidden md:grid md:order-6 min-[1360px]:col-span-2 grid-cols-2 gap-3 items-start">
                  {showRepair && <RepairOrReplace model={model} medianPrice={stats.medianPrice} medianStorage={stats.medianStorage} next={nextGen} />}
                  {buybackTile}
                </div>
              )}
            </>
          )}

          {/* 関連モデル・比較・予算別への導線 */}
          <div className="min-[1360px]:col-span-2 md:order-7 flex flex-col gap-4">
            {/* このモデルを含む比較 */}
            {comparesFor(model).length > 0 && (
              <section>
                <h2 className="text-[15px] font-bold mb-2">{model}と他モデルの中古価格を比較</h2>
                <div className="flex flex-wrap gap-1.5">
                  {comparesFor(model).map(([x, y]) => (
                    <Link key={comparePath(x, y)} href={comparePath(x, y)}
                      className="h-9 px-3.5 rounded-full text-[13px] bg-brand-50 border border-brand-200 text-brand-800 flex items-center hover:border-brand-600">
                      {x} vs {y}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* 関連モデル */}
            <section>
              <h2 className="text-[15px] font-bold mb-2">関連モデルの中古価格</h2>
              <div className="flex flex-wrap gap-1.5">
                {[...siblings, ...neighborSeries.flatMap((s) => s.models)].map((m) => (
                  <Link key={m} href={modelPagePath(m)}
                    className="h-9 px-3.5 rounded-full text-[13px] bg-white border border-gray-300 text-ink flex items-center hover:border-brand-600">
                    {m}
                  </Link>
                ))}
              </div>
              {/* この機種が買える予算（予算別ページへの導線。lib/budgetStats.ts の smallestBudgetFor） */}
              {budget && budgetDevice && (
                <Link href={budgetPath(budget.max, budgetDevice)} className={`mt-2.5 inline-block text-[13px] font-bold ${LINK} hover:underline underline-offset-2`}>
                  {budgetLabel(budget.max)}以下で買える{BUDGET_NAMES[budgetDevice]} ›
                </Link>
              )}
            </section>
          </div>

          {/* 回線・買取・修理の A8 インプレッション計測用の 1x1 画像（ページに1回だけ） */}
          <div className="absolute h-0 w-0 overflow-hidden" aria-hidden="true">
            {showSim && SIM_PLANS.flatMap((p) =>
              p.imgSrc ? [
                // eslint-disable-next-line @next/next/no-img-element
                <img key={`${p.name}-imp`} src={p.imgSrc} width={1} height={1} alt="" />,
              ] : [],
            )}
            {showBuyback && BUYBACK_PROGRAMS.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.name} src={p.imgSrc} width={1} height={1} alt="" />
            ))}
            {showRepair && REPAIR_PROGRAMS.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.name} src={p.imgSrc} width={1} height={1} alt="" />
            ))}
            {showRepair && INSURANCE_PROGRAMS.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.name} src={p.imgSrc} width={1} height={1} alt="" />
            ))}
          </div>
        </div>

        {/* PC: 右の固定サマリー */}
        {/* 11/15〜 価格のカードは流れ、スクロールした後は「最安値の1行・在庫を見る・回線」の小さい枠だけ固定する
            （ユーザー「回線のタイルをちゃんと映したい」: 1.3倍の拡大でバー全体 約1,500px が画面 949px に入らず、回線が見えていなかった。
            右のバーの回線のクリックは placement=side_sim で数える。12/1 に判定） */}
        <aside className="hidden md:flex flex-col gap-2.5 self-stretch" aria-label={`${model}のサマリー`}>
          {hasPrices ? (
            summaryCard(true)
          ) : (
            <div className="bg-white border border-line rounded-xl p-4 flex flex-col gap-3">
              <p className="text-sm font-bold">{model}</p>
              {statBlock(true)}
            </div>
          )}
          {(hasPrices || simTile) && (
            // 回線が上・最安値の枠が下（開いたときに価格のカードの直下へ「最安値・在庫を見る」が2回並ばないように）
            <div className="sticky top-[68px] flex flex-col gap-2.5">
              {simTile && (hasPrices ? simTile : <div data-placement="side_sim">{simTile}</div>)}
              {hasPrices && (
                <div className="bg-white border border-line rounded-xl px-3.5 py-3 flex items-center justify-between gap-3">
                  <span className="flex flex-col min-w-0">
                    <span className="text-[11px] text-ink-mute truncate">{model} 最安値</span>
                    <span className="text-xl font-bold text-price leading-tight">{yen(stats.minPrice!)}〜</span>
                  </span>
                  <a href="#list" className="shrink-0 h-10 px-4 rounded-xl bg-brand-600 hover:bg-brand-800 text-white flex items-center gap-1 text-sm font-bold">在庫を見る<ArrowDown className="w-4 h-4" aria-hidden="true" /></a>
                </div>
              )}
            </div>
          )}
        </aside>
      </main>

      {/* スマホ: 画面下に固定（機種名・最安値と、在庫へ） */}
      {hasStock && stats.minPrice !== null && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-10 bg-white border-t border-line px-4 pt-2 pb-2.5 flex items-center justify-between gap-2.5">
          <span className="text-[13px] font-bold min-w-0">
            {model} <span className="text-price whitespace-nowrap">{yen(stats.minPrice)}〜</span>
          </span>
          <a href="#list" className="shrink-0 h-11 px-4 rounded-xl bg-brand-600 text-white text-sm font-bold flex items-center">在庫を見る</a>
        </div>
      )}

      <SiteFooter />
    </div>
  );
}
