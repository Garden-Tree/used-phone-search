import Link from "next/link";
import type { Metadata } from "next";
import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import { modelPagePath } from "@/lib/catalog";
import { storageLabel, yen } from "@/lib/format";
import { getModelStats } from "@/lib/modelStats";
import { repairStatus } from "@/lib/appleVintage";
import { BANK_APPS, BANK_CHECKED, BANK_NEWS_SOURCE, IOS1877_SOURCE } from "@/lib/bankApps";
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

const GROUPS = [
  { models: "iPhone 8・8 Plus・X 以前", sub: "7・6s・SE（第1世代）なども", answer: "使えなくなる", tone: "text-warn", todo: "iOS 18 に更新できません。アプリを使うなら買い替えです" },
  { models: "iPhone XS・XS Max・XR", sub: "", answer: "更新すれば使える", tone: "", todo: "iOS 18.7.7 以上に更新します。iOS 27 には対応していません" },
  { models: "iPhone 11 以降・SE（第2世代）以降", sub: "", answer: "更新すれば使える", tone: "", todo: "最新の iOS に更新します。買い替えは要りません" },
];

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

  const lead = "iOS 18 に更新できない iPhone 8・8 Plus・X 以前では、ゆうちょ・三井住友・みずほなどの銀行アプリが2026年12月下旬から順次使えなくなります。iPhone XS・XR 以降と SE（第2世代）以降は、iOS 18.7.7 以上に更新すれば使えます。";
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

        <section className={`${CARD} divide-y divide-line-soft`} aria-label="機種ごとの答え">
          {GROUPS.map((g) => (
            <div key={g.models} className="px-3.5 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-bold">{g.models}{g.sub && <span className="block text-[11px] font-normal text-ink-mute">{g.sub}</span>}</span>
                <span className={`shrink-0 text-sm font-bold ${g.tone}`}>{g.answer}</span>
              </div>
              <p className="mt-1 text-[12px] text-ink-sub">{g.todo}</p>
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg md:text-xl font-bold">銀行ごとの開始日と条件</h2>
          <ul className={`${CARD} divide-y divide-line-soft`}>
            {BANK_APPS.map((b) => (
              <li key={b.name} className="px-3.5 py-3 text-[13px]">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-bold text-sm">{b.name}</h3>
                  <span className="shrink-0 font-bold">iOS {b.need} 以上</span>
                </div>
                <dl className="mt-1.5 grid grid-cols-[5.5rem_1fr] gap-x-2 gap-y-1 text-[12px] leading-relaxed">
                  <dt className="text-ink-mute">いつから</dt><dd>{b.start}</dd>
                  <dt className="text-ink-mute">止まるもの</dt><dd>{b.stop}</dd>
                  {b.alt && <><dt className="text-ink-mute">更新できない人</dt><dd>{b.alt}</dd></>}
                </dl>
                <a href={b.url} target="_blank" rel="noopener" className={`${LINK} mt-1 inline-block text-[11px]`}>{b.official ? "銀行のお知らせ" : "ITmedia NEWS の記事"}</a>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-ink-mute leading-relaxed">
            {slash(BANK_CHECKED)}確認。{unofficial}は報道で確認した内容です。日程や条件は変わることがあるので、手続きの前に銀行のお知らせを見てください。ここにない銀行でも、同じ引き上げが進んでいます。
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg md:text-xl font-bold">iOS の確認と更新</h2>
          <ol className={`${CARD} divide-y divide-line-soft text-[13px]`}>
            <li className="px-3.5 py-2.5"><span className="font-bold">今の iOS を見る</span><span className="block text-ink-sub">「設定」→「一般」→「情報」→「iOSバージョン」</span></li>
            <li className="px-3.5 py-2.5"><span className="font-bold">更新する</span><span className="block text-ink-sub">バックアップを取ってから「設定」→「一般」→「ソフトウェアアップデート」</span></li>
            <li className="px-3.5 py-2.5"><span className="font-bold">買い替えるなら、先に銀行のお知らせを読む</span><span className="block text-ink-sub">アプリで認証している口座は、解除や登録し直しが必要なことがあります。古い iPhone は手続きが終わるまで手元に置いておくと安心です</span></li>
          </ol>
        </section>

        {rows.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="text-lg md:text-xl font-bold">買い替えるなら、中古の相場</h2>
            <p className="text-[13px] text-ink-sub">どれも iOS 27 に対応{allRepairable && "し、Apple の修理も受けられ"}{allRepairable ? "ます" : "しています"}。相場の安い順です。</p>
            <div className={`${CARD} overflow-hidden`}>
              <table className="w-full text-[13px] tabular-nums">
                <caption className="sr-only">銀行アプリを使い続けるための買い替え先と中古の相場</caption>
                <thead className="bg-ground text-[11px] text-ink-mute">
                  <tr>
                    <th scope="col" className="text-left font-normal pl-3.5 pr-2 py-2">機種</th>
                    <th scope="col" className="text-right font-normal pl-2 pr-3.5 py-2">中古の相場</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.model} className="border-t border-line-soft">
                      <th scope="row" className="text-left font-normal pl-3.5 pr-2 py-2.5"><Link href={modelPagePath(r.model)} className="font-bold text-brand-600 hover:text-brand-800">{r.model}</Link></th>
                      <td className="text-right pl-2 pr-3.5 py-2.5 whitespace-nowrap">
                        <span className="font-bold">{yen(r.s.medianPrice ?? 0)}</span>
                        {r.s.medianStorage && <span className="block text-[10px] text-ink-mute">{storageLabel(r.s.medianStorage, r.model)}・{r.s.count.toLocaleString()}件</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-ink-mute leading-relaxed">在庫がいちばん多い容量の中央値（{dateText}時点・大手中古ショップの販売中の在庫）。<Link href="/about#data" className={LINK}>集計の方法</Link></p>
          </section>
        )}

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
