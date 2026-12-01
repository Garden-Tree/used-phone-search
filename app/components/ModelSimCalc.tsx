"use client";

import { useState } from "react";
import Link from "next/link";
import { REP_TIER_GB, SIM_PLANS, SIM_PRICES_CHECKED } from "@/lib/simPlans";

// 機種ページの「中古の<機種>＋回線で月いくら？」（12/2〜 案C。スマホの機種ページだけ。ほかのページは SimTile のまま）。
// 月のデータ量を選ぶと、各社の「その量を使える段のうちいちばん低い月額」と本体の相場（ページの相場＝在庫がいちばん多い容量の中央値）から
// 2年の総額と月あたりを出す。静的 HTML は既定（〜20GB＝REP_TIER_GB）の並びで出し、選択はブラウザの状態だけ。
// 広告の決まり: 最安・お得・実質0円・無料・ポイント・キャンペーンは書かない。クリックは data-placement="model_sim"・data-gb で shop_click に（side_sim と比べる）
const CHOICES = [3, 20, 40, 100];
const yen = (n: number) => n.toLocaleString("ja-JP");

export default function ModelSimCalc({ model, bodyPrice, storageText, updatedText }: { model: string; bodyPrice: number; storageText: string | null; updatedText: string | null }) {
  const [gb, setGb] = useState(CHOICES.includes(REP_TIER_GB) ? REP_TIER_GB : 20);
  const rows = SIM_PLANS.map((p, i) => ({ p, i, t: p.tiers.filter((x) => x.gb >= gb).sort((a, b) => a.monthly - b.monthly)[0] }))
    .sort((a, b) => (a.t ? bodyPrice + a.t.monthly * 24 : Infinity) - (b.t ? bodyPrice + b.t.monthly * 24 : Infinity) || a.i - b.i);
  const checked = `${Number(SIM_PRICES_CHECKED.slice(5, 7))}/${Number(SIM_PRICES_CHECKED.slice(8, 10))}`;
  return (
    <div data-placement="model_sim" className="bg-white border border-line rounded-xl p-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <b className="text-[15px] leading-snug">中古の{model}＋回線で月いくら？</b>
        <span className="shrink-0 text-[10px] font-normal text-ink-mute border border-line rounded px-1 py-px leading-none">PR</span>
      </div>
      <div className="text-xs text-ink-sub">月に使うデータ量は？</div>
      <div role="group" aria-label="月に使うデータ量" className="grid grid-cols-4 gap-[3px] bg-ground rounded-[10px] p-[3px]">
        {CHOICES.map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={g === gb}
            onClick={() => setGb(g)}
            className={`h-9 rounded-lg text-[13px] font-bold ${g === gb ? "bg-brand-800 text-white" : "text-ink-sub hover:bg-white"}`}
          >
            〜{g}GB
          </button>
        ))}
      </div>
      <div className="flex flex-col" aria-live="polite">
        {rows.map(({ p, t }) =>
          t ? (
            <div key={p.name} className="flex items-center gap-2.5 py-2 min-h-[58px] border-t border-line-soft first:border-t-0">
              <div className="flex-1 min-w-0 leading-snug">
                <b className="text-sm">{p.name}</b>
                <small className="block text-[11px] text-ink-mute">{t.plan ? `${t.plan} ${t.label}` : t.label}・月{yen(t.monthly)}円</small>
              </div>
              <div className="text-right leading-tight tabular-nums">
                <b className="text-[17px]">月{yen(Math.round((bodyPrice + t.monthly * 24) / 24))}円</b>
                <small className="block text-[10px] text-ink-mute">2年 {yen(bodyPrice + t.monthly * 24)}円</small>
              </div>
              <a
                href={p.href}
                target="_blank"
                rel="sponsored nofollow noopener"
                data-shop-click=""
                data-shop={`${p.name}（回線）`}
                data-model={model}
                data-link-type={p.linkType}
                data-gb={gb}
                style={p.style}
                aria-label={`${p.name}の公式サイト`}
                className="shrink-0 w-16 h-10 rounded-[9px] flex items-center justify-center text-xs font-bold hover:opacity-90"
              >
                公式 ›
              </a>
            </div>
          ) : (
            <div key={p.name} className="flex items-center gap-2.5 py-2 min-h-[58px] border-t border-line-soft first:border-t-0 opacity-45">
              <div className="flex-1 min-w-0 leading-snug">
                <b className="text-sm">{p.name}</b>
                <small className="block text-[11px] text-ink-mute">この量の段なし（{p.tiers[p.tiers.length - 1].label}まで）</small>
              </div>
            </div>
          ),
        )}
      </div>
      <p className="text-[10px] text-ink-mute leading-snug">
        2年の目安＝本体 {yen(bodyPrice)}円（{storageText ? `${storageText}の相場` : "相場"}{updatedText ? `・${updatedText}` : ""}）＋その量を使える段の月額×24。月額は税込・割引なし・各種手数料等別（{checked} 各社公式）
      </p>
      <Link href="/sim" className="self-end text-[12px] text-brand-600 underline underline-offset-2 hover:text-brand-800">ほかの機種で比べる ›</Link>
    </div>
  );
}
