import Link from "next/link";
import type { Metadata } from "next";
import DeviceCard, { DeviceList } from "@/app/components/DeviceCard";
import GoodPicks from "@/app/components/GoodPicks";
import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import AdDisclosure from "@/app/components/AdDisclosure";
import SimTile from "@/app/components/SimTile";
import VideoEmbed from "@/app/components/VideoEmbed";
import { VIDEOS } from "@/lib/videos";
import { modelPagePath } from "@/lib/catalog";
import { BUDGET_NAMES, budgetLabel, SUMAHO_BUDGETS, budgetPath, budgetsOf, sumahoBudgetPath, type BudgetDevice } from "@/lib/budgets";
import { cheapestUnder, getBudgetModels } from "@/lib/budgetStats";
import { SITE_NAME, SITE_URL, OG_BASE } from "@/lib/site";
import { storageLabel, yen } from "@/lib/format";
import { marketOf } from "@/lib/sameBudget";
import type { ModelMarket } from "@/lib/marketStats";
import { GALAXY_SHOPS, IPAD_SHOPS, PIXEL_SHOPS, SHOPS, type Shop } from "@/lib/shops";
import { activeShops } from "@/lib/activeShops";
import { jaMonth, updateUntil } from "@/lib/pixelCatalog";
import { GALAXY_RELEASED } from "@/lib/galaxyCatalog";

/**
 * 予算別ページの中身（iPhone: app/budget/[slug]、iPad・Pixel・Galaxy: app/<種類>/budget/[slug]）。
 * 文言の違いは TEXT だけにまとめる。「対応」は iPhone・iPad は最新 OS の対応、Pixel は Google のアップデート保証が残っているか
 */
type DeviceText = {
  name: string;
  /** TEXT の値は全店の数。表示には withActiveShops でいま在庫がある店の数に置き換えたものを使う */
  shops: number;
  /** 機種一覧のページ（パンくず・下のボタン）。iPhone は検索ページへ */
  hub?: { path: string; name: string; cta: string; ctaNote: string };
  /** 導入文の「〜でいちばん新しいのは」 */
  supportedLead: string;
  supportedNote: string;
  legacyTitle: string;
  legacyNote: string;
  /** 表の機種名の下に添える一言 */
  subOf?: (model: string) => string | undefined;
  /**
   * 発売の新しさで並べられるか。Galaxy は発売年月を公式で確かめていないので false
   * （「新しい順」「いちばん新しいのは」と書かず、シリーズ順に並べる）
   */
  byRelease?: false;
};

const TEXT: Record<BudgetDevice, DeviceText> = {
  iphone: {
    name: BUDGET_NAMES.iphone, shops: SHOPS.length,
    supportedLead: "最新の iOS 27 に対応した機種で",
    supportedNote: "iOS 27 対応。機種名から容量別・状態別の価格まとめへ",
    legacyTitle: "iOS 27 非対応の旧機種",
    legacyNote: "最新の iOS や一部のアプリが使えないため、メイン機には向きません（サブ機・撮影用など）",
  },
  ipad: {
    name: BUDGET_NAMES.ipad, shops: IPAD_SHOPS.length,
    hub: { path: "/ipad", name: "中古iPad", cta: "中古iPadの相場を機種別に見る", ctaNote: "機種ごとに相場（中央値）・最安値・在庫数を比較できます" },
    supportedLead: "最新の iPadOS 27 に対応した機種で",
    supportedNote: "iPadOS 27 対応。機種名から容量別・状態別の価格まとめへ",
    legacyTitle: "iPadOS 27 非対応の旧機種",
    legacyNote: "最新の iPadOS や一部のアプリが使えないため、長く使うには向きません",
  },
  pixel: {
    name: BUDGET_NAMES.pixel, shops: PIXEL_SHOPS.length,
    hub: { path: "/pixel", name: "中古Google Pixel", cta: "中古Pixelの相場を機種別に見る", ctaNote: "機種ごとに相場（中央値）・最安値・アップデート保証の期限を比較できます" },
    supportedLead: "Google のアップデート保証が残っている機種で",
    supportedNote: "アップデート保証が残っている機種。機種名から容量別・状態別の価格まとめへ",
    legacyTitle: "アップデート保証が終わった機種",
    legacyNote: "OS・セキュリティの更新が届かないため、長く使うには向きません",
    subOf: (model) => { const u = updateUntil(model); return u ? `保証 ${jaMonth(u)}まで` : undefined; },
  },
  galaxy: {
    name: BUDGET_NAMES.galaxy, shops: GALAXY_SHOPS.length,
    hub: { path: "/galaxy", name: "中古Galaxy", cta: "中古Galaxyの相場を機種別に見る", ctaNote: "機種ごとに相場（中央値）・最安値・在庫数を比較できます" },
    // 2022年以降の機種だけ載せている（Samsung は機種ごとの保証期間を出していないので、対応・非対応は分けない）
    supportedLead: "",
    supportedNote: "2022年以降の機種（日本での発売が新しい順）。機種名から容量別・状態別の価格まとめへ",
    legacyTitle: "",
    legacyNote: "",
    subOf: (model) => (GALAXY_RELEASED[model] ? `${jaMonth(GALAXY_RELEASED[model])}発売` : undefined),
  },
};

const SHOPS_OF: Record<BudgetDevice, Shop[]> = { iphone: SHOPS, ipad: IPAD_SHOPS, pixel: PIXEL_SHOPS, galaxy: GALAXY_SHOPS };

async function withActiveShops(device: BudgetDevice): Promise<DeviceText> {
  return { ...TEXT[device], shops: (await activeShops(SHOPS_OF[device])).length };
}

export async function budgetMetadata(max: number, device: BudgetDevice): Promise<Metadata> {
  const t = await withActiveShops(device);
  const rows = await getBudgetModels(max, device);
  const newest = rows.find((r) => r.supported) ?? rows[0];
  const label = budgetLabel(max);
  const byRelease = t.byRelease !== false;
  // 10/28〜: 検索結果で答えが見えるよう、いちばん新しい機種と最安値をタイトルの頭に（5〜8位なのに押されていなかった。ideas/2026-10-28-analysis.md）。
  // 機種名は頭の「iPhone」などを外し（「中古iPhoneはiPhone 13」と重なるため）、かっこも外す（値段のかっこと重なるため）。
  // 「iPad (第8世代)」→「第8世代」・「iPad mini (第6世代)」→「mini 第6世代」
  const short = newest ? newest.model.replace(/^(iPhone|iPad|Google Pixel|Pixel|Galaxy)\s*/, "").replace(/\s*\((.+?)\)/g, " $1").trim() : "";
  const title = byRelease && newest
    ? `${label}以下の${t.name}は${short}（${yen(newest.minPrice)}〜）｜${rows.length}機種の最安値【毎日更新】`
    : `${label}以下で買える${t.name}｜${byRelease ? "予算内でいちばん新しい機種" : "機種ごとの最安値"}【毎日更新】`;
  const description = newest
    ? `${label}以下で買える${t.name}は${rows.length}機種・${rows.reduce((n, r) => n + r.count, 0).toLocaleString()}件。${byRelease ? `いちばん新しいのは${newest.model}（${yen(newest.minPrice)}〜）。` : ""}大手中古ショップ${t.shops}社の在庫から機種ごとの最安値を比較。`
    : `${label}以下で買える${t.name}を大手中古ショップ${t.shops}社の在庫から探せます。`;
  const path = budgetPath(max, device);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...OG_BASE, title: `${title} | ${SITE_NAME}`, description, url: path, images: ["/opengraph-image"] },
    robots: rows.length === 0 ? { index: false, follow: true } : undefined,
  };
}

/** ビルドした日（日本時間。機種ページの冒頭の1文と同じ書き方） */
const todayJa = () => new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric" });

/**
 * 冒頭の1文（10/27〜。AI 検索の引用が予算別ページにも来ているので、機種ページの buildSummary と同じ形にそろえる:
 * 日付・機種数・件数・いちばん新しい機種と最安・店数）。画面の最初の段落と JSON-LD の description に同じ文を使う
 */
function budgetLead(p: {
  label: string; t: DeviceText; rows: { model: string; minPrice: number; count: number }[]; newest?: { model: string; minPrice: number };
  /** 相場（在庫がいちばん多い容量の中央値）が予算に収まる、いちばん新しい機種と、それより新しくて最安値なら予算に届く機種（11/3〜） */
  fit?: { model: string; market: ModelMarket }; reach?: { model: string; minPrice: number; count: number }[];
}): string {
  const { label, t, rows, newest, fit, reach = [] } = p;
  if (rows.length === 0) return `${todayJa()}時点、${label}以下の${t.name}の在庫はありません。`;
  const total = rows.reduce((n, r) => n + r.count, 0);
  // 11/3〜: 最安値だけで「いちばん新しいのは」と答えると、予算内が数件・電池の弱い1台の機種が答えになる（5万円で iPhone 14 が9件）。
  // 相場で収まる機種を先に答え、最安値なら届く新しい機種を続ける（ChatGPT は相場で答え、うちは引用されなかった。ideas/2026-11-03.md）
  if (fit && t.byRelease !== false) {
    const m = fit.market;
    const reachText = reach.length > 0
      ? `安い1台を探せば${reach.map((r) => `${r.model}（${yen(r.minPrice)}〜・${label}以下 ${r.count.toLocaleString()}件）`).join("・")}も届きます。`
      : "";
    return `${todayJa()}時点、${t.supportedLead}${t.supportedLead ? "、" : ""}相場で${label}以内に収まるいちばん新しい機種は${fit.model}（相場${yen(m.medianPrice)}${m.medianStorage !== null ? `・${storageLabel(m.medianStorage, fit.model)}` : ""}）。${reachText}${label}以下の在庫は${rows.length}機種・${total.toLocaleString()}件（ジャンク品を除く・大手中古ショップ${t.shops}店）。`;
  }
  const lead = newest && t.byRelease !== false ? `${t.supportedLead}いちばん新しいのは${newest.model}（${yen(newest.minPrice)}〜）。` : "";
  return `${todayJa()}時点、${label}以下で買える${t.name}は${rows.length}機種・${total.toLocaleString()}件（ジャンク品を除く）。${lead}大手中古ショップ${t.shops}店の在庫を集計。`;
}

/** 相場を「予算に収まる」と言うのに要る在庫の数（数件の値付けで決まらないように。lib/sameBudget.ts と同じ） */
const FIT_MIN_COUNT = 5;

export async function BudgetView({ max, device }: { max: number; device: BudgetDevice }) {
  const t = await withActiveShops(device);
  const label = budgetLabel(max);
  const rows = await getBudgetModels(max, device);
  const supported = rows.filter((r) => r.supported);
  const legacy = rows.filter((r) => !r.supported);

  // 予算内で買える新しい機種（最新 OS 対応・Pixel は保証が残っているもの）それぞれの最安の在庫
  const picks = (await Promise.all(supported.slice(0, 6).map((r) => cheapestUnder(r.model, max)))).filter(
    (d) => d !== null,
  );

  const path = budgetPath(max, device);
  // 機種ごとの相場（種類ごとにワーカーで1回だけ集計した値を使い回す）
  const market = await marketOf(device);
  const fitIdx = supported.findIndex((r) => { const m = market.get(r.model); return m !== undefined && m.count >= FIT_MIN_COUNT && m.medianPrice <= max; });
  const fit = fitIdx >= 0 ? { model: supported[fitIdx].model, market: market.get(supported[fitIdx].model)! } : undefined;
  // 収まる機種のすぐ上（新しい側）から2機種まで、古い順に
  const reach = fitIdx > 0 ? supported.slice(0, fitIdx).reverse().slice(0, 2) : [];
  const lead = budgetLead({ label, t, rows, newest: supported[0], fit, reach });
  // ページの要約（AI の検索が日付と数字をそのまま引用できるように。機種ページと同じ形）
  const webPage = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${label}以下で買える${t.name}`,
    url: `${SITE_URL}${path}`,
    description: lead,
    dateModified: new Date().toISOString(),
  };
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "トップ", item: SITE_URL },
      ...(t.hub ? [{ "@type": "ListItem", position: 2, name: t.hub.name, item: `${SITE_URL}${t.hub.path}` }] : []),
      { "@type": "ListItem", position: t.hub ? 3 : 2, name: `${label}以下の${t.name}`, item: `${SITE_URL}${path}` },
    ],
  };

  return (
    <div className="min-h-screen text-ink">
      <SiteHeader label="予算から探す" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webPage) }} />

      <main className="max-w-[1360px] mx-auto px-4 py-6">
        <nav aria-label="パンくずリスト" className="text-xs text-ink-mute mb-4">
          <Link href="/" className="hover:text-brand-800">トップ</Link>
          <span className="mx-2">›</span>
          {t.hub && (
            <>
              <Link href={t.hub.path} className="hover:text-brand-800">{t.hub.name}</Link>
              <span className="mx-2">›</span>
            </>
          )}
          <span className="text-ink-sub">{label}以下の{t.name}</span>
        </nav>

        <h1 className="text-2xl md:text-3xl font-bold mb-3">{label}以下で買える{t.name}</h1>
        {/* 冒頭の1文（機種ページと同じ形。h1 の直後の最初の段落に1文だけ） */}
        <p className="text-ink-sub mb-4 leading-relaxed">
          {lead}
          <Link href="/about#data" className="text-brand-600 hover:text-brand-800 ml-1 whitespace-nowrap">集計の方法</Link>
        </p>
        <AdDisclosure compact />

        {/* 予算の切り替え */}
        <div className="flex flex-wrap gap-2 my-6">
          {budgetsOf(device).map((b) => (
            <Link
              key={b}
              href={budgetPath(b, device)}
              className={`px-3.5 min-h-10 inline-flex items-center rounded-full text-sm font-bold border ${
                b === max
                  ? "bg-brand-800 text-white border-brand-800"
                  : "bg-white border-line text-ink-sub hover:border-brand-200 hover:text-brand-800"
              }`}
            >
              {budgetLabel(b)}以下
            </Link>
          ))}
        </div>

        {supported.length > 0 && (
          <section className="mb-10">
            <h2 className="text-xl md:text-2xl font-bold mb-1">{label}以下で買える機種（{t.byRelease === false ? "シリーズ順" : "新しい順"}）</h2>
            <p className="text-xs text-ink-mute mb-4">{t.supportedNote}</p>
            <div className="bg-white rounded-xl border border-line overflow-hidden">
              {/* 11/3〜 相場の列（在庫がいちばん多い容量の中央値・機種ページと同じ）。予算に収まる相場は緑青の文字 */}
              <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-3 md:gap-x-4 px-4 md:px-5 py-3 bg-ground text-xs font-bold text-ink-mute">
                <span>機種</span>
                <span className="text-right">最安値</span>
                <span className="text-right">相場</span>
                <span className="text-right w-14">{label}以下</span>
              </div>
              {supported.map((r) => {
                const m = market.get(r.model);
                const fits = m !== undefined && m.count >= FIT_MIN_COUNT && m.medianPrice <= max;
                return (
                  <Link
                    key={r.model}
                    href={modelPagePath(r.model)}
                    className="grid grid-cols-[1fr_auto_auto_auto] gap-x-3 md:gap-x-4 px-4 md:px-5 py-3 border-t border-line-soft hover:bg-ground items-center tabular-nums"
                  >
                    <span className="min-w-0">
                      <span className="block font-bold text-ink">{r.model} <span className="text-gray-300">›</span></span>
                      {t.subOf?.(r.model) && <span className="block text-[11px] text-ink-mute">{t.subOf(r.model)}</span>}
                    </span>
                    <span className="text-right font-bold text-price">{yen(r.minPrice)}</span>
                    <span className={`text-right text-sm ${fits ? "font-bold text-safe" : "text-ink-sub"}`}>
                      {m ? yen(m.medianPrice) : "-"}
                      {m?.medianStorage != null && <span className="block text-[10px] font-normal text-ink-mute">{storageLabel(m.medianStorage, r.model)}</span>}
                    </span>
                    <span className="text-right w-14 text-sm text-ink-mute">{r.count.toLocaleString()}件</span>
                  </Link>
                );
              })}
            </div>
            <p className="text-[11px] text-ink-mute mt-2">相場＝在庫がいちばん多い容量の中央値（予算を問わない）。<span className="text-safe font-bold">緑</span>は相場が{label}以内の機種</p>
          </section>
        )}

        {picks.length > 0 && (
          <section className="mb-10">
            <h2 className="text-xl md:text-2xl font-bold mb-1">{t.byRelease === false ? "機種ごとの最安在庫" : "新しい機種の最安在庫"}</h2>
            <p className="text-xs text-ink-mute mb-4">上の表の{t.byRelease === false ? "上から6機種の" : "新しい機種から、"}それぞれいちばん安い在庫</p>
            <DeviceList>
              {picks.map((d) => <DeviceCard key={d.id} device={d} />)}
            </DeviceList>
          </section>
        )}

        {/* Pixel・Galaxy は「ランクB以上・電池85%以上で選ぶなら」の1台も（10/31〜。電池の%を書く店が少なく にこスマ が出やすい） */}
        {(device === "pixel" || device === "galaxy") && supported.length > 0 && (
          <GoodPicks models={supported.slice(0, 10).map((r) => r.model)} max={max} placement="good_pick_budget" />
        )}

        {/* 回線のタイル（PR）。スマホの予算ページだけ（iPad には出さない） */}
        {device !== "ipad" && (supported.length > 0 || picks.length > 0) && <SimTile className="mb-10 md:max-w-2xl" />}
        {/* 予算別の BEST5 の横動画（11月の回・11/2〜）。iPhone の予算別だけ */}
        {device === "iphone" && <VideoEmbed video={VIDEOS.monthly202612} heading={VIDEOS.monthly202612.heading} className="mb-10" />}
        {device === "pixel" && max === 50000 && <VideoEmbed video={VIDEOS.under50k} heading={VIDEOS.under50k.heading} className="mb-10" />}

        {legacy.length > 0 && (
          <section className="mb-10">
            <h2 className="text-lg font-bold mb-1">{t.legacyTitle}</h2>
            <p className="text-xs text-ink-mute mb-3">{t.legacyNote}</p>
            <div className="flex flex-wrap gap-2">
              {legacy.map((r) => (
                <Link key={r.model} href={modelPagePath(r.model)}
                  className="px-3.5 min-h-10 inline-flex items-center gap-1.5 rounded-full text-sm bg-white border border-line text-ink-sub hover:border-brand-200 hover:text-brand-800">
                  {r.model} <span className="font-bold text-price">{yen(r.minPrice)}〜</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Android も含めたスマホ全体のページへ（iPhone・Pixel・Galaxy。同じ予算があるときだけ） */}
        {device !== "ipad" && SUMAHO_BUDGETS.includes(max) && (
          <p className="mb-6 text-sm">
            <Link href={sumahoBudgetPath(max)} className="font-bold text-brand-600 hover:text-brand-800">
              {device === "iphone" ? "Android も含めて" : "iPhone・ほかの Android も含めて"}{label}以下の中古スマホを見る ›
            </Link>
          </p>
        )}

        {/* 同じ予算のほかの種類（「中古スマホ 2万円以下」のように種類を決めずに探す人向け）。その種類に同じ予算がなければ、すぐ上の予算 */}
        <section className="mb-10">
          <h2 className="text-lg font-bold mb-3">同じ予算でほかの種類も見る</h2>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(BUDGET_NAMES) as BudgetDevice[]).filter((d) => d !== device).map((d) => {
              const b = budgetsOf(d).find((x) => x >= max) ?? budgetsOf(d)[budgetsOf(d).length - 1];
              return (
                <Link key={d} href={budgetPath(b, d)}
                  className="px-3.5 min-h-10 inline-flex items-center rounded-full text-sm bg-white border border-line text-ink-sub hover:border-brand-200 hover:text-brand-800">
                  {budgetLabel(b)}以下の{BUDGET_NAMES[d]}
                </Link>
              );
            })}
          </div>
        </section>

        <div className="text-center mb-4">
          {/* 検索ページは機種の指定がないと iPhone だけの一覧になるので、iPad・Pixel は機種一覧へ */}
          <Link
            href={t.hub ? t.hub.path : `/search?${new URLSearchParams({ maxPrice: String(max) }).toString()}`}
            rel={t.hub ? undefined : "nofollow"}
            className="inline-flex items-center px-8 h-12 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-800"
          >
            {t.hub ? t.hub.cta : `${label}以下の在庫をすべて見る`} &rarr;
          </Link>
          <p className="text-xs text-ink-mute mt-3">
            {t.hub ? t.hub.ctaNote : "容量・状態ランク・バッテリー残量で絞り込めます"}
          </p>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
