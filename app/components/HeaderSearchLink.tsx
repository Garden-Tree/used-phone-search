'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search } from 'lucide-react';

/**
 * ヘッダー右上の虫眼鏡（12/9〜）。/search の上では同じページを開き直すだけで何も起きなかった
 * （Clarity 12/9: /search のデッドクリック1位）ので、/search では機種名の入力欄に移動して文字を打てる状態にする。
 * 入力欄の id は SearchClient 側の SEARCH_INPUT_ID と同じ
 */
export const SEARCH_INPUT_ID = 'search-q';

export default function HeaderSearchLink() {
  const pathname = usePathname();
  return (
    <Link
      href="/search"
      aria-label="在庫を検索"
      className="w-11 h-11 flex items-center justify-center text-white hover:text-brand-200"
      onClick={(e) => {
        if (pathname !== '/search') return;
        const input = document.getElementById(SEARCH_INPUT_ID);
        if (!input) return;
        e.preventDefault();
        input.scrollIntoView({ block: 'center', behavior: 'smooth' });
        (input as HTMLInputElement).focus({ preventScroll: true });
      }}
    >
      <Search className="w-[22px] h-[22px]" aria-hidden="true" />
    </Link>
  );
}
