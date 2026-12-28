import Link from "next/link";
import type { Metadata } from "next";
import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import BankAppChecker from "@/app/components/BankAppChecker";
import VideoEmbed from "@/app/components/VideoEmbed";
import { VIDEOS } from "@/lib/videos";
import { modelPagePath } from "@/lib/catalog";
import { storageLabel, yen } from "@/lib/format";
import { getModelStats } from "@/lib/modelStats";
import { repairStatus } from "@/lib/appleVintage";
import { BANK_APPS, BANK_CHECKED, BANK_NEWS_SOURCE, IOS1877_SOURCE, OTHER_APPS } from "@/lib/bankApps";
import { SITE_NAME, SITE_URL, OG_BASE } from "@/lib/site";

// 機種ページと同じくビルドのたびに作る（1日3回）
export const dynamic = "force-static";

/**
 * 銀行アプリが使えなくなるiPhone（2026-12-25〜）: 12/23〜28 に各行が iOS 18 / 18.7.7 未満を締め出す件。
 * 機種の線引きは Apple 公式（iOS 18.7.7 の対象機種）、銀行ごとの条件は lib/bankApps.ts
 */
const PATH = "/iphone/bank-app";
const H1 = "銀行アプリが使えなくなるiPhoneはどれ？";
const TITLE = "銀行アプリが使えなくなるiPhoneはどれ？iOS 18・18.7.7の対象機種と銀行ごとの開始日【2026年12月】";
const DESCRIPTION = "ゆうちょ・三井住友・三菱UFJ・みずほ・りそななどの銀行アプリが、古い iOS の iPhone で順次使えなくなります。更新すれば使える機種と、更新できず買い替えになる機種、銀行ごとの開始日、中古の買い替え先の相場をまとめました。";

const CARD = "bg-white rounded-xl border border-line";
const LINK = "text-brand-600 underline underline-offset-2 hover:text-brand-800";
const slash = (iso: string) => iso.replace(/-0?/g, "/");

/** 買い替え先: iOS 27 に対応する機種のうち、相場の安いほうから選びやすい6機種 */
const CANDIDATES = ["iPhone SE (第2世代)", "iPhone SE (第3世代)", "iPhone 11", "iPhone 12", "iPhone 13", "iPhone 14"];

/** 始まる日ごとにまとめた銀行（lib/bankApps.ts の並び＝日付順） */
const DAYS = [...new Set(BANK_APPS.map((b) => b.day))].map((day) => ({ day, banks: BANK_APPS.filter((b) => b.day === day) }));

const DETAILS = "group border-t border-line-soft first:border-t-0";
const SUMMARY = "min-h-11 px-3.5 py-2.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-ground";
const Chevron = () => <span aria-hidden className="shrink-0 text-ink-mute text-xs transition-transform group-open:rotate-180">▾</span>;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { ...OG_BASE, title: `${TITLE} | ${SITE_NAME}`, description: DESCRIPTION, url: PATH, images: ["/iphone/opengraph-image"] },
};

export default async function BankAppPage() {
  const stats = await Promise.all(CANDIDATES.map((m) => getModelStats(m)));
  const rows = CANDIDATES.map((model, i) => ({ model, s: stats[i] }))
    .filter((r) => r.s.medianPrice !== null)
    .sort((a, b) => (a.s.medianPrice ?? 0) - (b.s.medianPrice ?? 0));
  const allRepairable = rows.every((r) => repairStatus(r.model).status === "service");
  const updated = stats.map((s) => s.lastUpdated).filter((d): d is Date => d !== null).sort((a, b) => b.getTime() - a.getTime())[0] ?? null;
  const dateText = (updated ?? new Date()).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric" });

  const lead = "ゆうちょ・三井住友などの銀行アプリは、2026年12月下旬から順次、iPhone 8・X 以前では使えなくなります。XS・XR 以降は、iOS を 18.7.7 以上に更新すれば使えます。";
  const priceText = rows.slice(0, 3).map((r) => `${r.model}が${yen(r.s.medianPrice ?? 0)}${r.s.medianStorage ? `（${storageLabel(r.s.medianStorage, r.model)}）` : ""}`).join("、");
  const need1877 = BANK_APPS.filter((b) => b.need === "18.7.7").map((b) => b.name).join("・");
  const unofficial = BANK_APPS.filter((b) => !b.official).map((b) => b.name).join("・");

  const faqs = [
    {
      q: "iOS 18 にしてあれば大丈夫？",
      a: `銀行によります。${need1877}は iOS 18.7.7 以上が条件なので、iOS 18.7.6 以前のままだと使えなくなります。「設定」→「一般」→「ソフトウェアアップデート」で更新してください。`,
    },
    {
      q: "iPhone XR・XS は買い替えたほうがいい？",
      a: "iOS 18.7.7 以上に更新すれば、今回の条件は満たせます。ただし iOS 27 には対応していません。三井住友銀行などは、対応する iOS を今後も引き上げると案内しているので、次に替えるなら iOS 27 に対応する iPhone 11 以降か SE（第2世代）以降が候補です。",
    },
    ...(priceText ? [{
      q: "銀行アプリのために買い替えるなら、中古でいくら？",
      a: `iOS 27 に対応する機種の中古の相場は、${dateText}時点で${priceText}です（在庫がいちばん多い容量の中央値）。`,
    }] : []),
    {
      q: "買い替える前にやることは？",
      a: "銀行のお知らせを先に読んでください。アプリで認証している口座は、解除や登録し直しが必要なことがあります。古い iPhone は、手続きが終わるまで手元に置いておくと安心です。",
    },
    {
      q: "Android のスマホも対象？",
      a: "このページでまとめた引き上げは iPhone（iOS）の話です。Android の条件は銀行ごとに違うので、お使いの銀行のお知らせで確認してください。",
    },
  ];

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "中古iPhoneの相場一覧", item: `${SITE_URL}/iphone` },
        { "@type": "ListItem", position: 3, name: H1, item: `${SITE_URL}${PATH}` },
      ],
    },
    { "@context": "https://schema.org", "@type": "WebPage", name: H1, url: `${SITE_URL}${PATH}`, description: lead, ...(updated ? { dateModified: updated.toISOString() } : {}) },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
  ];

  return (
    <div className="min-h-screen text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHeader label={H1} />

      <main className="max-w-3xl mx-auto px-4 py-6 flex flex-col gap-7">
        <div className="flex flex-col gap-2">
          <nav aria-label="パンくずリスト" className="text-xs text-ink-mute mb-2">
            <Link href="/" className="hover:text-brand-800">トップ</Link>
            <span className="mx-2">›</span>
            <Link href="/iphone" className="hover:text-brand-800">中古iPhoneの相場一覧</Link>
            <span className="mx-2">›</span>
            <span className="text-ink-sub">銀行アプリ</span>
          </nav>
          <h1 className="text-2xl md:text-3xl font-bold">銀行アプリが使えなくなる<span className="inline-block">iPhoneはどれ？</span></h1>
          <p className="text-[13px] md:text-sm text-ink-sub leading-relaxed">{lead}</p>
        </div>

        <BankAppChecker banks={BANK_APPS} />

        {/* 日付ごとの銀行。行を開くと、止まるものと代わりの方法 */}
        <section className="flex flex-col gap-2">
          <h2 className="text-lg md:text-xl font-bold">銀行ごとの開始日</h2>
          <ol className={`${CARD} overflow-hidden`}>
            {DAYS.map((d) => (
              <li key={d.day} className="flex border-t border-line first:border-t-0">
                <div className="w-[76px] shrink-0 pl-3.5 py-2.5 border-r border-line-soft leading-tight">
                  <b className="text-lg">{d.day}</b><small className="block text-[11px] text-ink-mute">から順次</small>
                </div>
                <div className="flex-1 min-w-0">
                  {d.banks.map((b) => (
                    <details key={b.name} className={DETAILS}>
                      <summary className={`${SUMMARY} flex items-center gap-2`}>
                        <span className="flex-1 min-w-0 text-sm font-bold">{b.name}</span>
                        <span className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold ${b.need === "18" ? "bg-brand-50 text-brand-800" : "bg-brand-800 text-white"}`}>iOS {b.need}〜</span>
                        <Chevron />
                      </summary>
                      <dl className="px-3.5 pb-3 grid grid-cols-[5rem_1fr] gap-x-2 gap-y-1 text-[12px] leading-relaxed">
                        <dt className="text-ink-mute">いつから</dt><dd>{b.start}</dd>
                        <dt className="text-ink-mute">止まるもの</dt><dd>{b.stop}</dd>
                        {b.alt && <><dt className="text-ink-mute">代わり・注意</dt><dd>{b.alt}</dd></>}
                        <dt className="text-ink-mute">出典</dt><dd><a href={b.url} target="_blank" rel="noopener" className={LINK}>{b.official ? "銀行のお知らせ" : "ITmedia NEWS の記事"}</a></dd>
                      </dl>
                    </details>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          <p className="text-[11px] text-ink-mute leading-relaxed">「iOS 18.7.7〜」は、iOS 18 でも 18.7.6 までは使えなくなります。{slash(BANK_CHECKED)}確認（{unofficial}は報道）。日程は変わることがあります。</p>
        </section>

        <VideoEmbed video={VIDEOS.bankApp} heading={VIDEOS.bankApp.heading} />

        <section className="flex flex-col gap-2">
          <h2 className="text-lg md:text-xl font-bold">PayPay・楽天・証券のアプリは？</h2>
          <ul className="grid md:grid-cols-3 gap-2">
            {OTHER_APPS.map((x) => (
              <li key={x.name} className={`${CARD} px-3.5 py-3`}>
                <div className="flex items-center justify-between gap-2">
                  <b className="text-sm">{x.name}</b>
                  <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-50 text-brand-800">{x.need}</span>
                </div>
                <b className="block mt-1.5 text-[13px]">{x.status}<span className={`ml-2 font-normal ${x.stop ? "text-warn" : "text-ink-mute"}`}>{x.stop ? "使えない" : "停止日は未発表"}</span></b>
                <p className="mt-0.5 text-[12px] text-ink-sub leading-relaxed">{x.note}（<a href={x.url} target="_blank" rel="noopener" className={LINK}>お知らせ</a>）</p>
              </li>
            ))}
          </ul>
        </section>

        {rows.length > 0 && (
          <section id="price" className="flex flex-col gap-2 scroll-mt-4">
            <h2 className="text-lg md:text-xl font-bold">買い替えるなら、中古でいくら？</h2>
            <ul className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {rows.map((r) => (
                <li key={r.model}>
                  <Link href={modelPagePath(r.model)} className={`${CARD} block h-full px-3.5 py-3 hover:border-brand-200`}>
                    <b className="block text-sm">{r.model}</b>
                    <b className="block mt-1 text-xl text-price">{(r.s.medianPrice ?? 0).toLocaleString()}<small className="text-xs">円</small></b>
                    <small className="block text-[11px] text-ink-mute">{r.s.medianStorage && `${storageLabel(r.s.medianStorage, r.model)}の相場・`}{r.s.count.toLocaleString()}件</small>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-ink-mute leading-relaxed">どれも iOS 27 に対応{allRepairable && "・Apple の修理も可"}。在庫がいちばん多い容量の中央値（{dateText}時点）。<Link href="/about#data" className={LINK}>集計の方法</Link></p>
          </section>
        )}

        <section className="flex flex-col gap-2">
          <h2 className="text-lg md:text-xl font-bold">よくある質問</h2>
          <div className={`${CARD} overflow-hidden`}>
            {faqs.map((f) => (
              <details key={f.q} className={DETAILS}>
                <summary className={`${SUMMARY} flex items-center justify-between gap-3 text-[13px]`}><h3 className="font-bold">{f.q}</h3><Chevron /></summary>
                <p className="px-3.5 pb-3 text-[13px] text-ink-sub leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-1 text-[11px] text-ink-mute leading-relaxed">
          <h2 className="text-sm font-bold text-ink-sub">出典</h2>
          <p>
            更新できる機種: <a href={IOS1877_SOURCE} target="_blank" rel="noopener" className={LINK}>Apple「iOS 18.7.7 のセキュリティコンテンツ」</a>・
            銀行の条件: 各行のお知らせと<a href={BANK_NEWS_SOURCE} target="_blank" rel="noopener" className={LINK}>ITmedia NEWS（2026/12/23）</a>
          </p>
          <p className="mt-2 flex flex-col gap-1.5 text-sm">
            <Link href="/iphone/how-long" className="font-bold text-brand-600 hover:underline underline-offset-4">中古iPhoneはいつまで使える？機種別の一覧 &rarr;</Link>
            <Link href="/iphone" className="font-bold text-brand-600 hover:underline underline-offset-4">中古iPhoneの相場一覧 &rarr;</Link>
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
