'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { AIRPODS_SHOPS, GALAXY_TAB_SHOPS, GALAXY_WATCH_SHOPS, MAC_SHOPS, PIXEL_WATCH_SHOPS, SHOPS, SURFACE_SHOPS, WATCH_SHOPS } from '@/lib/shops';
import { WATCH_CARRIERS, WATCH_SIZE_OPTIONS } from '@/lib/watchCatalog';
import { MAC_QUERY_RE } from '@/lib/macCatalog';
import { RAKUTEN_GEO_SHOP } from '@/lib/rakutenGeo';
import type { ColorOption } from '@/lib/colorFilter';
import { SURFACE_QUERY_RE } from '@/lib/surfaceCatalog';
import { AIRPODS_QUERY_RE } from '@/lib/airpodsCatalog';
import { GALAXY_WATCH_CARRIERS, GALAXY_WATCH_SIZE_OPTIONS } from '@/lib/galaxyWatchCatalog';
import { PIXEL_WATCH_CARRIERS, PIXEL_WATCH_SIZE_OPTIONS } from '@/lib/pixelWatchCatalog';

export const STORAGE_OPTIONS = [64, 128, 256, 512, 1024];
export const RANK_OPTIONS = ['S', 'A', 'B', 'C', 'D'];
// 「A以上」「B以上」（minRank）。完全一致（rank）と同時には持たない
export const MIN_RANK_OPTIONS = ['A', 'B'];
export const BATTERY_OPTIONS = [80, 85, 90, 95];
// MacBook の絞り込み（2026-10-15〜）。容量は SSD、メモリは MacBook だけの項目
export const MAC_STORAGE_OPTIONS = [256, 512, 1024, 2048];
// 96GB 以上は Mac Studio（と MacBook Pro の Max）向け（11/15〜。parseMacDesktopSpec は 512GB まで読む）
export const MAC_MEMORY_OPTIONS = [8, 16, 24, 32, 36, 48, 64, 96, 128, 192, 256, 512];
// Surface の絞り込み（2026-12-02〜）。Go 系の 4GB / 64GB・128GB から Pro / Laptop の 32GB / 1TB まで
export const SURFACE_STORAGE_OPTIONS = [64, 128, 256, 512, 1024];
export const SURFACE_MEMORY_OPTIONS = [4, 8, 16, 32];
// 楽天市場店は「じゃんぱら（楽天）」のように短く出す
const SHOP_OPTIONS = [
  { id: 'all', name: 'すべて' },
  ...SHOPS.map((s) => ({ id: s.name, name: s.name === RAKUTEN_GEO_SHOP ? `${s.label}（楽天・Yahoo!）` : s.marketplace === "rakuten" ? `${s.label}（楽天）` : s.marketplace === "yahoo" ? `${s.label}（Yahoo!）` : s.label })),
];

/** 条件の URL パラメータ（model・sort・device は絞り込みの条件ではない） */
export const NON_FILTER_KEYS = ['model', 'sort', 'device'];

/**
 * 現在の URL のパラメータを部分的に書き換える（null はそのパラメータを消す）。
 * router.push は使わない: 静的書き出しでは、条件つきの URL（/search?model=…）を直接開いた人が押すと、
 * 最初に開いた URL に戻されて何も変わらない（Next.js 16.2.4・2026-12-24 に本番で確認）。
 * 絞り込みはブラウザの中だけで済むので、useSearchParams と連動する history.pushState で足りる
 */
export function useUpdateParams() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) params.delete(key);
      else params.set(key, value);
    });
    window.history.pushState(null, '', `${pathname}?${params.toString()}`);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
}

const chipClass = (active: boolean) =>
  `h-9 px-3 rounded-full text-[13px] font-medium border transition-colors ${
    active
      ? 'bg-brand-800 border-brand-800 text-white'
      : 'bg-white border-gray-300 text-gray-700 hover:border-brand-600 hover:text-brand-600'
  }`;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-2 min-w-0">
      <legend className="text-sm font-bold text-ink mb-2">{title}</legend>
      {children}
    </fieldset>
  );
}

/**
 * 絞り込みの中身（ショップ・価格帯・容量・ランク・バッテリー）。常に開いた状態で出す。
 * PC では左の列に置き、スマホでは下から出る画面（SearchClient）の中に置く
 */
export default function FilterPanel({ activeShopNames, colors = [] }: { activeShopNames?: string[]; colors?: ColorOption[] } = {}) {
  const searchParams = useSearchParams();
  // 在庫がない店は出さない（ビルド時に渡される）。URL で選ばれている店は、解除できるよう残す。未指定なら全店
  const currentShop = searchParams.get('shop');
  // MacBook を見ているとき（?device=mac または機種が MacBook）は、MacBook を扱う店だけ・容量は SSD・メモリの項目を足す
  // Mac デスクトップ（Mac mini・iMac・Mac Studio。2026-11-15〜）も同じ
  const mac = searchParams.get('device') === 'mac' || MAC_QUERY_RE.test(searchParams.get('model') ?? '');
  // Surface（2026-12-02〜）: Surface を扱う3店だけ・ストレージ容量とメモリの項目を足す
  const surface = searchParams.get('device') === 'surface' || SURFACE_QUERY_RE.test(searchParams.get('model') ?? '');
  const activeOptions = activeShopNames
    ? SHOP_OPTIONS.filter((o) => o.id === 'all' || o.id === currentShop || activeShopNames.includes(o.id))
    : SHOP_OPTIONS;
  // Apple Watch（2026-10-15〜）: ?device=watch または機種が Apple Watch のとき、Apple Watch を扱う店だけ。容量の代わりにケースのサイズ（mm）、通信方式（GPS／GPS+Cellular）の項目を足す。メモリは出さない
  const appleWatch = searchParams.get('device') === 'watch' || /^\s*apple\s*watch/i.test(searchParams.get('model') ?? '');
  // Galaxy Watch・Pixel Watch（2026-11-13〜）も同じ形（サイズと通信方式の選択肢は機種群ごと。lib/galaxyWatchCatalog.ts・pixelWatchCatalog.ts）
  const galaxyWatch = searchParams.get('device') === 'galaxy-watch' || /^\s*samsung\s*galaxy\s*watch/i.test(searchParams.get('model') ?? '');
  const pixelWatch = searchParams.get('device') === 'pixel-watch' || /^\s*google\s*pixel\s*watch/i.test(searchParams.get('model') ?? '');
  const airpods = searchParams.get('device') === 'airpods' || AIRPODS_QUERY_RE.test(searchParams.get('model') ?? '');
  const watch = appleWatch || galaxyWatch || pixelWatch;
  const watchSizes = galaxyWatch ? GALAXY_WATCH_SIZE_OPTIONS : pixelWatch ? PIXEL_WATCH_SIZE_OPTIONS : WATCH_SIZE_OPTIONS;
  const watchCarriers: readonly string[] = galaxyWatch ? GALAXY_WATCH_CARRIERS : pixelWatch ? PIXEL_WATCH_CARRIERS : WATCH_CARRIERS;
  // Galaxy Tab（2026-12-02〜）: Galaxy Tab を扱う店だけ（容量・ランクなどの項目は iPad と同じ）
  const galaxyTab = searchParams.get('device') === 'galaxy-tab' || /^\s*samsung\s*galaxy\s*tab/i.test(searchParams.get('model') ?? '');
  const kindShops = mac ? MAC_SHOPS : surface ? SURFACE_SHOPS : airpods ? AIRPODS_SHOPS : galaxyWatch ? GALAXY_WATCH_SHOPS : pixelWatch ? PIXEL_WATCH_SHOPS : watch ? WATCH_SHOPS : galaxyTab ? GALAXY_TAB_SHOPS : null;
  const shopOptions = kindShops ? activeOptions.filter((o) => o.id === 'all' || o.id === currentShop || kindShops.some((s) => s.name === o.id)) : activeOptions;
  const updateParams = useUpdateParams();

  // 入力中は URL を変えないよう手元に持つ。URL 側が変わったとき（ブラウザの戻るなど）は、
  // 呼び出し側が key に価格を渡して作り直すことで同期する
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');

  const toggleValue = (key: string, value: string) => {
    updateParams({ [key]: searchParams.get(key) === value ? null : value });
  };

  const handleApplyPrice = () => {
    updateParams({ minPrice: minPrice || null, maxPrice: maxPrice || null });
  };

  const inputClass =
    'w-full h-10 bg-white border border-gray-300 rounded-lg px-3 text-sm focus:outline-2 focus:outline-brand-600';

  return (
    <div className="space-y-6">
      <Group title="ショップ">
        <div className="flex flex-wrap gap-2">
          {shopOptions.map((shop) => {
            const isActive = (searchParams.get('shop') || 'all') === shop.id;
            return (
              <button
                key={shop.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => updateParams({ shop: shop.id === 'all' ? null : shop.id })}
                className={chipClass(isActive)}
              >
                {shop.name}
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="価格帯（円）">
        <div className="flex items-center gap-2">
          <input type="number" inputMode="numeric" placeholder="最小" aria-label="最小価格" value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)} className={inputClass} />
          <span className="text-ink-mute">〜</span>
          <input type="number" inputMode="numeric" placeholder="最大" aria-label="最大価格" value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)} className={inputClass} />
          <button type="button" onClick={handleApplyPrice}
            className="shrink-0 h-10 px-4 rounded-lg bg-brand-600 text-white text-sm font-bold hover:bg-brand-800">
            適用
          </button>
        </div>
      </Group>

      {!airpods && (
        <Group title={mac ? 'SSD容量' : surface ? 'ストレージ容量' : watch ? 'サイズ' : '容量'}>
          <div className="flex flex-wrap gap-2">
            {(mac ? MAC_STORAGE_OPTIONS : surface ? SURFACE_STORAGE_OPTIONS : watch ? watchSizes : STORAGE_OPTIONS).map((val) => {
              const isActive = searchParams.get('storage') === String(val);
              return (
                <button key={val} type="button" aria-pressed={isActive} onClick={() => toggleValue('storage', String(val))} className={chipClass(isActive)}>
                  {watch ? `${val}mm` : val >= 1024 ? `${val / 1024}TB` : `${val}GB`}
                </button>
              );
            })}
          </div>
        </Group>
      )}

      {watch && (
        <Group title="通信方式">
          <div className="flex flex-wrap gap-2">
            {watchCarriers.map((val) => {
              const isActive = searchParams.get('carrier') === val;
              return (
                <button key={val} type="button" aria-pressed={isActive} onClick={() => toggleValue('carrier', val)} className={chipClass(isActive)}>
                  {val}
                </button>
              );
            })}
          </div>
        </Group>
      )}

      {(mac || surface) && (
        <Group title="メモリ">
          <div className="flex flex-wrap gap-2">
            {(mac ? MAC_MEMORY_OPTIONS : SURFACE_MEMORY_OPTIONS).map((val) => {
              const isActive = searchParams.get('memory') === String(val);
              return (
                <button key={val} type="button" aria-pressed={isActive} onClick={() => toggleValue('memory', String(val))} className={chipClass(isActive)}>
                  {val}GB
                </button>
              );
            })}
          </div>
        </Group>
      )}

      {/* 色（12/23〜）。1機種を見ているときだけ。店の書き方の違いは lib/colorFilter.ts でそろえる */}
      {(colors.length > 1 || searchParams.get('color')) && (
        <Group title="色">
          <div className="flex flex-wrap gap-2">
            {colors.map(({ name, count }) => {
              const isActive = searchParams.get('color') === name;
              return (
                <button key={name} type="button" aria-pressed={isActive} onClick={() => toggleValue('color', name)} className={chipClass(isActive)}>
                  {name}
                  <span className={`ml-1 text-[11px] ${isActive ? 'text-white/80' : 'text-ink-mute'}`}>{count.toLocaleString()}</span>
                </button>
              );
            })}
          </div>
        </Group>
      )}

      <Group title="状態ランク">
        <div className="flex flex-wrap gap-2">
          {(() => {
            const rank = searchParams.get('rank');
            const minRank = searchParams.get('minRank');
            return (
              <>
                <button type="button" aria-pressed={!rank && !minRank} onClick={() => updateParams({ rank: null, minRank: null })} className={chipClass(!rank && !minRank)}>
                  すべて
                </button>
                {MIN_RANK_OPTIONS.map((r) => {
                  const isActive = minRank === r && !rank;
                  return (
                    <button key={'min' + r} type="button" aria-pressed={isActive} onClick={() => updateParams({ rank: null, minRank: isActive ? null : r })} className={chipClass(isActive)}>
                      ランク{r}以上
                    </button>
                  );
                })}
                {RANK_OPTIONS.map((r) => {
                  const isActive = rank === r && !minRank;
                  return (
                    <button key={r} type="button" aria-pressed={isActive} onClick={() => updateParams({ minRank: null, rank: isActive ? null : r })} className={chipClass(isActive)}>
                      ランク{r}のみ
                    </button>
                  );
                })}
              </>
            );
          })()}
        </div>
      </Group>

      {!airpods && (
        <Group title="バッテリー最大容量">
          <div className="flex flex-wrap gap-2">
            {BATTERY_OPTIONS.map((val) => {
              const isActive = searchParams.get('minBattery') === String(val);
              return (
                <button key={val} type="button" aria-pressed={isActive} onClick={() => toggleValue('minBattery', String(val))} className={chipClass(isActive)}>
                  {val}%以上
                </button>
              );
            })}
          </div>
          <p className="text-xs text-ink-mute leading-relaxed">値段に差が出にくいのに使い心地を大きく左右するので、まず見たい項目です。未使用品（ランクS）は常に含みます。「80%以上」とだけ書く店の在庫は「80%以上」に入ります（85%以上には入りません）</p>
        </Group>
      )}
    </div>
  );
}
