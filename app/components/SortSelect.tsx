'use client';

import { ChevronDown } from 'lucide-react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';

const SORT_OPTIONS = [
  { value: 'price_asc', label: '価格が安い順' },
  { value: 'price_desc', label: '価格が高い順' },
  { value: 'battery_desc', label: 'バッテリー残量が多い順' },
  { value: 'battery_asc', label: 'バッテリー残量が少ない順' },
] as const;

const DEFAULT_CLASS =
  'h-9 bg-white border border-gray-300 text-ink text-sm rounded-lg px-3 gap-2 inline-flex items-center justify-between focus-within:outline-2 focus-within:outline-brand-600';

/** 並び替え。見た目は Flexbox の表示枠で揃えてネイティブ <select> を全面に透明重ねし、端末ごとの文字ズレや二重矢印を防ぐ */
export default function SortSelect({ currentSort, className, idSuffix }: { currentSort: string; className?: string; idSuffix?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentLabel = SORT_OPTIONS.find((o) => o.value === currentSort)?.label ?? SORT_OPTIONS[0].label;

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSort = e.target.value;
    const params = new URLSearchParams(searchParams.toString());
    params.set('sort', newSort);
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className={`relative ${className ?? DEFAULT_CLASS}`}>
      <span className="truncate pointer-events-none" aria-hidden="true">{currentLabel}</span>
      <ChevronDown className="w-4 h-4 text-ink-sub shrink-0 pointer-events-none" aria-hidden="true" />
      <select
        name="sort"
        id={idSuffix ? `sort-${idSuffix}` : 'sort'}
        aria-label="並び替え"
        value={currentSort}
        onChange={handleSortChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}
