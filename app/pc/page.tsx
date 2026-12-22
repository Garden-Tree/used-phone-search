import Link from "next/link";
import type { Metadata } from "next";
import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import AdDisclosure from "@/app/components/AdDisclosure";
import { affiliateLinkType, affiliateUrl } from "@/lib/affiliate";
import { yen } from "@/lib/format";
import { SITE_NAME, SITE_URL, OG_BASE } from "@/lib/site";
import { bestWithin, cpuMemoryMatrix, getPcItems, pcBudgetPath, PC_BUDGETS, PC_MIN_INDEX_ITEMS, pcShopLabels, type PcItem } from "@/lib/pcInventory";
import PcItemRow, { type PcRowItem } from "@/app/components/PcItemRow";
import PcItemList from "@/app/components/PcItemList";
import PcMatrixGroups from "@/app/components/PcMatrixGroups";
import { getMacMatrix, MAC_GROUP_ORDER } from "@/lib/pcMac";
import { hubWebPage } from "@/lib/hubSummary";
import { PC_SHOP_INFO } from "@/lib/pcShops";

// 中古パソコン（Windows のノート・デスクトップ）の最安値・相場（2026-10-27〜）。在庫はビルド（1日3回）のたびに更新
export const dynamic = "force-static";

const nowJst = new Date(Date.now() + 9 * 3600_000);
const YEAR_MONTH = `${nowJst.getUTCFullYear()}年${nowJst.getUTCMonth() + 1}月`;
const TITLE = `中古パソコン・中古PCの最安値と相場【${YEAR_MONTH}】Windows 11対応・MacBook比較`;
const DESCRIPTION =
  "中古パソコン（Windowsノート・デスクトップ・MacBook）の価格・相場を専門店7社から毎日比較。3万・5万・8万円以内のおすすめ、CPU・メモリ・SSD別相場、保証期間（最大3年）も一覧で比較できます。";

export async function generateMetadata(): Promise<Metadata> {
  const items = await getPcItems();
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/pc" },
    openGraph: { ...OG_BASE, title: `${TITLE} | ${SITE_NAME}`, description: DESCRIPTION, url: "/pc" },
    ...(items.length < PC_MIN_INDEX_ITEMS ? { robots: { index: false, follow: true } } : {}),
  };
}

const RANK_NOTE: Record<string, string> = { S: "未使用に近い", A: "美品", B: "良品", C: "並品", J: "訳あり" };

// リンク先（A8）はここで作って、一覧（クライアント）には出来上がった URL だけ渡す
const withLink = (p: PcItem): PcRowItem => {
  const href = affiliateUrl(p.shopName, p.url);
  return { ...p, href, linkType: affiliateLinkType(href) };
};

export default async function PcIndexPage() {
  const items = await getPcItems();
  const notes = items.filter((p) => p.formFactor === "note");
  const desktops = items.filter((p) => p.formFactor === "desktop");
  const noteMatrix = cpuMemoryMatrix(items, "note");
  const deskMatrix = cpuMemoryMatrix(items, "desktop");
  const macMatrix = await getMacMatrix();
  const macCount = macMatrix.rows.reduce((n, r) => n + r.count, 0);

  const shopCounts = new Map<string, number>();
  for (const p of items) shopCounts.set(p.shopName, (shopCounts.get(p.shopName) ?? 0) + 1);
  const activeShopNum = shopCounts.size;
  const activePcShops = PC_SHOP_INFO.filter((s) => (shopCounts.get(s.name) ?? 0) > 0);
  const win11Notes = notes.filter((p) => p.win11 && p.conditionRank !== "J").sort((a, b) => a.price - b.price);
  const todayStr = `${nowJst.getUTCFullYear()}/${nowJst.getUTCMonth() + 1}/${nowJst.getUTCDate()}`;
  const pcSummary = items.length > 0
    ? win11Notes.length > 0
      ? `${todayStr}時点の中古Windowsパソコンは${activeShopNum}社・${items.length.toLocaleString()}件。Win11対応ノートは${yen(win11Notes[0].price)}〜（相場約${(Math.round(win11Notes[Math.floor(win11Notes.length / 2)].price / 1000) / 10).toFixed(1)}万円）、専門店の保証は最長3年です。`
      : `${todayStr}時点の中古パソコン在庫は${activeShopNum}社・${items.length.toLocaleString()}件（ノート${notes.length.toLocaleString()}件・デスクトップ${desktops.length.toLocaleString()}件）。専門店の保証は最長3年です。`
    : null;

  const jsonLd = [{
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "中古パソコンの最安値・相場", item: `${SITE_URL}/pc` },
    ],
  }, ...hubWebPage(TITLE, "/pc", pcSummary)];

  return (
    <div className="min-h-screen text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHeader label="パソコン" />

      {/* 一覧は1列なので PC でも 860px に（全幅だと機種名と値段の間が 1000px 空いた。11/2） */}
      <main className="max-w-[892px] mx-auto px-4 py-6">
        <nav aria-label="パンくずリスト" className="text-xs text-ink-mute mb-4">
          <Link href="/" className="hover:text-brand-800">トップ</Link>
          <span className="mx-2">›</span>
          <span className="text-ink-sub">中古パソコン</span>
        </nav>

        <h1 className="text-2xl md:text-3xl font-bold mb-1.5">中古パソコンの最安値・相場</h1>
        {items.length === 0 ? (
          <p className="text-sm text-ink-sub mb-1.5">在庫準備中</p>
        ) : (
          <p className="text-sm text-ink-sub mb-1.5">
            {activeShopNum}社・<strong>{items.length.toLocaleString()}件</strong>（ノート {notes.length.toLocaleString()} / デスクトップ {desktops.length.toLocaleString()}）
          </p>
        )}
        {pcSummary && <p className="text-xs text-ink-mute mb-2 leading-relaxed">{pcSummary}</p>}
        <AdDisclosure compact />

        <nav aria-label="予算から探す" className="my-2.5 flex flex-wrap gap-2">
          {PC_BUDGETS.map((budget) => (
            <Link key={budget} href={pcBudgetPath(budget)}
              className="px-3.5 min-h-9 inline-flex items-center rounded-full text-sm font-bold bg-white border border-line text-ink-sub hover:border-brand-200 hover:text-brand-800 whitespace-nowrap">
              {budget / 10000}万円以内
            </Link>
          ))}
        </nav>

        {notes.length > 0 && (
          <section className="mt-4 mb-8">
            <h2 className="text-xl font-bold mb-1">予算別おすすめノート</h2>
            <p className="text-xs text-ink-mute mb-3">Win11対応・訳あり除く</p>
            <div className="grid md:grid-cols-3 gap-4">
              {PC_BUDGETS.map((budget) => {
                const best = bestWithin(items, "note", budget, 3);
                return (
                  <div key={budget} className="bg-white rounded-xl border border-line overflow-hidden">
                    <h3 className="bg-ground text-sm">
                      <Link href={pcBudgetPath(budget)} className="flex justify-between px-4 py-2 font-bold hover:text-brand-800">
                        <span>{yen(budget)}以内</span>
                        <span className="text-xs font-normal text-brand-600">もっと見る ›</span>
                      </Link>
                    </h3>
                    {best.length === 0 ? (
                      <p className="px-4 py-3 text-sm text-ink-mute">いまは在庫がありません</p>
                    ) : (
                      best.map((p, i) => <PcItemRow key={p.url} p={withLink(p)} first={i === 0} />)
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className="my-8">
          <h2 className="text-xl font-bold mb-3">ショップ別の保証</h2>
          <div className="bg-white rounded-xl border border-line overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ground text-xs text-ink-mute">
                <tr>
                  <th className="text-left px-4 py-2 font-bold whitespace-nowrap">ショップ</th>
                  <th className="text-left px-4 py-2 font-bold whitespace-nowrap">保証</th>
                  <th className="text-right px-4 py-2 font-bold whitespace-nowrap">在庫</th>
                </tr>
              </thead>
              <tbody>
                {activePcShops.map((s) => (
                  <tr key={s.name} className="border-t border-line-soft">
                    <td className="px-4 py-2.5 font-bold whitespace-nowrap">
                      <a href={s.guaranteeUrl} target="_blank" rel="noopener noreferrer" className="hover:text-brand-800 underline underline-offset-2 decoration-line">
                        {s.label}
                      </a>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink-sub whitespace-nowrap">
                      <span className={s.yearWarranty ? "font-bold text-safe" : "font-bold text-ink"}>{s.warrantyShort}</span>
                      <span className="text-[11px] text-ink-mute ml-1.5">{s.warrantyNote}</span>
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums text-xs text-ink-mute">
                      {(shopCounts.get(s.name) ?? 0).toLocaleString()}件
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {[
          { title: "条件別の相場（ノート）", m: noteMatrix },
          { title: "条件別の相場（デスクトップ）", m: deskMatrix },
        ].map(({ title, m }) =>
          m.rows.length === 0 ? null : (
            <section key={title} className="my-8">
              <h2 className="text-xl font-bold mb-1">{title}</h2>
              <p className="text-xs text-ink-mute mb-3">CPU世代 × メモリの中央値</p>
              <PcMatrixGroups m={m} />
            </section>
          ),
        )}

        {macMatrix.rows.length > 0 && (
          <section className="my-8">
            <div className="flex items-baseline justify-between mb-1">
              <h2 className="text-xl font-bold">MacBook の相場</h2>
              <Link href="/mac" className="text-xs text-brand-600 hover:text-brand-800">一覧 ›</Link>
            </div>
            <p className="text-xs text-ink-mute mb-3">機種 × メモリの中央値</p>
            <PcMatrixGroups m={macMatrix} head="機種 ＼ メモリ" order={MAC_GROUP_ORDER} />
          </section>
        )}

        {[
          { title: "ノートパソコンの在庫（安い順）", list: notes },
          { title: "デスクトップパソコンの在庫（安い順）", list: desktops },
        ].map(({ title, list }) =>
          list.length === 0 ? null : (
            <section key={title} className="my-8">
              <h2 className="text-xl font-bold mb-3">{title}</h2>
              <PcItemList items={list.map(withLink)} />
            </section>
          ),
        )}

        <section className="mt-8 pt-6 border-t border-line-soft text-xs text-ink-mute leading-relaxed space-y-2">
          {items.length > 0 && (
            <p>
              対象ショップ（{pcShopLabels(items).join("・")}）のWindowsパソコン <strong>{items.length.toLocaleString()}件</strong>
              （ノート {notes.length.toLocaleString()}件・デスクトップ {desktops.length.toLocaleString()}件）
              {macCount > 0 && <>・MacBook <strong>{macCount.toLocaleString()}件</strong></>}。
            </p>
          )}
          <p>
            Windows 10 のサポートは終わっています。いま買うなら Windows 11 対応 CPU（Intel 第8世代以降・Core Ultra・AMD Ryzen 2000 以降）が目安です
            （Microsoft「<a href="https://learn.microsoft.com/ja-jp/windows-hardware/design/minimum/supported/windows-11-supported-intel-processors" target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-800">Windows 11 でサポートされている Intel プロセッサ</a>」）。
            メモリは8GBあれば事務・ネットは足り、複数アプリを同時に開くなら16GBが安心です。
          </p>
          <p>
            状態ランクは店ごとの基準です（{Object.entries(RANK_NOTE).map(([k, v]) => `${k}＝${v}`).join("・")}の目安にそろえ、店の表記を添えています。PC next はランクの表記がない再生パソコンです）。
            訳あり品は動作に不具合がある場合があり、保証がつかないことがあります。
          </p>
          <p>価格は税込・取得時点のものです。在庫・保証・付属品は各店のページでご確認ください。</p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
