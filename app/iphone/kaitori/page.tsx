import Link from "next/link";
import type { Metadata } from "next";
import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import BuybackPrices from "@/app/components/BuybackPrices";
import VideoEmbed from "@/app/components/VideoEmbed";
import { IPHONE_CATALOG, LEGACY_SERIES, modelToSlug } from "@/lib/catalog";
import { storageLabel, yen } from "@/lib/format";
import { BUYBACK_PROGRAMS } from "@/lib/buyback";
import { buybackCountText, freshBuybackShops, getBuybackList, type BuybackCell } from "@/lib/buybackPrices";
import { SITE_NAME, SITE_URL, OG_BASE } from "@/lib/site";
import { kaitoriPath } from "@/lib/kaitoriModel";
import { VIDEOS } from "@/lib/videos";

// 機種ページと同じくビルドのたびに作る（買取価格の取得は週1回）
export const dynamic = "force-static";

/**
 * iPhone の買取価格を店ごとに比べる一覧（2026-10-28〜）。機種ごとに1行・セルをタップで店へ（ネットオフは A8）。
 * 「iphone 買取価格 比較」「iphone13 買取価格」の検索向け。数字は lib/buybackPrices.ts（表 BuybackPrice）
 */
const PATH = "/iphone/kaitori";
/** 見出しとタイトル。店名・店数は更新できている店から作る */
async function heading() {
  const { shops } = await freshBuybackShops();
  const names = shops.map((s) => s.name).join("・");
  const h1 = `iPhoneの買取価格を${buybackCountText(shops.length)}比較`;
  return { shops, names, h1, title: `${h1}｜機種ごとの一覧${names ? `（${names}）` : ""}【毎週更新】` };
}
const MODELS = [...IPHONE_CATALOG.flatMap((s) => s.models), ...LEGACY_SERIES.flatMap((s) => s.models)];

const CARD = "bg-white rounded-xl border border-line";
const LINK = "text-brand-600 underline underline-offset-2 hover:text-brand-800";

export async function generateMetadata(): Promise<Metadata> {
  const { shops, names, title } = await heading();
  const description = `iPhone の買取価格を、${names ? `${names}の` : ""}${buybackCountText(shops.length)}機種ごとに比べた一覧。きれいな状態の値段を並べ、いちばん高い店に色を付けています。タップで店の買取ページへ（毎週更新）。`;
  return { title, description, alternates: { canonical: PATH }, openGraph: { ...OG_BASE, title: `${title} | ${SITE_NAME}`, description, url: PATH, images: ["/iphone/opengraph-image"] } };
}

/** 買取の店へのリンク（表のセルと同じ rel・計測の属性） */
function BuybackLink({ cell, className = "", children }: { cell: BuybackCell; className?: string; children: React.ReactNode }) {
  return (
    <a href={cell.href} target="_blank" rel={cell.linkType === "a8" ? "sponsored nofollow noopener" : "nofollow noopener"}
      data-shop-click="" data-shop={`${cell.shop}（買取）`} data-model="kaitori" data-link-type={cell.linkType}
      className={`inline-block py-1 whitespace-nowrap ${className}`}>
      {children}
    </a>
  );
}

export default async function KaitoriPage() {
  const [{ shops, h1 }, { rows, updated }] = await Promise.all([heading(), getBuybackList(MODELS)]);
  const dateText = (updated ?? new Date()).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric" });
  // 店ごとに「いちばん高い」になった機種の数（同じ値の店が2つ以上の行は数えない）
  const compared = rows.filter((r) => r.cells.length >= 2);
  const wins = shops.map((s) => ({
    shop: s.name,
    n: compared.filter((r) => r.best?.shop === s.name && r.cells.filter((c) => c.price === r.best?.price).length === 1).length,
  }));
  // 店の差がいちばん大きい機種（表の容量で）
  const gap = compared.filter((r) => r.best)
    .map((r) => ({ r, diff: r.best!.price - Math.min(...r.cells.map((c) => c.price)) })).sort((a, b) => b.diff - a.diff)[0];
  const gapText = gap && gap.diff > 0 ? `店の差がいちばん大きいのは${gap.r.model}（${storageLabel(gap.r.storage, gap.r.model)}）の${yen(gap.diff)}です。` : "";
  const lead = compared.length > 0
    ? `${dateText}時点、iPhone ${compared.length}機種の買取価格（きれいな状態）を${buybackCountText(shops.length)}比べると、いちばん高い店は${wins.filter((w) => w.n > 0).sort((a, b) => b.n - a.n).map((w) => `${w.shop}が${w.n}機種`).join("・")}でした。${gapText}`
    : null;
  const sample = rows.find((r) => r.model === "iPhone 15") ?? rows[0];

  const faqs = [
    ...(sample && sample.best
      ? [{
          q: `${sample.model}の買取価格はいくら？`,
          a: `${storageLabel(sample.storage, sample.model)}のきれいな状態で、${sample.cells.map((c) => `${c.shop} ${yen(c.price)}`).join("・")}です（${dateText}時点・店の表示）。${sample.cells.length >= 2 ? `いちばん高いのは${sample.best.shop}です。` : ""}`,
        }]
      : []),
    {
      q: "表の値段で必ず売れる？",
      a: "いいえ。店が表示している上限の目安です。実際の査定は、傷・バッテリーの状態・付属品・ネットワーク利用制限などで下がります。ネットオフの値段は特典を含み、バッテリー最大容量85%以上が条件です。",
    },
    {
      q: "「きれいな状態」とは？",
      a: `店ごとの区分のうち、${shops.map((s) => `${s.name}は「${s.goodLabel}」`).join("、")}を比べています。区分の基準は店ごとに違います。`,
    },
  ];

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "中古iPhoneの相場一覧", item: `${SITE_URL}/iphone` },
        { "@type": "ListItem", position: 3, name: "iPhoneの買取価格", item: `${SITE_URL}${PATH}` },
      ],
    },
    ...(lead ? [{ "@context": "https://schema.org", "@type": "WebPage", name: h1, url: `${SITE_URL}${PATH}`, description: lead, ...(updated ? { dateModified: updated.toISOString() } : {}) }] : []),
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
  ];

  return (
    <div className="min-h-screen text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHeader label="iPhoneの買取価格" />

      <main className="max-w-3xl mx-auto px-4 py-6 flex flex-col gap-7">
        <div className="flex flex-col gap-2">
          <nav aria-label="パンくずリスト" className="text-xs text-ink-mute mb-2">
            <Link href="/" className="hover:text-brand-800">トップ</Link>
            <span className="mx-2">›</span>
            <Link href="/iphone" className="hover:text-brand-800">中古iPhoneの相場一覧</Link>
            <span className="mx-2">›</span>
            <span className="text-ink-sub">買取価格</span>
          </nav>
          <h1 className="text-2xl md:text-3xl font-bold">{h1}</h1>
          {lead && <p className="text-[13px] md:text-sm text-ink-sub leading-relaxed">{lead}</p>}
          <p className="text-[11px] md:text-xs text-ink-mute">
            <span className="inline-block mr-1 px-1 py-px rounded border border-line font-bold">PR</span>
            広告を含みます（{[...shops.filter((s) => s.a8Href).map((s) => s.name), "「ほかの買取店」"].join("・")}のリンクは A8.net 経由）
          </p>
        </div>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg md:text-xl font-bold">機種ごとの買取価格（きれいな状態）</h2>
          {/* スマホは1機種を2段に（表だと右の店が画面の外にはみ出した。11/2）: 上にいちばん高い店、下にほかの店。md から表 */}
          <ul className={`md:hidden ${CARD} divide-y divide-line-soft`}>
            {rows.map((r) => {
              const others = r.cells.filter((c) => c !== r.best);
              return (
                <li key={r.model} className="px-3.5 py-2 text-[13px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0">
                      <Link href={kaitoriPath(r.model)} className="font-bold text-brand-600 hover:text-brand-800">{r.model.replace("iPhone ", "")}</Link>
                      <span className="ml-1.5 text-[10px] text-ink-mute whitespace-nowrap">{storageLabel(r.storage, r.model)}{r.storages > 1 ? `・ほか${r.storages - 1}容量` : ""}</span>
                    </span>
                    {r.best && <BuybackLink cell={r.best} className="shrink-0 tabular-nums">
                      <span className="text-[10px] text-ink-mute mr-1">{r.best.shop}</span><span className={`font-bold ${r.cells.length > 1 ? "text-price" : "text-ink"}`}>{yen(r.best.price)}</span>
                    </BuybackLink>}
                  </div>
                  {others.length > 0 && (
                    <p className="text-[11px] text-ink-mute tabular-nums">
                      {others.map((c, i) => (
                        <span key={c.shop}>{i > 0 && "・"}<BuybackLink cell={c} className="hover:text-brand-800">{c.shop} {yen(c.price)}</BuybackLink></span>
                      ))}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="hidden md:block">
          <BuybackPrices
            rowLabel="機種・容量"
            model={() => "kaitori"}
            rows={rows.map((r) => ({
              key: r.model,
              label: <Link href={kaitoriPath(r.model)} id={modelToSlug(r.model)} className="font-bold text-brand-600 hover:text-brand-800 scroll-mt-16">{r.model.replace("iPhone ", "")}</Link>,
              sub: `${storageLabel(r.storage, r.model)}${r.storages > 1 ? `・ほか${r.storages - 1}容量` : ""}`,
              cells: r.cells,
              best: r.best,
            }))}
          />
          </div>
          <p className="text-[11px] text-ink-mute leading-relaxed">
            店が表示している買取価格の上限（{dateText}時点・週1回取得）。赤い値がその機種でいちばん高い店。ほかの容量と、売って買い替えたときの差額は機種名から機種ごとのページへ。ネットオフは特典込み・バッテリー85%以上が条件。実際の査定は状態で下がります。
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg md:text-xl font-bold">ほかの買取店</h2>
          <div className={`${CARD} divide-y divide-line-soft`}>
            {BUYBACK_PROGRAMS.filter((p) => !shops.some((s) => s.name === p.name)).map((p) => (
              <a key={p.name} href={p.href} target="_blank" rel="sponsored nofollow noopener" data-shop-click="" data-shop={`${p.name}（買取）`} data-model="kaitori" data-link-type="a8"
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-ground">
                <span className="text-sm font-bold">{p.name}</span>
                <span className="text-[11px] text-ink-mute">PR ›</span>
              </a>
            ))}
          </div>
          {BUYBACK_PROGRAMS.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={`${p.name}-imp`} src={p.imgSrc} width={1} height={1} alt="" className="absolute" />
          ))}
        </section>

        <VideoEmbed video={VIDEOS.tradeInVsBuyback} heading={VIDEOS.tradeInVsBuyback.heading} />

        <section className="flex flex-col gap-3">
          <h2 className="text-lg md:text-xl font-bold">よくある質問</h2>
          {faqs.map((f) => (
            <div key={f.q} className="text-sm">
              <h3 className="font-bold"><span className="text-brand-600 mr-1">Q.</span>{f.q}</h3>
              <p className="text-ink-sub leading-relaxed mt-1">{f.a}</p>
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-1 text-[11px] text-ink-mute leading-relaxed">
          <h2 className="text-sm font-bold text-ink-sub">出典</h2>
          <p>
            {shops.map((s, i) => (
              <span key={s.name}>{i > 0 && "・"}<a href={s.source.url} target="_blank" rel="nofollow noopener" className={LINK}>{s.source.label}</a></span>
            ))}の買取価格の表示（{dateText}時点）。
          </p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/iphone/resale-value" className="font-bold text-brand-600 hover:underline underline-offset-4 text-sm">発売から何年でいくら下がる？実質いくら &rarr;</Link>
            <Link href="/iphone" className="font-bold text-brand-600 hover:underline underline-offset-4 text-sm">中古iPhoneの相場一覧 &rarr;</Link>
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
