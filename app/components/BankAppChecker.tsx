"use client";

import { useState } from "react";
import { Check, ChevronRight, Landmark, X } from "lucide-react";
import type { BankApp } from "@/lib/bankApps";

// /iphone/bank-app の「あなたの場合」。iPhone と銀行を選ぶと、いつから・どうすればいいかを1つだけ答える。
// 静的 HTML は既定（8・X 以前 × ゆうちょ）で出し、選択はブラウザの状態だけ
const PHONES = [
  { key: "old", name: "8・X 以前", sub: "7・8 Plus も", ok: false },
  { key: "xs", name: "XS・XR", sub: "XS Max も", ok: true },
  { key: "new", name: "11 以降", sub: "SE 第2世代〜も", ok: true },
] as const;

function Phone({ ok }: { ok: boolean }) {
  return (
    <span aria-hidden className="relative block w-11 h-[76px] rounded-[10px] border-[3px] border-brand-900 bg-white">
      <span className="absolute top-1 left-1/2 -translate-x-1/2 w-3.5 h-1 rounded-full bg-brand-900" />
      <Landmark className={`absolute inset-0 m-auto w-5 h-5 ${ok ? "text-brand-600" : "text-ink-mute"}`} />
      <span className={`absolute -right-2.5 -bottom-1.5 w-6 h-6 rounded-full border-2 border-white text-white flex items-center justify-center ${ok ? "bg-brand-600" : "bg-warn"}`}>
        {ok ? <Check className="w-3.5 h-3.5" strokeWidth={3.5} /> : <X className="w-3.5 h-3.5" strokeWidth={3.5} />}
      </span>
    </span>
  );
}

export default function BankAppChecker({ banks }: { banks: BankApp[] }) {
  const [phone, setPhone] = useState<(typeof PHONES)[number]["key"]>("old");
  const [bankName, setBankName] = useState("ゆうちょ銀行");
  const p = PHONES.find((x) => x.key === phone) ?? PHONES[0];
  const b = banks.find((x) => x.name === bankName) ?? banks[0];
  return (
    <section className="bg-white rounded-xl border border-line p-3.5 flex flex-col gap-4" aria-label="自分の場合を調べる">
      <div className="flex flex-col gap-2">
        <h2 className="text-[15px] font-bold">使っている iPhone は？</h2>
        <div role="group" aria-label="使っている iPhone" className="grid grid-cols-3 gap-2">
          {PHONES.map((x) => (
            <button
              key={x.key}
              type="button"
              aria-pressed={x.key === phone}
              onClick={() => setPhone(x.key)}
              className={`rounded-xl border-2 px-1 pt-3 pb-2.5 flex flex-col items-center gap-2 ${x.key === phone ? "border-brand-600 bg-brand-50" : "border-line hover:border-brand-200"}`}
            >
              <Phone ok={x.ok} />
              <span className="text-center leading-tight">
                <b className="block text-sm whitespace-nowrap">{x.name}</b>
                <small className="block mt-0.5 text-[11px] text-ink-mute whitespace-nowrap">{x.sub}</small>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-[15px] font-bold">使っている銀行は？</h2>
        <div role="group" aria-label="使っている銀行" className="flex flex-wrap gap-1.5">
          {banks.map((x) => (
            <button
              key={x.name}
              type="button"
              aria-pressed={x.name === b.name}
              onClick={() => setBankName(x.name)}
              className={`min-h-10 px-3 rounded-full border text-[13px] font-bold ${x.name === b.name ? "bg-brand-800 border-brand-800 text-white" : "bg-white border-line text-ink-sub hover:border-brand-200"}`}
            >
              {x.short}
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite" className="border-t border-line pt-3.5 flex flex-col gap-2.5">
        <div className="flex items-center gap-3">
          <span aria-hidden className={`shrink-0 w-11 h-11 rounded-full text-white flex items-center justify-center ${p.ok ? "bg-brand-600" : "bg-warn"}`}>
            {p.ok ? <Check className="w-6 h-6" strokeWidth={3} /> : <X className="w-6 h-6" strokeWidth={3} />}
          </span>
          <p className="leading-snug">
            <span className="block text-xs text-ink-mute">{b.name}・iPhone {p.name}</span>
            <b className="block text-lg">{p.ok ? `iOS ${b.need} 以上で使える` : `${b.day}から順次、${b.part ?? ""}使えなくなる`}</b>
          </p>
        </div>
        {p.ok ? (
          <>
            <p className="flex flex-wrap items-center gap-x-0.5 gap-y-1 text-[13px] font-bold">
              <span className="w-full text-xs font-normal text-ink-sub">更新のしかた</span>{["設定", "一般", "ソフトウェアアップデート"].map((t, i) => (
                <span key={t} className="inline-flex items-center gap-0.5">{i > 0 && <ChevronRight aria-hidden className="w-4 h-4 text-ink-mute" />}<span className="px-2 py-1 rounded-md bg-ground">{t}</span></span>
              ))}
            </p>
            {phone === "xs" && <p className="text-xs text-ink-sub">iOS 27 には対応していないので、次に条件が上がると使えなくなることがあります。</p>}
          </>
        ) : (
          <>
            <dl className="grid grid-cols-[5.5rem_1fr] gap-x-2 gap-y-1 text-[13px] leading-relaxed">
              <dt className="text-ink-mute">止まるもの</dt><dd>{b.stop}</dd>
              {b.alt && <><dt className="text-ink-mute">代わり・注意</dt><dd>{b.alt}</dd></>}
            </dl>
            <a href="#price" className="h-12 rounded-xl bg-brand-600 hover:bg-brand-800 text-white text-sm font-bold flex items-center justify-center">買い替え先の相場を見る</a>
          </>
        )}
      </div>
    </section>
  );
}
