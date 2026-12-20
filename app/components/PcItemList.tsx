"use client";

import { useMemo, useState } from "react";
import { findPcShop } from "@/lib/pcShops";
import PcItemRow, { type PcRowItem } from "./PcItemRow";

const STEP = 20;
const BUDGET_OPTS = [0, 30000, 50000, 80000] as const;

// prisma をクライアントに混ぜないため、lib/pcInventory.ts の cpuScore と同等の軽量版
function clientCpuScore(p: PcRowItem): number {
  const cls = (f: string) => (/[i ]9$/.test(f) ? 6 : /[i ]7$/.test(f) ? 5 : /[i ]5$/.test(f) ? 3 : 0);
  if (p.cpuFamily.startsWith("Core Ultra")) return 140 + cls(p.cpuFamily);
  if (p.cpuFamily.startsWith("Core i") && p.cpuGen) return p.cpuGen * 10 + cls(p.cpuFamily);
  const ryzen = p.cpu.match(/Ryzen \d (\d)\d{3}/);
  if (ryzen) return (Number(ryzen[1]) + 5) * 10 + cls(p.cpuFamily);
  return 0;
}

// 中古パソコンの在庫一覧（/pc）。実用条件（Win11対応・訳あり除く・メモリ8GB以上）を初期ONにし、
// 保証1年以上（専門店）・16GB以上・予算・メーカー・並び替えをブラウザ内で即座に絞り込める。
export default function PcItemList({ items, presetLocked = false }: { items: PcRowItem[]; presetLocked?: boolean }) {
  const [win11Only, setWin11Only] = useState(true);
  const [excludeJunk, setExcludeJunk] = useState(true);
  const [minMem8, setMinMem8] = useState(true);
  const [mem16Only, setMem16Only] = useState(false);
  const [yearWarrantyOnly, setYearWarrantyOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [maker, setMaker] = useState<string>("");
  const [sortBy, setSortBy] = useState<"price" | "spec">("price");
  const [shown, setShown] = useState(STEP);

  const makers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of items) {
      if (!p.maker || p.maker === "その他") continue;
      counts.set(p.maker, (counts.get(p.maker) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([m]) => m);
  }, [items]);

  const filtered = useMemo(() => {
    const list = items.filter((p) => {
      if (win11Only && !p.win11) return false;
      if (excludeJunk && p.conditionRank === "J") return false;
      if (mem16Only) {
        if (p.memoryGB < 16) return false;
      } else if (minMem8 && p.memoryGB < 8) {
        return false;
      }
      if (yearWarrantyOnly && (!findPcShop(p.shopName)?.yearWarranty || p.conditionRank === "J")) return false;
      if (maxPrice > 0 && p.price > maxPrice) return false;
      if (maker && p.maker !== maker) return false;
      return true;
    });
    if (sortBy === "spec") {
      return [...list].sort(
        (a, b) =>
          clientCpuScore(b) - clientCpuScore(a) ||
          b.memoryGB - a.memoryGB ||
          b.storageGB - a.storageGB ||
          a.price - b.price,
      );
    }
    return list;
  }, [items, win11Only, excludeJunk, minMem8, mem16Only, yearWarrantyOnly, maxPrice, maker, sortBy]);

  const resetPaging = () => setShown(STEP);
  const chipCls = (active: boolean) =>
    `px-3 min-h-9 inline-flex items-center rounded-full text-xs font-bold border transition-colors ${
      active
        ? "bg-[#ECFDF5] border-safe text-safe"
        : "bg-white border-line text-ink-sub hover:border-brand-200 hover:text-brand-800"
    }`;

  const rest = filtered.length - shown;

  return (
    <>
      <div className="mb-3 rounded-xl border border-line bg-white p-3 space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => { setYearWarrantyOnly((v) => !v); resetPaging(); }} className={chipCls(yearWarrantyOnly)}>
            保証1年以上
          </button>
          <button type="button" onClick={() => { setMem16Only((v) => { const next = !v; if (next) setMinMem8(false); return next; }); resetPaging(); }} className={chipCls(mem16Only)}>
            16GB以上
          </button>
          {!presetLocked && (
            <>
              <button type="button" onClick={() => { setWin11Only((v) => !v); resetPaging(); }} className={chipCls(win11Only)}>
                Win11
              </button>
              <button type="button" onClick={() => { setExcludeJunk((v) => !v); resetPaging(); }} className={chipCls(excludeJunk)}>
                訳あり除く
              </button>
            </>
          )}
          <button type="button" onClick={() => { setMinMem8((v) => { const next = !v; if (next) setMem16Only(false); return next; }); resetPaging(); }} className={chipCls(minMem8)}>
            8GB以上
          </button>
        </div>

        <div className={`flex flex-wrap items-center gap-2 pt-1 border-t border-line-soft ${presetLocked ? "justify-end" : "justify-between"}`}>
          {!presetLocked && (
            <div className="flex flex-wrap items-center gap-1.5">
              {BUDGET_OPTS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => { setMaxPrice(b); resetPaging(); }}
                  className={`px-2.5 min-h-8 inline-flex items-center rounded-full text-xs font-bold border ${
                    maxPrice === b
                      ? "bg-brand-600 border-brand-600 text-white"
                      : "bg-white border-line text-ink-sub hover:border-brand-200"
                  }`}
                >
                  {b === 0 ? "全予算" : `${b / 10000}万円以内`}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 text-xs">
            <select
              aria-label="メーカー"
              value={maker}
              onChange={(e) => { setMaker(e.target.value); resetPaging(); }}
              className="rounded-lg border border-line bg-white px-2 py-1.5 text-ink font-medium"
            >
              <option value="">全メーカー</option>
              {makers.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <select
              aria-label="並び替え"
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value as "price" | "spec"); resetPaging(); }}
              className="rounded-lg border border-line bg-white px-2 py-1.5 text-ink font-medium"
            >
              <option value="price">安い順</option>
              <option value="spec">スペック重視</option>
            </select>
          </div>
        </div>
      </div>

      <p className="text-xs text-ink-mute mb-2">
        該当 <strong className="text-ink">{filtered.length.toLocaleString()}件</strong> / 全{items.length.toLocaleString()}件
        {sortBy === "spec" && "（CPU世代・メモリ・SSD順）"}
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-line bg-white px-4 py-8 text-center text-sm text-ink-mute">
          条件に合う在庫がありません。絞り込みをゆるめてお試しください。
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-line overflow-hidden">
          {filtered.slice(0, shown).map((p, i) => <PcItemRow key={p.url} p={p} first={i === 0} />)}
        </div>
      )}

      {rest > 0 && (
        <button
          type="button"
          onClick={() => setShown((n) => n + STEP)}
          className="mt-3 w-full rounded-xl border border-line bg-white py-2.5 text-sm font-bold text-brand-600 hover:bg-ground"
        >
          さらに{Math.min(STEP, rest)}件を見る（残り{rest.toLocaleString()}件）
        </button>
      )}
    </>
  );
}
