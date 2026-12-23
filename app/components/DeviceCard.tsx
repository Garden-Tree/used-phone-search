import React from 'react';
import { affiliateLinkType, affiliateUrl, isAffiliateUrl, rakutenAffiliateUrl, yahooAffiliateUrl } from '@/lib/affiliate';
import { findShop } from '@/lib/shops';
import { YAHOO_MCOM } from '@/lib/yahooMcom';
import { GEO_YAHOO_SHOP, isGeoYahooUrl } from '@/lib/geoYahoo';
import { BUILD_TIME } from '@/lib/buildTime';
import { storageLabel } from '@/lib/format';
import { isSmartwatch, missingCharger } from '@/lib/watchCatalog';
import { MAC_NAME_RE } from '@/lib/macCatalog';
import { SURFACE_NAME_RE } from '@/lib/surfaceCatalog';
import { AIRPODS_INFO, AIRPODS_NAME_RE } from '@/lib/airpodsCatalog';

// Define the type for the device object
export type Device = {
  id: string;
  manufacturer: string;
  modelName: string;
  storage: number;
  color: string;
  conditionRank: string;
  batteryHealth: number | null;
  networkStatus: string | null;
  simUnlocked: boolean;
  carrier: string | null;
  shopName: string;
  price: number;
  url: string;
  isSoldOut: boolean;
  /** 同じ商品をモール店（楽天・Yahoo!ショッピング）でも売っているときの価格・商品URL（イオシス・エムモバ。scripts/link-duplicate-shops.ts） */
  altPrice?: number | null;
  altUrl?: string | null;
  /** メモリ(GB)。MacBook だけ（storage は SSD の容量）。2026-10-15〜 */
  memoryGB?: number | null;
};
// Apple Watch は storage がケースのサイズ（mm）、carrier が通信方式（GPS／GPS+Cellular）。2026-10-15〜
// Galaxy Watch・Pixel Watch（2026-11-13〜）も同じ持ち方（carrier は Bluetooth／Wi-Fi／LTE）。見分けは lib/watchCatalog.ts の isSmartwatch

/** 在庫の行を縦に積む白い角丸の入れ物（区切り線つき）。docs/design.md「在庫の行」 */
export function DeviceList({ children }: { children: React.ReactNode }) {
  return <div className="bg-white border border-line rounded-xl overflow-hidden">{children}</div>;
}

// ランクの四角。必ず文字付き（色だけに頼らない）
const RANK_STYLES: Record<string, string> = {
  S: 'bg-[#FEF3C7] text-[#92400E]',
  A: 'bg-[#DCFCE7] text-[#166534]',
  B: 'bg-[#DBEAFE] text-[#1E40AF]',
  C: 'bg-[#FFEDD5] text-[#9A3412]',
};
export const rankStyle = (rank: string) => RANK_STYLES[rank.toUpperCase()] ?? 'bg-gray-100 text-gray-600';

/** キャリア・SIMロック状態の文言（行の2行目に出す） */
export function simLabel(device: Device): string {
  const carrier = device.carrier;
  // iPad の Wi-Fi モデル（SIM を使わない）
  if (carrier === 'Wi-Fiモデル') return 'Wi-Fiモデル';
  // Apple直販 / 国内版SIMフリー
  if (carrier === '国内版SIMフリー' || carrier === 'Apple') return 'SIMフリー（Apple版）';
  const hasCarrier = carrier && carrier !== '不明';
  // 「版」が既に含まれているかチェック
  const carrierName = hasCarrier ? (carrier.endsWith('版') ? carrier : `${carrier}版`) : '';
  return device.simUnlocked
    ? hasCarrier ? `SIMフリー（${carrierName}）` : 'SIMフリー'
    : hasCarrier ? `SIMロック（${carrierName}）` : 'SIMロックあり';
}

/** 電池の文言と、80%未満かどうか（赤系の文字にする） */
export function batteryLabel(device: Device): { text: string; low: boolean } | null {
  const h = device.batteryHealth;
  if (h === null) return null;
  if (h === 100) return { text: '100%', low: false };
  if (findShop(device.shopName)?.battery === 'over80') {
    return h >= 80 ? { text: '80%以上', low: false } : { text: '80%未満', low: true };
  }
  return { text: `${h}%`, low: h < 80 };
}

/** 店へのリンクの属性。ShopClickTracker が data-* を読んで GA4 の shop_click に載せる（どの店・機種・価格が押されたか） */
export function shopLinkProps(device: Device) {
  const href = affiliateUrl(device.shopName, device.url);
  const sold = device.isSoldOut;
  return {
    href: sold ? '#' : href,
    target: sold ? '_self' : '_blank',
    rel: isAffiliateUrl(href) ? 'sponsored noopener noreferrer' : 'noopener noreferrer',
    'data-shop-click': sold ? undefined : '',
    'data-shop': isGeoYahooUrl(device.url) ? GEO_YAHOO_SHOP : device.shopName,
    'data-model': device.modelName,
    'data-storage': device.storage,
    'data-rank': device.conditionRank,
    'data-price': device.price,
    'data-link-type': affiliateLinkType(href),
  };
}

/**
 * 在庫の1行（約90px）。左にランクの四角、右に3行（容量・色／価格、電池・SIM・利用制限、店名／保証の短いタグ）。
 * 同じ商品をモール店でも売っているときは、行の下に「楽天市場でも販売」の帯を付ける。
 * showModel: 機種名を1行目の頭に出す（機種が混ざる一覧用。1機種だけの一覧では false）
 */
/**
 * MacBook は容量＝SSD（1TB 以上は TB 表記）。2行目はメモリと SSD（電池はあれば）。SIM・利用制限はない。
 * Apple Watch は 1行目にケースのサイズ（46mm）と色・素材、2行目に通信方式と電池。SIM・利用制限はない
 * 充電器が付かない時計（Galaxy Watch・Pixel Watch。lib/watchCatalog.ts の missingCharger）は、2行目に札「充電ケーブルなし」（2026-11-13〜）
 */
/** 充電器が付かない個体の札（色だけに頼らず文字で。DeviceCard・PickPair・PickSummary で共有） */
export function MissingChargerTag({ device }: { device: Pick<Device, 'modelName' | 'networkStatus'> }) {
  const missing = missingCharger(device);
  if (!missing) return null;
  return <span className="inline-block align-baseline px-1.5 py-px rounded bg-[#FFEDD5] text-[#9A3412] text-[11px] font-bold leading-snug whitespace-nowrap">{missing}</span>;
}

export function deviceKind(d: Pick<Device, 'modelName'>) {
  // Mac デスクトップ（Mac mini・iMac・Mac Studio。2026-11-15〜）も MacBook と同じくメモリ／SSD、Surface（2026-12-02〜）もメモリ／ストレージ、AirPods（2026-12-03〜）は容量なし・本体セット
  return { mac: MAC_NAME_RE.test(d.modelName), surface: SURFACE_NAME_RE.test(d.modelName), watch: isSmartwatch(d.modelName), airpods: AIRPODS_NAME_RE.test(d.modelName) };
}

/** カードの1行目「（機種名）容量・色」。1TB 以上は TB（11/9〜。それまで iPhone は 1024GB と出ていた）。DeviceCard と PickPair で共有 */
export function specLine(d: Device, showModel: boolean): string {
  const modelName = d.modelName.replace(/iPhone(\d+)/i, 'iPhone $1');
  // 色が「-」や空（Mac デスクトップやイヤホン型 AirPods の楽天の商品など）は色の部分を出さない（11/15〜）
  const color = d.color?.trim();
  const hasColor = Boolean(color && color !== '-');
  // AirPods は storage=0 統一（容量なし）。showModel=false でも空文字にならないよう、色がなければ機種名を出す
  if (AIRPODS_NAME_RE.test(d.modelName)) {
    if (showModel) return hasColor ? `${modelName}・${color}` : modelName;
    return hasColor ? color! : modelName;
  }
  const colorPart = hasColor ? `・${color}` : '';
  return `${showModel ? `${modelName} ` : ''}${storageLabel(d.storage, d.modelName)}${colorPart}`;
}

export default function DeviceCard({ device, showModel = true }: { device: Device; showModel?: boolean }) {
  const shop = findShop(device.shopName);
  const bat = batteryLabel(device);
  const { mac, surface, watch, airpods } = deviceKind(device);
  const airpodsInfo = airpods ? AIRPODS_INFO[device.modelName] : undefined;
  const spec = specLine(device, showModel);
  const showNetwork = !!device.networkStatus && device.networkStatus !== '不明' && device.networkStatus !== '-';
  const tag = shop ? (mac || surface || watch || airpods ? shop.warrantyShort : `${shop.warrantyShort}・${shop.redRomShort}`) : '';
  const sold = device.isSoldOut;

  // 同じ商品のモール店のリンク。売り場は URL のホストで見分ける（楽天: イオシス、Yahoo!ショッピング: エムモバ）。知らないホストは出さない
  const alt = device.altPrice && device.altUrl && !sold ? altChannel(device.shopName, device.altUrl) : null;

  // ゲオは楽天市場店と Yahoo!店に同じ1台が出ているので、帯ではなく2つのボタンを並べる（2026-12-23〜）
  // 安いほうが device.price・url（scripts/link-geo-yahoo.ts）。ボタンも安いほうを左に置く
  const geo = Boolean(alt) && (isGeoYahooUrl(device.url) || isGeoYahooUrl(device.altUrl!));

  // リンクの入れ子はできないので、本体のリンクと「でも販売」の帯は兄弟として並べる
  return (
    <div className={`border-b border-line-soft last:border-b-0 ${sold ? 'opacity-60' : ''}`}>
      <a
        {...shopLinkProps(device)}
        className={`flex gap-2.5 px-3.5 py-3 text-ink hover:bg-ground focus-visible:bg-ground ${sold ? 'cursor-not-allowed' : ''}`}
      >
        <span
          className={`shrink-0 w-[30px] h-[30px] rounded-lg flex items-center justify-center text-[13px] font-bold ${rankStyle(device.conditionRank)}`}
          aria-label={`ランク${device.conditionRank}`}
        >
          {device.conditionRank}
        </span>
        <span className="flex-1 min-w-0 flex flex-col gap-[3px]">
          <span className="flex justify-between items-baseline gap-2">
            <span className="text-sm font-bold min-w-0">{spec}</span>
            <span className="text-[17px] font-bold text-price whitespace-nowrap">
              {sold ? <span className="text-xs text-ink-mute font-bold">売り切れ</span> : `${device.price.toLocaleString()}円`}
            </span>
          </span>
          {watch ? (
            <span className="text-xs text-gray-700">
              {device.carrier ?? ''}
              {bat && (
                <>
                  {device.carrier ? ' ・ ' : ''}
                  <span className={`font-bold ${bat.low ? 'text-warn' : 'text-safe'}`}>電池 {bat.text}</span>
                </>
              )}
              {missingCharger(device) && <>{device.carrier || bat ? ' ' : ''}<MissingChargerTag device={device} /></>}
            </span>
          ) : mac || surface ? (
            <span className="text-xs text-gray-700">
              {device.memoryGB ? `メモリ ${device.memoryGB}GB・` : ''}{mac ? 'SSD ' : 'ストレージ '}{storageLabel(device.storage)}
              {bat && (
                <>
                  {' ・ '}
                  <span className={`font-bold ${bat.low ? 'text-warn' : 'text-safe'}`}>電池 {bat.text}</span>
                </>
              )}
            </span>
          ) : airpods ? (
            <span className="text-xs text-gray-700">
              {airpodsInfo ? `${airpodsInfo.portShort}・${airpodsInfo.anc ? 'ノイキャンあり' : 'ノイキャンなし'}・本体セット` : '本体セット'}
            </span>
          ) : (
            <span className="text-xs text-gray-700">
              {bat ? (
                <span className={`font-bold ${bat.low ? 'text-warn' : 'text-safe'}`}>電池 {bat.text}</span>
              ) : (
                <span className="text-ink-mute">電池 記載なし</span>
              )}
              {' ・ '}
              {simLabel(device)}
              {showNetwork && ` ・ 利用制限 ${device.networkStatus}`}
            </span>
          )}
          <span className="flex justify-between gap-2 text-[11px] text-ink-mute">
            <span className="min-w-0 break-words">{geo ? shop?.label ?? device.shopName : shopLabel(device.shopName, device.url)}</span>
            <span className="text-right shrink-0 max-w-[55%]">
              {tag.split('・').map((t, i) => {
                const isYear = i === 0 && Boolean(shop?.yearWarranty);
                const isUnknown = t.includes('記載なし');
                const cls = isYear ? 'font-bold text-safe' : isUnknown ? 'font-bold text-[#B45309]' : '';
                return (
                  <span key={i} className={`whitespace-nowrap ${cls}`}>
                    {i > 0 && <span className="text-ink-mute font-normal">・</span>}
                    {t}
                  </span>
                );
              })}
            </span>
          </span>
          {/* Amazon の価格は取得時点を添える（Creators API の規約。時刻はサイトを書き出した時刻） */}
          {shop?.marketplace === 'amazon' && <span className="text-[11px] text-ink-mute">価格は {BUILD_TIME} 時点</span>}
        </span>
      </a>
      {alt && geo && (
        <div className="grid grid-cols-2 gap-2 -mt-1 mb-3 ml-[54px] mr-3.5">
          {[device, { ...device, price: device.altPrice!, url: device.altUrl! }].map((d, i) => (
            <MallButton key={d.url} {...shopLinkProps(d)} mall={isGeoYahooUrl(d.url) ? 'Yahoo!' : '楽天市場'} price={d.price} cheaper={i === 0 && d.price < device.altPrice!} />
          ))}
        </div>
      )}
      {alt && !geo && (
        <a
          href={alt.href}
          target="_blank"
          rel="sponsored noopener noreferrer"
          data-shop-click=""
          data-shop={alt.shop}
          data-model={device.modelName}
          data-storage={device.storage}
          data-rank={device.conditionRank}
          data-price={device.altPrice ?? undefined}
          data-link-type={affiliateLinkType(alt.href)}
          className="flex justify-between gap-2 -mt-1 mb-2.5 ml-[54px] mr-3.5 px-2.5 py-1.5 bg-ground rounded-lg text-xs text-gray-700 hover:text-brand-800"
        >
          <span>{alt.label}</span>
          <span className="whitespace-nowrap">{device.altPrice!.toLocaleString()}円 ›</span>
        </a>
      )}
    </div>
  );
}

/** 売り場ごとのボタン（ゲオの楽天市場店・Yahoo!店）。安いほうがあれば「安い」と書く（色だけに頼らない） */
function MallButton({ mall, price, cheaper, ...link }: { mall: string; price: number; cheaper: boolean } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...link}
      className="flex flex-col items-center justify-center min-h-[44px] px-2 py-1.5 bg-white border border-line rounded-lg text-xs text-brand-600 hover:bg-ground focus-visible:bg-ground"
    >
      <span className="font-bold whitespace-nowrap">
        {mall}
        {cheaper && <span className="ml-1 text-safe">安い</span>}
      </span>
      <span className="font-bold text-price whitespace-nowrap">{price.toLocaleString()}円 ›</span>
    </a>
  );
}

/** 公式の行に添える、同じ商品のモール店のリンク。楽天（イオシス）・Yahoo!ショッピング（エムモバ→エムコム）。知らないホストは null */
/** 行に出す店名。モール店は「モバステ（Yahoo!）」のように短くする（スマホで2行に折り返さないように） */
/** url: ゲオは Yahoo!店のほうが安い1台があるので、売り場をリンク先で決める */
export function shopLabel(shopName: string, url = ''): string {
  const s = findShop(shopName);
  if (!s || !s.note || s.marketplace === 'amazon') return s?.label ?? shopName;
  const note = isGeoYahooUrl(url) ? 'Yahoo!' : s.marketplace === 'rakuten' ? '楽天' : s.marketplace === 'yahoo' ? 'Yahoo!' : s.note;
  return `${s.label}（${note}）`;
}

function altChannel(shopName: string, altUrl: string): { href: string; label: string; shop: string } | null {
  let host: string;
  try {
    host = new URL(altUrl).hostname;
  } catch {
    return null;
  }
  if (host === 'item.rakuten.co.jp') {
    return { href: rakutenAffiliateUrl(altUrl), label: '楽天市場でも販売（ポイント付き）', shop: `${shopName}（楽天市場店）` };
  }
  if (host === 'store.shopping.yahoo.co.jp') {
    if (isGeoYahooUrl(altUrl)) return { href: yahooAffiliateUrl(altUrl), label: 'Yahoo!ショッピングでも販売', shop: GEO_YAHOO_SHOP };
    return { href: yahooAffiliateUrl(altUrl), label: 'Yahoo!ショッピングでも販売（ポイント付き）', shop: YAHOO_MCOM };
  }
  return null;
}

// アフィリエイトリンクの生成ヘルパー
