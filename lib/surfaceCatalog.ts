/**
 * Microsoft Surface（Pro / Laptop / Laptop Go / Go）のカタログ（機種別ページ /surface/[slug]・検索の機種照合・商品名の読み取りで共有する）。2026-12-02〜
 *
 * 載せるのは、Windows 11 に公式対応しており、楽天の主力3店（じゃんぱら・ソフマップ・イオシス）に中古在庫がまとまって存在する 19 機種
 * （2026-12-02 の店内検索 1,032 件の調査で各 5〜92 件・計 593 件を確認）。
 *   - 対象外（行にしない）:
 *     - Windows 11 非対応の旧世代（Surface Pro 第5世代以前・Surface Laptop 第1世代・Surface Go 第1世代・Surface 3）
 *     - 在庫が極端に薄い機種（Surface Pro 10＝0件、Surface Laptop 6＝1件、Surface Go 4＝0件、Surface Laptop 13インチ 第2世代＝1件、Surface Pro X＝3件、Surface Book＝1件）
 *     - Surface Laptop 2（2018年発売・サポート終了済み・7件）、Surface Laptop Studio（クリエイター向け別系統）、Surface Duo（スマホ）
 *     - タイプカバー・キーボード・スリムペン・マウス・ドック・充電器・フィルム等の付属品単品
 *
 * 公式出典（2026-12-02 確認・すべて Microsoft 公式日本語ドキュメント。未確認の値は載せない）:
 *   - リリース日・ドライバー／ファームウェアのサービス終了日:
 *     Microsoft Learn「Windows ベースのデバイスの Surface デバイス ドライバーとファームウェアのライフサイクル」
 *     https://learn.microsoft.com/ja-jp/surface/surface-driver-firmware-lifecycle-support
 *   - Windows 11 対応:
 *     Microsoft Learn「Surface でサポートされているオペレーティング システム」
 *     https://learn.microsoft.com/ja-jp/surface/surface-supported-operating-systems
 *   - 画面サイズ・SKU 名称:
 *     Microsoft Learn「Surface システム SKU リファレンス」
 *     https://learn.microsoft.com/ja-jp/surface/surface-system-sku-reference
 *     および Microsoft サポート各機種仕様ページ
 *
 * 1機種＝1ページ。DB（DeviceInventory）では modelName＝機種名、memoryGB＝メモリ(GB)、storage＝ストレージ(GB。SSD/UFS/eMMC、1TB=1024GB)。
 * 同じ世代に Intel / AMD / Snapdragon や 13.5/15インチが混在する機種はページを1つにまとめ、未確認の固定チップ名は書かない。
 */

import { toStorage } from "./rakutenCommon";

export type SurfaceFamily = "Pro" | "Laptop" | "Laptop Go" | "Go";

export type SurfaceInfo = {
  family: SurfaceFamily;
  /** 発売年月（YYYY-MM。Microsoft Learn ライフサイクル表の初回リリース日） */
  released: string;
  /** ドライバー・ファームウェアのサービス終了年月（YYYY-MM。Microsoft Learn ライフサイクル表） */
  supportEnd: string;
  /** 画面サイズ（Microsoft 公式 SKU リファレンス・サポート仕様ページ） */
  screen: string;
  /** 形状の補足（Pro / Go はキーボード別売の 2-in-1） */
  formNote: string;
};

export const SURFACE_LIFECYCLE_URL = "https://learn.microsoft.com/ja-jp/surface/surface-driver-firmware-lifecycle-support";
export const SURFACE_OS_URL = "https://learn.microsoft.com/ja-jp/surface/surface-supported-operating-systems";
export const SURFACE_SKU_URL = "https://learn.microsoft.com/ja-jp/surface/surface-system-sku-reference";

/** シリーズごと・新しい順 */
export const SURFACE_CATALOG: { series: string; family: SurfaceFamily; models: string[] }[] = [
  {
    series: "Surface Pro",
    family: "Pro",
    models: [
      "Surface Pro (第12世代)",
      "Surface Pro 12インチ",
      "Surface Pro (第11世代)",
      "Surface Pro 9",
      "Surface Pro 8",
      "Surface Pro 7+",
      "Surface Pro 7",
      "Surface Pro 6",
    ],
  },
  {
    series: "Surface Laptop",
    family: "Laptop",
    models: [
      "Surface Laptop (第8世代)",
      "Surface Laptop 13インチ",
      "Surface Laptop (第7世代)",
      "Surface Laptop 5",
      "Surface Laptop 4",
      "Surface Laptop 3",
    ],
  },
  {
    series: "Surface Laptop Go",
    family: "Laptop Go",
    models: [
      "Surface Laptop Go 3",
      "Surface Laptop Go 2",
      "Surface Laptop Go",
    ],
  },
  {
    series: "Surface Go",
    family: "Go",
    models: [
      "Surface Go 3",
      "Surface Go 2",
    ],
  },
];

/** Surface の機種別ページを持つ全モデル */
export const SURFACE_MODELS = SURFACE_CATALOG.flatMap((s) => s.models);

/** DB の機種名が Surface か */
export const isSurface = (model: string) => /^Surface /.test(model);
/** カード・検索・一覧で Surface の扱い（メモリ／ストレージ）にする */
export const SURFACE_NAME_RE = /^Surface /;
/** 検索語が Surface か */
export const SURFACE_QUERY_RE = /^\s*surface\b/i;

export const SURFACE_INFO: Record<string, SurfaceInfo> = {
  // --- Surface Pro ---
  // 第12世代（13インチ）: 2026年5月（Intel）/ 2026年6月（Snapdragon）発売。コンシューマー主力 Snapdragon の 2026-06 / 2032-06 を代表値とする
  "Surface Pro (第12世代)": { family: "Pro", released: "2026-06", supportEnd: "2032-06", screen: "13インチ", formNote: "2-in-1（キーボード別売）" },
  "Surface Pro 12インチ": { family: "Pro", released: "2025-05", supportEnd: "2031-05", screen: "12インチ", formNote: "2-in-1（キーボード別売）" },
  "Surface Pro (第11世代)": { family: "Pro", released: "2024-06", supportEnd: "2030-09", screen: "13インチ", formNote: "2-in-1（キーボード別売）" },
  "Surface Pro 9": { family: "Pro", released: "2022-10", supportEnd: "2028-10", screen: "13インチ", formNote: "2-in-1（キーボード別売）" },
  "Surface Pro 8": { family: "Pro", released: "2021-10", supportEnd: "2027-10", screen: "13インチ", formNote: "2-in-1（キーボード別売）" },
  "Surface Pro 7+": { family: "Pro", released: "2021-01", supportEnd: "2027-01", screen: "12.3インチ", formNote: "2-in-1（キーボード別売）" },
  "Surface Pro 7": { family: "Pro", released: "2019-10", supportEnd: "2025-10", screen: "12.3インチ", formNote: "2-in-1（キーボード別売）" },
  "Surface Pro 6": { family: "Pro", released: "2018-10", supportEnd: "2023-06", screen: "12.3インチ", formNote: "2-in-1（キーボード別売）" },
  // --- Surface Laptop ---
  "Surface Laptop (第8世代)": { family: "Laptop", released: "2026-06", supportEnd: "2032-06", screen: "13.8インチ / 15インチ", formNote: "ノートPC" },
  "Surface Laptop 13インチ": { family: "Laptop", released: "2025-05", supportEnd: "2031-05", screen: "13インチ", formNote: "ノートPC" },
  "Surface Laptop (第7世代)": { family: "Laptop", released: "2024-06", supportEnd: "2030-09", screen: "13.8インチ / 15インチ", formNote: "ノートPC" },
  "Surface Laptop 5": { family: "Laptop", released: "2022-10", supportEnd: "2028-10", screen: "13.5インチ / 15インチ", formNote: "ノートPC" },
  "Surface Laptop 4": { family: "Laptop", released: "2021-04", supportEnd: "2027-04", screen: "13.5インチ / 15インチ", formNote: "ノートPC" },
  "Surface Laptop 3": { family: "Laptop", released: "2019-10", supportEnd: "2024-07", screen: "13.5インチ / 15インチ", formNote: "ノートPC" },
  // --- Surface Laptop Go ---
  "Surface Laptop Go 3": { family: "Laptop Go", released: "2023-10", supportEnd: "2029-10", screen: "12.4インチ", formNote: "ノートPC" },
  "Surface Laptop Go 2": { family: "Laptop Go", released: "2022-06", supportEnd: "2028-06", screen: "12.4インチ", formNote: "ノートPC" },
  "Surface Laptop Go": { family: "Laptop Go", released: "2020-10", supportEnd: "2024-10", screen: "12.4インチ", formNote: "ノートPC" },
  // --- Surface Go ---
  "Surface Go 3": { family: "Go", released: "2021-10", supportEnd: "2027-10", screen: "10.5インチ", formNote: "2-in-1（キーボード別売）" },
  "Surface Go 2": { family: "Go", released: "2020-05", supportEnd: "2024-12", screen: "10.5インチ", formNote: "2-in-1（キーボード別売）" },
};

/**
 * ソフマップは 2025 年発売の Surface Pro 12インチ・Surface Laptop 13インチを
 * 「Surface Pro Copilot+ PC」「Surface Laptop Copilot+ PC」とだけ書く（画面サイズや世代名がない）。
 * 12/2 の実在庫および Microsoft 公式・量販店仕様で確認済みの型番（EP2-...）で確実に識別する。
 */
const PRO_12_SKUS = /\bEP2-(?:27273|27651|27667|27747|27779|46399)\b/i;
const LAPTOP_13_SKUS = /\bEP2-(?:30351|30360|30740|30749|30766|31880|31937|36993)\b/i;

/**
 * 付属品・周辺機器の単品かを判定する。
 * 本体＋キーボード同梱品（「Surface Pro9 + ... Signatureキーボード」「Surface Pro7 タイプカバー同梱」
 * 「Surface Pro 12インチ + キーボード(スリムペン付き)」）や本体欠品表記（「【電源アダプタ欠品】」）は本体なので落とさない。
 */
export function isSurfaceAccessory(title: string): boolean {
  // 本体欠品表記（「【電源アダプタ欠品】」など）を除いてから判定する
  const cleaned = title
    .replace(/【[^】]*欠品[^】]*】/g, " ")
    // 本体＋キーボード／ペン同梱表記（「+ ... キーボード」「タイプカバー同梱」）は本体
    .replace(/\+\s*(?:Surface\s*Pro\s*)?(?:スリム\s*ペン\s*\d?\s*付き\s*)?(?:Signature\s*)?(?:キーボード|タイプ\s*カバー)(?:\([^)]*\))?/gi, " ")
    .replace(/タイプ\s*カバー同梱/g, " ");

  if (/(?:タイプ\s*カバー|キーボード|スリム\s*ペン|Surface\s*ペン|Surface\s*Pen|マウス|Mouse|ドック|Dock|アダプタ|電源ケーブル|充電器|チャージャー|Dial|ハブ|ケース|カバー|フィルム|強化ガラス|保護ガラス|イヤホン|ヘッドホン|スリーブ|バッグ|スタンド|ケーブル)/i.test(cleaned)) {
    return true;
  }
  // 「Pro8/9/X/13インチ用」「Pro12インチ用」「専用」などの対応機種表記
  if (/(?:インチ|Pro\d\+?|\bGo\d?)\s*用\b|専用/i.test(cleaned)) return true;
  return false;
}

/**
 * 商品名から Surface の正式な機種名を決める。
 * 対象外機種・付属品・世代が判別できない商品は null を返す。
 */
export function canonicalSurfaceModel(title: string): string | null {
  if (!/Surface/i.test(title)) return null;
  if (isSurfaceAccessory(title)) return null;

  // 対象外シリーズを先に除外（Surface Laptop Studio が Surface Laptop に誤爆するのを防ぐ）
  if (/Surface\s*(?:Duo|Book|Studio|Laptop\s*Studio|Laptop\s*SE|Hub|3\b)/i.test(title)) return null;

  // 1. Surface Laptop Go（Surface Laptop / Surface Go より先に判定）
  if (/Surface\s*Laptop\s*Go\s*3(?![\d])/i.test(title)) return "Surface Laptop Go 3";
  if (/Surface\s*Laptop\s*Go\s*2(?![\d])/i.test(title)) return "Surface Laptop Go 2";
  if (/Surface\s*Laptop\s*Go(?![\s]*\d)/i.test(title)) return "Surface Laptop Go";

  // 2. Surface Laptop
  if (/Surface\s*Laptop/i.test(title)) {
    // 13インチ 第2世代（2026年10月発売・在庫1件のみ）は対象外。13インチ第1世代や第8世代に混ぜない
    if (/13\s*インチ\s*[（(]\s*第\s*2\s*(?:世代|版)/i.test(title)) return null;
    // 第8世代（2026年・13.8/15インチ。ソフマップの「Surface Laptop 〔Snapdragon X2 Plus ... SSD...〕」も含む）
    if (/Surface\s*Laptop\s*(?:[（(]\s*第\s*8\s*(?:世代|版)|8(?![\d]))/i.test(title)) return "Surface Laptop (第8世代)";
    if (/Snapdragon\s*X2\b/i.test(title) && !/UFS|13\s*インチ/i.test(title)) return "Surface Laptop (第8世代)";
    // 13インチ 第1世代（2025年・Snapdragon X Plus + UFS。じゃんぱら「(2025) 13インチ」・イオシス「13インチ」・ソフマップ「Copilot+ PC」＋既知型番/UFS）
    if (/Surface\s*Laptop\s*(?:[（(]\s*2025\s*[）)]\s*)?13\s*インチ/i.test(title)) return "Surface Laptop 13インチ";
    if (LAPTOP_13_SKUS.test(title) || (/Snapdragon\s*X\s*Plus/i.test(title) && /UFS/i.test(title))) return "Surface Laptop 13インチ";
    // 第7世代（2024年・13.8/15インチ）
    if (/Surface\s*Laptop\s*(?:[（(]\s*第\s*7\s*(?:世代|版)|7(?![\d]))/i.test(title)) return "Surface Laptop (第7世代)";
    // 5 / 4 / 3（6 は在庫1件のみ、2・1 は旧世代のため対象外）
    if (/Surface\s*Laptop\s*5(?![\d])/i.test(title)) return "Surface Laptop 5";
    if (/Surface\s*Laptop\s*4(?![\d])/i.test(title)) return "Surface Laptop 4";
    if (/Surface\s*Laptop\s*3(?![\d])/i.test(title)) return "Surface Laptop 3";
    return null;
  }

  // 3. Surface Pro
  if (/Surface\s*Pro/i.test(title)) {
    // 12インチ 第2世代（2026年10月発売）は対象外。12インチ第1世代や第12世代に混ぜない
    if (/12\s*インチ\s*[（(]\s*第\s*2\s*(?:世代|版)/i.test(title)) return null;
    // 第12世代（2026年・13インチ）
    if (/Surface\s*Pro\s*(?:[（(]\s*第\s*12\s*(?:世代|版)|12(?!\s*インチ)(?![\d]))/i.test(title)) return "Surface Pro (第12世代)";
    // 12インチ 第1世代（2025年・Snapdragon X Plus + UFS）
    if (/Surface\s*Pro\s*12\s*インチ/i.test(title)) return "Surface Pro 12インチ";
    if (PRO_12_SKUS.test(title) || (/Snapdragon\s*X\s*Plus/i.test(title) && /UFS/i.test(title))) return "Surface Pro 12インチ";
    // 第11世代（2024年・13インチ）
    if (/Surface\s*Pro\s*(?:[（(]\s*第\s*11\s*(?:世代|版)|11(?![\d]))/i.test(title)) return "Surface Pro (第11世代)";
    // 9 / 8 / 7+ / 7 / 6（Pro 7+ を Pro 7 より先に判定。Pro 10 は在庫0件、Pro X・Pro 5 以前は対象外）
    if (/Surface\s*Pro\s*9(?![\d])/i.test(title)) return "Surface Pro 9";
    if (/Surface\s*Pro\s*8(?![\d])/i.test(title)) return "Surface Pro 8";
    if (/Surface\s*Pro\s*7\+/i.test(title)) return "Surface Pro 7+";
    if (/Surface\s*Pro\s*7(?![+\d])/i.test(title)) return "Surface Pro 7";
    if (/Surface\s*Pro\s*6(?![\d])/i.test(title)) return "Surface Pro 6";
    return null;
  }

  // 4. Surface Go（Go 4 は在庫0件、Go 1 は Windows 11 非対応）
  if (/Surface\s*Go\s*3(?![\d])/i.test(title)) return "Surface Go 3";
  if (/Surface\s*Go\s*2(?![\d])/i.test(title)) return "Surface Go 2";

  return null;
}

const VALID_RAM = new Set([4, 8, 16, 24, 32, 64]);
const VALID_STORAGE = new Set([64, 128, 256, 512, 1024, 2048]);

function checkSpec(memNum: number, stoNum: number, stoUnit: string): { memoryGB: number | null; storageGB: number | null } {
  const sto = toStorage(String(stoNum), stoUnit.toUpperCase().startsWith("T") ? "TB" : "GB");
  return {
    memoryGB: VALID_RAM.has(memNum) ? memNum : null,
    storageGB: VALID_STORAGE.has(sto) ? sto : null,
  };
}

/**
 * 商品名のスペック欄からメモリ(GB)とストレージ(GB・1TB=1024GB)を読む。
 *   - ソフマップ: 〔Core i7／8GB／SSD256GB〕〔Snapdragon X Plus／16GB／UFS1TB〕〔Pentium Gold／4GB／eMMC64GB〕
 *   - イオシス:   【Core i5(2.4GHz)/8GB/256GB SSD/Win11Home】【Core m3(1.1GHz)/4GB/64GB eMMC/Win11Pro】
 *   - じゃんぱら: 【i5 1145G7 8G 256G】(i5 8G 256G)【SD X Plus X1P-42-100 16G 256G(SSD) 12LCD(...)】【Snapdragon X Elite 16G 1T】
 * 4G LTE・5G などの通信表記をメモリと誤認しないよう、許可値集合（RAM: 4〜64GB、Storage: 64GB〜2TB）と括弧内ペア構文で厳密に絞る。
 */
export function parseSurfaceSpec(title: string): { memoryGB: number | null; storageGB: number | null } {
  // (1) ソフマップ形式 〔...／8GB／SSD256GB〕
  const sofmap = title.match(/〔[^〕]*?[／/]\s*(\d{1,2})GB\s*[／/]\s*(?:SSD|UFS|eMMC|HDD|Flash)?\s*(\d{1,4})(GB|TB)[^〕]*〕/i);
  if (sofmap) return checkSpec(Number(sofmap[1]), Number(sofmap[2]), sofmap[3]);

  // (2) イオシス形式 【.../8GB/256GB SSD/...】
  const iosys = title.match(/【[^】]*?\/\s*(\d{1,2})GB\s*\/\s*(\d{1,4})(GB|TB)(?:\s*(?:SSD|UFS|eMMC|HDD|Flash))?[^】]*】/i);
  if (iosys) return checkSpec(Number(iosys[1]), Number(iosys[2]), iosys[3]);

  // (3) じゃんぱら形式 【i5 1145G7 8G 256G】・(i5 8G 256G)・【Snapdragon X Elite 16G 1T】
  const blocks = [...title.matchAll(/[【(]([^】)]+)[】)]/g)];
  for (const [, block] of blocks) {
    // 4G LTE / 5G は通信方式なのでスキップ
    if (/\b4G\s*LTE\b/i.test(block)) continue;
    const m = block.match(/(?:^|[\s/])(\d{1,2})G(?:B)?[\s/]+(\d{1,4})(GB|TB|G|T)(?![A-Za-z0-9])/i);
    if (m) {
      const parsed = checkSpec(Number(m[1]), Number(m[2]), m[3]);
      if (parsed.memoryGB !== null && parsed.storageGB !== null) return parsed;
    }
  }

  return { memoryGB: null, storageGB: null };
}

/** 発売・サポート終了などの "YYYY-MM" を日本語（"2026年6月"）にする */
export function surfaceJaMonth(ym: string): string {
  const [y, m] = ym.split("-");
  return `${y}年${Number(m)}月`;
}

/** サポート終了年月（YYYY-MM）が基準年月（YYYY-MM）時点でまだ継続中か */
export function isSurfaceSupported(model: string, nowYm: string): boolean | undefined {
  const info = SURFACE_INFO[model];
  if (!info) return undefined;
  return info.supportEnd >= nowYm;
}
