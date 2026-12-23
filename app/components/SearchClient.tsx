'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';
import DeviceCard, { DeviceList, type Device } from '@/app/components/DeviceCard';
import { unpackAltUrl } from '@/lib/geoYahoo';
import PickPair from '@/app/components/PickPair';
import SortSelect from '@/app/components/SortSelect';
import FilterPanel, { useUpdateParams } from '@/app/components/FilterPanel';
import AdDisclosure from '@/app/components/AdDisclosure';
import SearchSuggest, { type SuggestItem } from '@/app/components/SearchSuggest';
import { SEARCH_INPUT_ID } from '@/app/components/HeaderSearchLink';
import SimTile from '@/app/components/SimTile';
import ChargerNote from '@/app/components/ChargerNote';
import { missingCharger } from '@/lib/watchCatalog';
import { MAC_QUERY_RE } from '@/lib/macCatalog';
import { SURFACE_QUERY_RE } from '@/lib/surfaceCatalog';
import { AIRPODS_QUERY_RE } from '@/lib/airpodsCatalog';
import { ALL_DEVICE_PAGE_MODELS, modelPagePath } from '@/lib/catalog';
import { SEARCH_DEVICES, findSearchDevice, matchesModel, splitModelQuery } from '@/lib/modelMatch';
import type { InventoryFile, InventoryIndex } from '@/lib/searchData';
import { findShop, YEAR_WARRANTY_SHOPS } from '@/lib/shops';
import { BUILD_TIME } from '@/lib/buildTime';
import { ranksAtLeast } from '@/lib/rankFilter';
import { colorKey, colorOptions } from '@/lib/colorFilter';
import { RAKUTEN_GEO_SHOP } from '@/lib/rakutenGeo';

/**
 * 検索ページの中身（静的書き出し版）。ビルド時に書き出した機種ごとの在庫 JSON（lib/searchData.ts）を読み込み、
 * 絞り込み・並べ替え・続きの表示をすべてブラウザで行う。URL のパラメータは DB 版の検索ページと同じ
 */

// 機種名の入力欄の候補（12/9〜。在庫数は持たない＝「相場を見る ›」。ヘッダーの虫眼鏡もここへ移動する）
const SUGGEST_ITEMS: SuggestItem[] = ALL_DEVICE_PAGE_MODELS.map((m) => [m, modelPagePath(m), 0]);

const PAGE_SIZE = 20;
const DATA_DIR = '/data/inventory';

// 同じタブの中で読み込んだファイルは使い回す（絞り込みを変えるたびに読み直さない）
const fileCache = new Map<string, Promise<InventoryFile>>();
let indexCache: Promise<InventoryIndex> | null = null;

const fetchJson = async <T,>(path: string): Promise<T> => {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json() as Promise<T>;
};
// 失敗したもの（配置中の一時的な 404 など）は覚えておかず、次の操作で読み直す
const loadIndex = () => {
  indexCache ??= fetchJson<InventoryIndex>(`${DATA_DIR}/index.json`).catch((e) => {
    indexCache = null;
    throw e;
  });
  return indexCache;
};
const loadFile = (key: string) => {
  let p = fileCache.get(key);
  if (!p) {
    p = fetchJson<InventoryFile>(`${DATA_DIR}/${key}.json`).catch((e) => {
      fileCache.delete(key);
      throw e;
    });
    fileCache.set(key, p);
  }
  return p;
};

const deviceKeyOf = (name: string) =>
  /^\s*ipad/i.test(name) ? 'ipad' : /^\s*pixel/i.test(name) ? 'pixel' : /^\s*galaxy/i.test(name) ? 'galaxy' : MAC_QUERY_RE.test(name) ? 'mac' : SURFACE_QUERY_RE.test(name) ? 'surface' : /^\s*xperia/i.test(name) ? 'xperia' : /^\s*aquos/i.test(name) ? 'aquos' : /^\s*apple\s*watch/i.test(name) ? 'watch' : /^\s*samsung\s*galaxy\s*watch/i.test(name) ? 'galaxy-watch' : /^\s*google\s*pixel\s*watch/i.test(name) ? 'pixel-watch' : AIRPODS_QUERY_RE.test(name) ? 'airpods' : /^\s*samsung\s*galaxy\s*tab/i.test(name) ? 'galaxy-tab' : /^\s*oppo/i.test(name) ? 'oppo' : /^\s*xiaomi/i.test(name) ? 'xiaomi' : 'iphone';

/** 検索語が時計の機種名か（Apple Watch・Galaxy Watch・Pixel Watch。storage はケースのサイズ） */
const WATCH_QUERY = /^\s*(?:apple\s*watch|samsung\s*galaxy\s*watch|google\s*pixel\s*watch)/i;

const toInt = (v: string | null) => {
  if (!v) return undefined;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : undefined;
};

/**
 * 「ランクB以上・バッテリー85%以上」に当たるか（機種ページの結論・lib/modelBest.ts の getGoodDevice と同じ条件）。
 * ランクは S・A・B（小文字も）。バッテリーは数値が 85 以上（「80%以上」の店は 80 なので外れる。未使用品の 100 は入る）。
 * ランクS（未使用品）はバッテリーの表記がなくても含める（lib/deviceSearch.ts の minBatteryWhere と同じ）。
 * withBattery=false は MacBook・Apple Watch（バッテリーを書かない店が多いので、ランクB以上だけ）
 */
const isGoodDevice = (d: Device, withBattery: boolean): boolean => {
  const rank = d.conditionRank.toUpperCase();
  if (rank !== 'S' && rank !== 'A' && rank !== 'B') return false;
  // 充電器が付かない時計は、条件つきの1台に選ばない（lib/modelBest.ts の HAS_CHARGER と同じ。2026-11-13〜）
  if (missingCharger(d)) return false;
  return !withBattery || rank === 'S' || (d.batteryHealth ?? 0) >= 85;
};

/** 条件に必要なファイル（拡張子なし）。機種の指定があればその機種と、どの機種にも当たらない表記の other-*。なければ種類の全機種 */
function filesFor(index: InventoryIndex, models: string[], deviceKey: string): string[] {
  const entries = Object.entries(index.files).filter(([, f]) => f.count > 0);
  if (models.length > 0) {
    const keys = new Set<string>();
    for (const q of models) {
      for (const [key, f] of entries) {
        if (f.model ? matchesModel(q, f.model) : f.device === deviceKeyOf(q)) keys.add(key);
      }
    }
    return [...keys];
  }
  return entries.filter(([, f]) => f.device === deviceKey).map(([key]) => key);
}

function toDevices(key: string, file: InventoryFile): Device[] {
  return file.rows.map((r, i) => ({
    id: `${key}-${i}`,
    manufacturer: '',
    modelName: r[0],
    storage: r[1],
    color: r[2],
    conditionRank: r[3],
    batteryHealth: r[4],
    networkStatus: r[5],
    simUnlocked: r[6] === 1,
    carrier: r[7],
    shopName: file.shops[r[8]],
    price: r[9],
    url: r[10],
    isSoldOut: false,
    altPrice: r[11] ?? null,
    altUrl: unpackAltUrl(r[10], r[12]),
    memoryGB: r[13] ?? null,
  }));
}

export default function SearchClient({ activeShopNames }: { activeShopNames?: string[] } = {}) {
  const params = useSearchParams();
  const modelQuery = params.get('model') ?? undefined;
  const shopQuery = params.get('shop') ?? undefined;
  const hasShop = !!shopQuery && shopQuery !== 'all';
  const warrantyOnly = params.get('warranty') === '1';
  const currentSort = params.get('sort') || 'price_asc';
  const models = useMemo(() => splitModelQuery(modelQuery), [modelQuery]);
  // 機種もショップも種類も指定がない一覧は iPhone。DB 版はショップだけ指定すると全種類だったが、
  // 全機種のファイルを読むと重いので、ショップだけの指定も種類のタブ（初めは iPhone）で切り替える
  const device = findSearchDevice(params.get('device')) ?? SEARCH_DEVICES[0];
  const pageModel = models.length === 1
    ? ALL_DEVICE_PAGE_MODELS.find((m) => m.toLowerCase() === models[0].toLowerCase())
    : undefined;

  // 回線のタイル（PR）を出すのはスマホの絞り込みのときだけ（iPad・MacBook・Apple Watch には出さない）
  const PHONE_KEYS = ['iphone', 'pixel', 'galaxy', 'xperia', 'aquos', 'oppo', 'xiaomi'];
  const phoneView = models.length > 0 ? models.every((q) => PHONE_KEYS.includes(deviceKeyOf(q))) : PHONE_KEYS.includes(device.key);

  // 読み込んだ結果は「どの条件の分か」と一緒に持つ（条件が変わったら、読み終わるまでは読み込み中として扱う）
  const loadKey = `${models.join(',')}|${models.length ? '' : device.key}`;
  const [loaded, setLoaded] = useState<{ key: string; devices: Device[] | null; error: boolean } | null>(null);
  const all = loaded?.key === loadKey ? loaded.devices : null;
  const error = loaded?.key === loadKey && loaded.error;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const index = await loadIndex();
      const keys = filesFor(index, models, device.key);
      const files = await Promise.all(keys.map(async (key) => toDevices(key, await loadFile(key))));
      if (!cancelled) setLoaded({ key: loadKey, devices: files.flat(), error: false });
    })().catch((e) => {
      console.error('Failed to load inventory:', e);
      if (!cancelled) setLoaded({ key: loadKey, devices: null, error: true });
    });
    return () => { cancelled = true; };
    // loadKey が変わったときだけ読み直す（絞り込み・並べ替えは読み込んだ分をその場で処理する）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadKey]);

  // 機種の指定だけで絞った件数（「全○件」）
  const total = useMemo(
    () => (all ? all.filter((d) => models.length === 0 || models.some((q) => matchesModel(q, d.modelName))).length : 0),
    [all, models],
  );

  // 色の絞り込みは1機種を見ているときだけ（機種が混ざると色の数が増えすぎる）。件数は、色以外の条件で絞った後の数
  const color = params.get('color');
  const beforeColor = useMemo(() => {
    if (!all) return [];
    const minPrice = toInt(params.get('minPrice'));
    const maxPrice = toInt(params.get('maxPrice'));
    const storage = toInt(params.get('storage'));
    const memory = toInt(params.get('memory'));
    // Apple Watch の通信方式（GPS／GPS+Cellular。carrier が同じ値）
    const carrier = params.get('carrier');
    const rank = params.get('rank');
    // ランク◯以上（minRank）。不明なランクは「以上」の絞り込みから外す（lib/rankFilter.ts）
    const atLeast = ranksAtLeast(params.get('minRank'));
    const minBattery = toInt(params.get('minBattery'));
    const batterySort = currentSort === 'battery_desc' || currentSort === 'battery_asc';
    const filtered = all.filter((d) =>
      (models.length === 0 || models.some((q) => matchesModel(q, d.modelName))) &&
      (!hasShop || d.shopName === shopQuery || findShop(d.shopName)?.alias === shopQuery) &&
      (!warrantyOnly || YEAR_WARRANTY_SHOPS.some((s) => s.name === d.shopName)) &&
      (minPrice === undefined || d.price >= minPrice) &&
      (maxPrice === undefined || d.price <= maxPrice) &&
      (storage === undefined || d.storage === storage) &&
      (memory === undefined || d.memoryGB === memory) &&
      (!carrier || d.carrier === carrier) &&
      (!rank || d.conditionRank === rank) &&
      (!atLeast || atLeast.includes(d.conditionRank)) &&
      (!batterySort || d.batteryHealth !== null) &&
      // バッテリー最大容量が min% 以上。ランクS（未使用品）はバッテリーの表記がなくても含める（lib/deviceSearch.ts の minBatteryWhere と同じ）
      (minBattery === undefined || (d.batteryHealth ?? 0) >= minBattery || d.conditionRank === 'S'),
    );
    const byPrice = (a: Device, b: Device) => a.price - b.price;
    const cmp: Record<string, (a: Device, b: Device) => number> = {
      price_desc: (a, b) => b.price - a.price,
      battery_desc: (a, b) => (b.batteryHealth ?? 0) - (a.batteryHealth ?? 0) || byPrice(a, b),
      battery_asc: (a, b) => (a.batteryHealth ?? 0) - (b.batteryHealth ?? 0) || byPrice(a, b),
    };
    return filtered.sort(cmp[currentSort] ?? byPrice);
  }, [all, params, models, hasShop, shopQuery, warrantyOnly, currentSort]);
  const devices = useMemo(() => (color ? beforeColor.filter((d) => colorKey(d.color) === color) : beforeColor), [beforeColor, color]);
  const colors = useMemo(() => (pageModel ? colorOptions(beforeColor.map((d) => d.color), color) : []), [beforeColor, color, pageModel]);

  // ゲオは楽天市場店と Yahoo!店の両方を出すので、売り場の名前を付けない
  const shopText = shopQuery === RAKUTEN_GEO_SHOP ? findShop(shopQuery)!.label : shopQuery ?? '';
  const heading = modelQuery
    ? `${modelQuery} の中古在庫`
    : `中古${device.label}の在庫${hasShop ? `（${shopText}）` : ''}`;

  useEffect(() => {
    document.title = `${heading} | 中古スマホ一括検索`;
  }, [heading]);

  const updateParams = useUpdateParams();
  const [sheetOpen, setSheetOpen] = useState(false);

  // Apple Watch は storage がケースのサイズ（mm）
  // Galaxy Watch・Pixel Watch（2026-11-13〜）も同じ（機種名の頭は "Samsung Galaxy Watch"・"Google Pixel Watch"）
  const watchView = device.key === 'watch' || device.key === 'galaxy-watch' || device.key === 'pixel-watch' || models.some((q) => WATCH_QUERY.test(q));
  const macView = device.key === 'mac' || models.some((q) => MAC_QUERY_RE.test(q));
  const surfaceView = device.key === 'surface' || models.some((q) => SURFACE_QUERY_RE.test(q));
  const airpodsView = device.key === 'airpods' || models.some((q) => AIRPODS_QUERY_RE.test(q));
  const showBatteryToggle = !(macView || surfaceView || watchView || airpodsView);

  // 適用中の条件（チップ）。それぞれ URL のパラメータと対応していて、× でそのパラメータを外す
  // 「保証1年だけ」「バッテリー85%以上だけ」の 1 タップボタンが画面上にある条件はボタン自体が選択中を示すので、重複チップを出さない
  const chips: { label: string; clear: Record<string, null> }[] = [];
  if (hasShop) chips.push({ label: shopText, clear: { shop: null } });
  const storage = toInt(params.get('storage'));
  if (storage !== undefined) chips.push({ label: watchView ? `${storage}mm` : storage >= 1024 ? `${storage / 1024}TB` : `${storage}GB`, clear: { storage: null } });
  const carrierParam = params.get('carrier');
  if (carrierParam) chips.push({ label: carrierParam, clear: { carrier: null } });
  if (color) chips.push({ label: color, clear: { color: null } });
  const memory = toInt(params.get('memory'));
  if (memory !== undefined) chips.push({ label: `メモリ${memory}GB`, clear: { memory: null } });
  if (params.get('rank')) chips.push({ label: `ランク${params.get('rank')}`, clear: { rank: null } });
  const minRank = params.get('minRank');
  if (minRank && ranksAtLeast(minRank)) chips.push({ label: `ランク${minRank}以上`, clear: { minRank: null } });
  const mb = toInt(params.get('minBattery'));
  if (mb !== undefined && !(mb === 85 && showBatteryToggle)) chips.push({ label: `バッテリー${mb}%以上`, clear: { minBattery: null } });
  const lo = toInt(params.get('minPrice'));
  const hi = toInt(params.get('maxPrice'));
  if (lo !== undefined || hi !== undefined) {
    const label = lo !== undefined && hi !== undefined ? `${lo.toLocaleString()}〜${hi.toLocaleString()}円`
      : lo !== undefined ? `${lo.toLocaleString()}円〜` : `〜${hi!.toLocaleString()}円`;
    chips.push({ label, clear: { minPrice: null, maxPrice: null } });
  }
  const clearAll = () => updateParams({ shop: null, warranty: null, storage: null, memory: null, carrier: null, color: null, rank: null, minRank: null, minBattery: null, minPrice: null, maxPrice: null });
  const hasYearWarrantyStock = useMemo(
    () =>
      all
        ? all.some(
            (d) =>
              (models.length === 0 || models.some((q) => matchesModel(q, d.modelName))) &&
              YEAR_WARRANTY_SHOPS.some((s) => s.name === d.shopName),
          )
        : false,
    [all, models],
  );
  const isYearWarrantyShop = hasShop && YEAR_WARRANTY_SHOPS.some((s) => s.name === shopQuery || s.label === shopQuery);
  const minShown = devices.length ? devices.reduce((m, d) => Math.min(m, d.price), Infinity) : null;

  // 一覧の上に添える「ランクB以上・バッテリー85%以上でいちばん安い1台」（10/25〜。機種ページの「安い在庫」の1台と同じ条件・同じ文言）。
  // 読み込んだ配列から選ぶだけ（通信は増やさない）。並びは価格のままで、この行は条件つきの1台だと分かる見出しを付ける。
  // 条件がすでに適用されているとき（バッテリー85%以上・ランクB以上／ランクS・A・Bの完全一致）と、いちばん安い在庫がもう条件に当たるとき（同じ行が2回出る）は出さない
  const goodWithBattery = showBatteryToggle;
  const rankParam = params.get('rank');
  const goodAlreadyApplied =
    (goodWithBattery && mb !== undefined && mb >= 85) ||
    (minRank !== null && ['S', 'A', 'B'].includes(minRank)) ||
    (rankParam !== null && ['S', 'A', 'B'].includes(rankParam.toUpperCase()));
  const goodPick = useMemo(() => {
    if (goodAlreadyApplied || minShown === null) return null;
    let best: Device | null = null;
    for (const d of devices) {
      if (isGoodDevice(d, goodWithBattery) && (best === null || d.price < best.price)) best = d;
    }
    return best && best.price > minShown ? best : null;
  }, [devices, goodAlreadyApplied, goodWithBattery, minShown]);
  // 保証が1年ある店（lib/shops.ts の yearWarranty）で、同じ条件でいちばん安い1台（11/2〜・機種ページの「＋保証1年の店」と同じ）。
  // 店へのクリックの3分の2はこのページで起きるのに、にこスマが出る枠が機種ページにしかなかった（ideas/2026-11-02-analysis.md）。
  // 機種を選んでいないとき（種類の全機種）も、絞り込んだ結果の中から選ぶ。いちばん安い在庫と同じ行になるときは出さない。
  // 11/8〜 上の1台と同じ商品なら、同じ行に見出しを2つ並べる（PickPair。それまでは出さなかった）
  const yearPick = useMemo(() => {
    if (warrantyOnly || isYearWarrantyShop || minShown === null) return null;
    let best: Device | null = null;
    for (const d of devices) {
      if (YEAR_WARRANTY_SHOPS.some((s) => s.name === d.shopName) && isGoodDevice(d, goodWithBattery) && (best === null || d.price < best.price)) best = d;
    }
    return best && best.price > minShown ? best : null;
  }, [devices, goodWithBattery, isYearWarrantyShop, minShown, warrantyOnly]);
  // 充電器が付かない時計（札「充電ケーブルなし」）の件数と、充電器の検索語に使う名前（結果が1機種ならその機種、混ざっていれば種類）
  const [missingCount, chargerModel] = useMemo((): [number, string | null] => {
    const missing = devices.filter((d) => missingCharger(d));
    if (missing.length === 0) return [0, null];
    const names = new Set(missing.map((d) => d.modelName));
    return [missing.length, names.size === 1 ? missing[0].modelName : /^Samsung/.test(missing[0].modelName) ? 'Galaxy Watch' : 'Pixel Watch'];
  }, [devices]);
  const goodLabel = goodWithBattery ? 'ランクB以上・バッテリー85%以上でいちばん安い1台' : 'ランクB以上でいちばん安い1台';
  const applyGood = () => updateParams(goodWithBattery ? { minRank: 'B', minBattery: '85', rank: null } : { minRank: 'B', rank: null });

  // 絞り込みの画面（スマホ）を開いている間は背面をスクロールさせず、Esc で閉じる
  useEffect(() => {
    if (!sheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheetOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [sheetOpen]);

  const filterKey = `${params.get('minPrice') ?? ''}-${params.get('maxPrice') ?? ''}`;

  return (
    <>
      <section className="bg-white border-b border-line">
        <div className="max-w-[1360px] mx-auto px-4 pt-3 pb-2.5 flex flex-col gap-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h1 className="text-xl font-bold leading-tight">{heading}</h1>
            <AdDisclosure compact />
          </div>
          <SearchSuggest items={SUGGEST_ITEMS} inputId={SEARCH_INPUT_ID} placeholder="機種名（例: iPhone 15）" />
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
            <p className="text-[13px] text-ink-sub">
              {all ? (
                <>
                  <strong className="text-ink">{devices.length.toLocaleString()}件</strong>
                  {devices.length !== total && `（全${total.toLocaleString()}件）`}
                  {minShown !== null && <> ・ 最安 <span className="text-price font-bold">{minShown.toLocaleString()}円</span></>}
                </>
              ) : error ? '在庫を読み込めませんでした。' : '在庫を読み込んでいます...'}
              {pageModel && (
                <> ・ <Link href={modelPagePath(pageModel)} className="text-brand-600 hover:text-brand-800">相場まとめ ›</Link></>
              )}
              <> ・ <span className="text-[11px] text-ink-mute whitespace-nowrap">更新 {BUILD_TIME}</span></>
            </p>
            {/* バッテリー85%以上だけ・保証1年だけに1回で切り替える（10/23〜・12/6〜。スマホでは1行で横スクロール） */}
            {(showBatteryToggle || hasYearWarrantyStock || warrantyOnly) && (
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5 max-w-full">
                {showBatteryToggle && (
                  <button type="button" aria-pressed={mb === 85}
                    onClick={() => updateParams({ minBattery: mb === 85 ? null : '85' })}
                    className={`shrink-0 whitespace-nowrap h-9 px-3.5 rounded-full border text-[13px] font-bold flex items-center gap-1 ${
                      mb === 85 ? 'bg-safe border-safe text-white' : 'bg-white border-[#A7F3D0] text-safe hover:border-safe'
                    }`}>
                    {mb === 85 ? '✓ ' : ''}バッテリー85%以上だけ
                  </button>
                )}
                {(hasYearWarrantyStock || warrantyOnly) && (
                  <button type="button" aria-pressed={warrantyOnly}
                    onClick={() => updateParams({ warranty: warrantyOnly ? null : '1' })}
                    className={`shrink-0 whitespace-nowrap h-9 px-3.5 rounded-full border text-[13px] font-bold flex items-center gap-1 ${
                      warrantyOnly ? 'bg-brand-800 border-brand-800 text-white' : 'bg-white border-brand-200 text-brand-800 hover:border-brand-600'
                    }`}>
                    {warrantyOnly ? '✓ ' : ''}保証1年だけ
                  </button>
                )}
              </div>
            )}
            {/* PC では並び替えをここに置く（スマホは画面下の固定バー） */}
            <div className="hidden md:flex items-center gap-2">
              <label htmlFor="sort-pc" className="text-sm text-ink-sub">並び替え</label>
              <SortSelect currentSort={currentSort} idSuffix="pc" />
            </div>
          </div>

          {/* 種類の切り替え（機種を指定していないとき）。店の指定は引き継ぐ */}
          {!modelQuery && (
            <nav aria-label="種類" className="flex flex-nowrap overflow-x-auto md:flex-wrap gap-2 pb-0.5">
              {SEARCH_DEVICES.map((d) => {
                const qs = new URLSearchParams({ device: d.key, ...(hasShop ? { shop: shopQuery! } : {}) });
                return (
                  <Link key={d.key} href={`/search?${qs.toString()}`} rel="nofollow"
                    aria-current={device.key === d.key ? 'page' : undefined}
                    className={`shrink-0 whitespace-nowrap h-9 px-3.5 inline-flex items-center rounded-full text-[13px] font-medium border transition-colors ${
                      device.key === d.key ? 'bg-brand-800 text-white border-brand-800' : 'bg-white border-gray-300 text-gray-700 hover:border-brand-600 hover:text-brand-600'
                    }`}>
                    {d.label}
                  </Link>
                );
              })}
            </nav>
          )}

          {chips.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {chips.map((c) => (
                <button key={c.label} type="button" aria-label={`${c.label}の条件を外す`} onClick={() => updateParams(c.clear)}
                  className="h-8 pl-3 pr-2 rounded-full bg-brand-50 text-brand-800 text-xs flex items-center gap-1 hover:bg-brand-200">
                  {c.label}
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ))}
              <button type="button" onClick={clearAll} className="h-8 px-2.5 text-xs text-ink-mute hover:text-ink">すべて解除</button>
            </div>
          )}
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-4 mt-3 md:grid md:grid-cols-[280px_minmax(0,1fr)] md:gap-6 md:items-start">
        {/* PC: 絞り込みを左に常に表示 */}
        <aside className="hidden md:block bg-white border border-line rounded-xl p-4" aria-label="絞り込み">
          <h2 className="text-base font-bold mb-4">絞り込み</h2>
          <FilterPanel key={filterKey} activeShopNames={activeShopNames} colors={colors} />
        </aside>

        <div className="min-w-0">
          {!all ? (
            error ? (
              <div className="text-center py-16 bg-white rounded-xl border border-line">
                <p className="text-ink-sub">在庫を読み込めませんでした。</p>
                <p className="text-sm text-ink-mute mt-2">時間をおいて、ページを読み込み直してください。</p>
              </div>
            ) : (
              <ResultsSkeleton />
            )
          ) : devices.length === 0 ? (
            <div className="text-center py-12 px-4 bg-white rounded-xl border border-line">
              {modelQuery && total === 0 ? (
                <>
                  <p className="text-ink-sub">「{modelQuery}」は掲載していない機種です。</p>
                  <p className="text-sm text-ink-mute mt-2">下の種類から探すか、上の入力欄で別の機種名を試してください。</p>
                  <div className="flex flex-wrap justify-center gap-2 mt-4">
                    {SEARCH_DEVICES.map((d) => (
                      <Link key={d.key} href={`/search?device=${d.key}`} rel="nofollow"
                        className="h-9 px-3.5 inline-flex items-center rounded-full text-[13px] font-medium border bg-white border-gray-300 text-gray-700 hover:border-brand-600 hover:text-brand-600">
                        {d.label}
                      </Link>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-ink-sub">在庫が見つかりませんでした。</p>
                  <p className="text-sm text-ink-mute mt-2">条件を変更して検索してみてください。</p>
                </>
              )}
            </div>
          ) : (
            <>
              {(goodPick || yearPick) && (
                <section aria-label={goodPick ? goodLabel : '保証1年の店でいちばん安い1台'} className="mb-2">
                  <DeviceList>
                    {/* 条件つきの1台を1つのカードの2行に（11/8〜）。placement は good_pick_search／warranty_pick_search のまま */}
                    <PickPair
                      good={goodPick ? { device: goodPick, label: goodWithBattery ? '電池85%以上で最安' : 'ランクB以上で最安', placement: 'good_pick_search' } : null}
                      year={yearPick ? { device: yearPick, label: '保証1年で最安', placement: 'warranty_pick_search' } : null}
                      showModel={models.length !== 1} baseline={minShown} />
                    {goodPick && (
                      <button type="button" onClick={applyGood}
                        className="w-full h-11 text-sm font-bold text-brand-600 hover:bg-ground flex items-center justify-center">
                        {goodWithBattery ? 'ランクB以上・電池85%以上で絞り込む ›' : 'ランクB以上で絞り込む ›'}
                      </button>
                    )}
                  </DeviceList>
                </section>
              )}
              {/* 充電器が付かない時計が結果にあるとき: 「充電器は別に必要です」と楽天の検索へのリンク（2026-11-13〜） */}
              {chargerModel && <ChargerNote model={chargerModel} count={missingCount} className="mb-2" />}
              {/* 検索条件が変わったら作り直して、表示件数を最初に戻す */}
              <ClientDeviceList key={params.toString()} devices={devices} showModel={models.length !== 1}
                sim={phoneView ? <SimTile model={pageModel ?? (models.length === 1 ? models[0] : undefined)} className="my-2 md:max-w-2xl" /> : null} />
            </>
          )}
        </div>
      </div>

      {/* スマホ: 画面下の固定バー（絞り込み・並び替え） */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-30 px-4 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] bg-white border-t border-line grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setSheetOpen(true)} aria-haspopup="dialog"
          className="h-12 rounded-xl bg-brand-600 text-white text-[15px] font-bold flex items-center justify-center gap-1.5 hover:bg-brand-800">
          <SlidersHorizontal className="w-[18px] h-[18px]" aria-hidden="true" />
          絞り込み（{chips.length}）
        </button>
        <SortSelect
          currentSort={currentSort}
          idSuffix="sp"
          className="h-12 w-full rounded-xl border border-gray-300 bg-white text-ink text-[15px] font-bold px-3.5 inline-flex items-center justify-center gap-1.5 focus-within:outline-2 focus-within:outline-brand-600"
        />
      </div>

      {/* スマホ: 絞り込みを下から出す画面 */}
      {sheetOpen && (
        <div className="md:hidden fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="絞り込み">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSheetOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] flex flex-col bg-white rounded-t-2xl">
            <div className="flex items-center justify-between px-4 h-14 border-b border-line shrink-0">
              <h2 className="text-base font-bold">絞り込み</h2>
              <button type="button" onClick={() => setSheetOpen(false)} aria-label="閉じる" className="w-11 h-11 -mr-2 flex items-center justify-center text-ink-sub">
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-y-auto px-4 py-4">
              {(showBatteryToggle || hasYearWarrantyStock || warrantyOnly) && (
                <div className="mb-4 pb-3 border-b border-line-soft">
                  <p className="text-xs font-bold text-ink-sub mb-2">おすすめ条件</p>
                  <div className="flex flex-wrap gap-2">
                    {showBatteryToggle && (
                      <button type="button" aria-pressed={mb === 85}
                        onClick={() => updateParams({ minBattery: mb === 85 ? null : '85' })}
                        className={`h-10 px-3.5 rounded-full border text-[13px] font-bold flex items-center gap-1 ${
                          mb === 85 ? 'bg-safe border-safe text-white' : 'bg-[#ECFDF5]/60 border-[#A7F3D0] text-safe'
                        }`}>
                        {mb === 85 ? '✓ ' : ''}バッテリー85%以上だけ
                      </button>
                    )}
                    {(hasYearWarrantyStock || warrantyOnly) && (
                      <button type="button" aria-pressed={warrantyOnly}
                        onClick={() => updateParams({ warranty: warrantyOnly ? null : '1' })}
                        className={`h-10 px-3.5 rounded-full border text-[13px] font-bold flex items-center gap-1 ${
                          warrantyOnly ? 'bg-brand-800 border-brand-800 text-white' : 'bg-brand-50 border-brand-200 text-brand-800'
                        }`}>
                        {warrantyOnly ? '✓ ' : ''}保証1年だけ
                      </button>
                    )}
                  </div>
                </div>
              )}
              <FilterPanel key={filterKey} activeShopNames={activeShopNames} colors={colors} />
            </div>
            <div className="shrink-0 px-4 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-line grid grid-cols-[auto_1fr] gap-2">
              <button type="button" onClick={clearAll} className="h-12 px-4 rounded-xl border border-gray-300 text-[15px] font-bold text-ink">すべて解除</button>
              <button type="button" onClick={() => setSheetOpen(false)} className="h-12 rounded-xl bg-brand-600 text-white text-[15px] font-bold hover:bg-brand-800">
                {all ? `${devices.length.toLocaleString()}件を見る` : '閉じる'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** 在庫を読み込んでいる間の一覧の仮の枠（8件分） */
function ResultsSkeleton() {
  return (
    <div className="bg-white border border-line rounded-xl overflow-hidden" aria-busy="true">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="h-[88px] border-b border-line-soft bg-ground/60 animate-pulse" />
      ))}
    </div>
  );
}

/**
 * 静的書き出しの HTML に入る仮の画面（app/search/page.tsx の Suspense の fallback）。
 * useSearchParams を使う SearchClient は HTML に入らず、JS が動くまで main が空になる。
 * 空のままだとフッターがヘッダーのすぐ下に描かれ、JS が動いた瞬間に画面の外へ押し出される（CLS 0.45・11/12 計測）。
 * 読み込み中の SearchClient と同じ並び・高さの枠を先に出して、フッターを最初から下に置く。
 * URL の条件はここでは分からないので、条件で変わる文字（見出し・ボタン）は灰色の枠にする
 */
export function SearchFallback() {
  const bar = 'bg-ground animate-pulse';
  return (
    <>
      <section className="bg-white border-b border-line">
        <div className="max-w-[1360px] mx-auto px-4 pt-3.5 pb-3 flex flex-col gap-2">
          <div className={`h-7 w-56 max-w-full rounded ${bar}`} aria-hidden="true" />
          <div className={`h-12 w-full rounded-xl ${bar}`} aria-hidden="true" />
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            {/* 幅 375px 前後では、Web フォントに替わると下のボタンが次の行へ回る（本物も同じ）。
                フォントの差し替えでずれないよう、狭い画面では最初から次の行に置く */}
            <p className="text-[13px] text-ink-sub max-[389px]:w-full">在庫を読み込んでいます...</p>
            {/* 文字を透明にして、本物のボタン・タブと同じ幅にする */}
            <div className={`h-9 px-3.5 rounded-full border border-transparent text-[13px] font-bold text-transparent flex items-center ${bar}`} aria-hidden="true">
              バッテリー85%以上だけ
            </div>
            <div className="hidden md:flex items-center gap-2" aria-hidden="true">
              <span className="text-sm text-ink-sub">並び替え</span>
              <div className={`h-10 w-[200px] rounded-lg ${bar}`} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2" aria-hidden="true">
            {SEARCH_DEVICES.map((d) => (
              <div key={d.key} className={`h-9 px-3.5 inline-flex items-center rounded-full border border-transparent text-[13px] font-medium text-transparent ${bar}`}>
                {d.label}
              </div>
            ))}
          </div>
          <AdDisclosure compact />
          <p className="text-[11px] text-ink-mute">更新 {BUILD_TIME}</p>
        </div>
      </section>
      <div className="max-w-[1360px] mx-auto px-4 mt-3 md:grid md:grid-cols-[280px_minmax(0,1fr)] md:gap-6 md:items-start">
        <aside className="hidden md:block bg-white border border-line rounded-xl p-4" aria-label="絞り込み">
          <h2 className="text-base font-bold mb-4">絞り込み</h2>
          <div className={`h-[1345px] rounded-lg ${bar}`} aria-hidden="true" />
        </aside>
        <div className="min-w-0">
          <ResultsSkeleton />
        </div>
      </div>
    </>
  );
}

/** 絞り込んだ在庫を 20 件ずつ表示する（スクロールで続きを出す） */
// 回線のタイルは結果の5件目の下に1回だけ（5件未満なら一覧の下）
const SIM_AFTER = 5;

function ClientDeviceList({ devices, showModel, sim }: { devices: Device[]; showModel: boolean; sim?: ReactNode }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const target = useRef<HTMLDivElement>(null);
  const hasMore = shown < devices.length;

  useEffect(() => {
    const el = target.current;
    if (!el || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) setShown((n) => n + PAGE_SIZE); },
      { rootMargin: '200px' }, // 少し手前から出す
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore]);

  return (
    <div>
      <DeviceList>
        {devices.slice(0, sim ? Math.min(shown, SIM_AFTER) : shown).map((device) => (
          <DeviceCard key={device.id} device={device} showModel={showModel} />
        ))}
      </DeviceList>
      {sim}
      {sim && shown > SIM_AFTER && devices.length > SIM_AFTER && (
        <DeviceList>
          {devices.slice(SIM_AFTER, shown).map((device) => (
            <DeviceCard key={device.id} device={device} showModel={showModel} />
          ))}
        </DeviceList>
      )}

      {hasMore ? (
        <div ref={target} className="flex justify-center py-6">
          <span className="text-xs text-ink-mute">
            {shown.toLocaleString()} / {devices.length.toLocaleString()}件・スクロールで続きを表示
          </span>
        </div>
      ) : (
        <p className="text-center py-6 text-xs text-ink-mute">
          すべての在庫を表示しました（合計 {devices.length.toLocaleString()} 件）
        </p>
      )}
    </div>
  );
}
