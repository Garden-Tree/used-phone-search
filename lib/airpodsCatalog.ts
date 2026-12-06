/**
 * Apple AirPods（AirPods Pro / AirPods / AirPods Max）のカタログ
 * （機種別ページ /airpods/[slug]・検索の機種照合・商品名の読み取りで共有する）。2026-12-03〜
 *
 * 載せるのは、Apple 公式の識別ページで確認でき、楽天主力店（じゃんぱら・イオシス・ソフマップ）に
 * 中古在庫がまとまって存在する 13 機種（2026-12-03 の店内検索 1,729 件の調査で各 22〜480 件を確認）。
 *   - 対象外（行にしない）:
 *     - AirPods（第1世代・2016年発売・在庫6件のみ）
 *     - 片耳のみ（左耳/右耳/Lのみ/Rのみ/片方）・充電ケース単品・充電ケース欠品・Smart Case単品
 *     - イヤーチップ・保護ケース・ケーブル・変換アダプタ等の付属品・サードパーティ製品・欠品あり（イヤーチップ欠品等）・海外版
 *
 * 公式出典（2026-12-03 に Apple 公式ページを直接確認。未確認の値は載せない）:
 *   - モデル名・発売年・モデル番号・充電ケースのモデル番号:
 *     Apple サポート「AirPods のモデルを調べる」（公開日 2026-10-06）
 *     https://support.apple.com/ja-jp/109525
 *   - チップ・アクティブノイズキャンセリング有無・充電ケース仕様:
 *     Apple 公式「AirPods を比較する」 https://www.apple.com/jp/airpods/compare/
 *     および Apple サポート各機種技術仕様（AirPods 4: /121203, AirPods 4 ANC: /121204,
 *     AirPods Pro 2: /111851, AirPods 3: /111863, AirPods Max 1: /111858, AirPods Max 1 USB-C: /121205）
 *
 * 1機種＝1ページ。DB（DeviceInventory）ではスキーマを変更せず、
 * modelName＝正式機種名（すべて "AirPods" 始まり）、storage＝0 統一（容量・ケースサイズ mm が存在しないため）、
 * memoryGB＝null、carrier＝null、batteryHealth＝null、networkStatus＝null、simUnlocked＝false。
 * AirPods Max は色（ミッドナイト・スターライト等）を color に持ち、イヤホン型は "-"。
 */

export type AirpodsFamily = "Pro" | "AirPods" | "Max";

export type AirpodsInfo = {
  family: AirpodsFamily;
  /** 発売年（西暦。Apple 公式 109525） */
  year: number;
  /** 搭載チップ（Apple 公式 比較ページ・技術仕様） */
  chip: string;
  /** アクティブノイズキャンセリングの有無（Apple 公式） */
  anc: boolean;
  /** 充電端子・充電ケースの種別（Apple 公式 109525・技術仕様） */
  connector: string;
  /** 短い端子表記（カード・一覧の補助用） */
  portShort: "USB-C" | "Lightning";
  /** 個別の公式技術仕様 URL（直接 200 を確認できたものだけ） */
  specUrl?: string;
};

export const AIRPODS_IDENTIFY_URL = "https://support.apple.com/ja-jp/109525";
export const AIRPODS_COMPARE_URL = "https://www.apple.com/jp/airpods/compare/";

/** 系統ごと・新しい順 */
export const AIRPODS_CATALOG: { series: string; family: AirpodsFamily; models: string[] }[] = [
  {
    series: "AirPods Pro",
    family: "Pro",
    models: [
      "AirPods Pro 3",
      "AirPods Pro 2 (USB-C)",
      "AirPods Pro 2 (Lightning)",
      "AirPods Pro (第1世代)",
    ],
  },
  {
    series: "AirPods",
    family: "AirPods",
    models: [
      "AirPods 5 (ワイヤレス充電ケース)",
      "AirPods 5",
      "AirPods 4 (ANC)",
      "AirPods 4",
      "AirPods (第3世代)",
      "AirPods (第2世代)",
    ],
  },
  {
    series: "AirPods Max",
    family: "Max",
    models: [
      "AirPods Max 2",
      "AirPods Max (USB-C)",
      "AirPods Max (Lightning)",
    ],
  },
];

/** AirPods の機種別ページを持つ全モデル */
export const AIRPODS_MODELS = AIRPODS_CATALOG.flatMap((s) => s.models);

/** DB の機種名が AirPods か */
export const isAirpods = (model: string) => /^AirPods(?:\s|$)/.test(model);
/** カード・検索・一覧で AirPods の扱いにする */
export const AIRPODS_NAME_RE = /^AirPods(?:\s|$)/;
/** 検索語が AirPods か */
export const AIRPODS_QUERY_RE = /^\s*airpods\b/i;

export const AIRPODS_INFO: Record<string, AirpodsInfo> = {
  // --- AirPods Pro ---
  "AirPods Pro 3": {
    family: "Pro",
    year: 2025,
    chip: "Apple H2ヘッドフォンチップ",
    anc: true,
    connector: "USB-C（MagSafe充電ケース）",
    portShort: "USB-C",
  },
  "AirPods Pro 2 (USB-C)": {
    family: "Pro",
    year: 2023,
    chip: "Apple H2ヘッドフォンチップ",
    anc: true,
    connector: "USB-C（MagSafe充電ケース）",
    portShort: "USB-C",
  },
  "AirPods Pro 2 (Lightning)": {
    family: "Pro",
    year: 2022,
    chip: "Apple H2ヘッドフォンチップ",
    anc: true,
    connector: "Lightning（MagSafe充電ケース）",
    portShort: "Lightning",
    specUrl: "https://support.apple.com/ja-jp/111851",
  },
  "AirPods Pro (第1世代)": {
    family: "Pro",
    year: 2019,
    chip: "Apple H1ヘッドフォンチップ",
    anc: true,
    connector: "Lightning（2021年版はMagSafe充電ケース）",
    portShort: "Lightning",
  },
  // --- AirPods ---
  "AirPods 5 (ワイヤレス充電ケース)": {
    family: "AirPods",
    year: 2026,
    chip: "Apple H2ヘッドフォンチップ",
    anc: true,
    connector: "USB-C（ワイヤレス充電ケース）",
    portShort: "USB-C",
  },
  "AirPods 5": {
    family: "AirPods",
    year: 2026,
    chip: "Apple H2ヘッドフォンチップ",
    anc: true,
    connector: "USB-C（充電ケース）",
    portShort: "USB-C",
  },
  "AirPods 4 (ANC)": {
    family: "AirPods",
    year: 2024,
    chip: "Apple H2ヘッドフォンチップ",
    anc: true,
    connector: "USB-C（ワイヤレス充電ケース）",
    portShort: "USB-C",
    specUrl: "https://support.apple.com/ja-jp/121204",
  },
  "AirPods 4": {
    family: "AirPods",
    year: 2024,
    chip: "Apple H2ヘッドフォンチップ",
    anc: false,
    connector: "USB-C（充電ケース）",
    portShort: "USB-C",
    specUrl: "https://support.apple.com/ja-jp/121203",
  },
  "AirPods (第3世代)": {
    family: "AirPods",
    year: 2021,
    chip: "Apple H1ヘッドフォンチップ",
    anc: false,
    connector: "Lightning（MagSafe／Lightning充電ケース）",
    portShort: "Lightning",
    specUrl: "https://support.apple.com/ja-jp/111863",
  },
  "AirPods (第2世代)": {
    family: "AirPods",
    year: 2019,
    chip: "Apple H1ヘッドフォンチップ",
    anc: false,
    connector: "Lightning（充電ケース／Wireless Charging Case）",
    portShort: "Lightning",
  },
  // --- AirPods Max ---
  "AirPods Max 2": {
    family: "Max",
    year: 2026,
    chip: "Apple H2ヘッドフォンチップ（各イヤーカップ）",
    anc: true,
    connector: "USB-C",
    portShort: "USB-C",
  },
  "AirPods Max (USB-C)": {
    family: "Max",
    year: 2024,
    chip: "Apple H1ヘッドフォンチップ（各イヤーカップ）",
    anc: true,
    connector: "USB-C",
    portShort: "USB-C",
    specUrl: "https://support.apple.com/ja-jp/121205",
  },
  "AirPods Max (Lightning)": {
    family: "Max",
    year: 2020,
    chip: "Apple H1ヘッドフォンチップ（各イヤーカップ）",
    anc: true,
    connector: "Lightning",
    portShort: "Lightning",
    specUrl: "https://support.apple.com/ja-jp/111858",
  },
};

/**
 * Apple 公式の日本向け部品番号（および AirPods Max USB-C / Max 2 の国内販売部品番号 ZA/A）→ 機種名。
 * ソフマップのように「AirPods Max MWW73ZA／A オレンジ」と端子を書かない商品名を確実に判別するほか、
 * 商品名と部品番号の食い違い検知（誤読防止）にも使う。
 */
const PART_NUMBER_TO_MODEL: Record<string, string> = {
  // AirPods Pro
  "MFHP4J/A": "AirPods Pro 3",
  "MTJV3J/A": "AirPods Pro 2 (USB-C)",
  "MQD83J/A": "AirPods Pro 2 (Lightning)",
  "MWP22J/A": "AirPods Pro (第1世代)",
  "MLWK3J/A": "AirPods Pro (第1世代)",
  // AirPods
  "MKFT4J/A": "AirPods 5 (ワイヤレス充電ケース)",
  "MKFW4J/A": "AirPods 5",
  "MXP93J/A": "AirPods 4 (ANC)",
  "MXP63J/A": "AirPods 4",
  "MME73J/A": "AirPods (第3世代)",
  "MPNY3J/A": "AirPods (第3世代)",
  "MV7N2J/A": "AirPods (第2世代)",
  "MRXJ2J/A": "AirPods (第2世代)",
  // AirPods Max 2 (2026 / USB-C)
  "MHWK4ZA/A": "AirPods Max 2",
  "MHWL4ZA/A": "AirPods Max 2",
  "MHWM4ZA/A": "AirPods Max 2",
  "MHWN4ZA/A": "AirPods Max 2",
  "MHWP4ZA/A": "AirPods Max 2",
  // AirPods Max 1 (2024 / USB-C)
  "MWW43ZA/A": "AirPods Max (USB-C)",
  "MWW53ZA/A": "AirPods Max (USB-C)",
  "MWW63ZA/A": "AirPods Max (USB-C)",
  "MWW73ZA/A": "AirPods Max (USB-C)",
  "MWW83ZA/A": "AirPods Max (USB-C)",
  // AirPods Max 1 (2020 / Lightning)
  "MGYH3J/A": "AirPods Max (Lightning)",
  "MGYJ3J/A": "AirPods Max (Lightning)",
  "MGYL3J/A": "AirPods Max (Lightning)",
  "MGYM3J/A": "AirPods Max (Lightning)",
  "MGYN3J/A": "AirPods Max (Lightning)",
};

/** 対象外の部品番号（AirPods 第1世代） */
const EXCLUDED_PART_NUMBERS = new Set(["MMEF2J/A"]);

/** 部品番号パターン（NFKC 済み。J/A・ZA/A・AM/A 等を検出。6〜7文字 + "/" + 1文字） */
const PART_NUMBER_RE = /(?<![A-Z0-9])([A-Z0-9]{5,8}\/[A-Z])(?![A-Z0-9])/g;

/**
 * Apple 公式（109525）の充電ケース単体のモデル番号。
 * これらが商品名に書かれている場合は「充電ケース単品」として確実に除外する。
 */
const CHARGING_CASE_A_NUMBER_RE = /(?<![A-Za-z0-9])(?:A3530|A5329|A3059|A3058|A3122|A2968|A2700|A2897|A2566|A2190|A1938|A1602)(?!\d)/i;

/**
 * 片耳のみ（左耳・右耳・片方・単体）を確実に除外するパターン。
 * 左右＋充電ケースが揃った本体セットだけを残す。
 */
const SINGLE_EAR_RE = new RegExp(
  [
    "片耳",
    "片方",
    "片側",
    "左耳",
    "右耳",
    "左側",
    "右側",
    "左のみ",
    "右のみ",
    "左単体",
    "右単体",
    "左単品",
    "右単品",
    "左なし",
    "右なし",
    "左無し",
    "右無し",
    "左イヤホン",
    "右イヤホン",
    "イヤホン単体",
    "イヤホン単品",
    "イヤホンのみ",
    "本体のみ",
    "(?<![A-Za-z0-9])[LR](?:片耳|単体|単品|のみ|側)",
    "[(\\[【]\\s*(?:[LR]|左|右)\\s*[)\\]】]",
    "\\b(?:left|right)\\s*(?:earbud|earphone|airpod|side|only)\\b",
    "\\bsingle\\s*(?:earbud|earpod|airpod)\\b",
  ].join("|"),
  "i",
);

/**
 * 充電ケース単品・充電ケース欠品・Smart Case 単品/欠品を確実に除外するパターン。
 * 「ワイヤレス充電ケース付き」「MagSafe充電ケース」「with Charging Case」等の本体セット正規名称は除外しない。
 */
const CASE_ONLY_OR_MISSING_RE = new RegExp(
  [
    "充電ケース(?:のみ|単体|単品|だけ|なし|無し|欠品)",
    "(?:MagSafe|Lightning|ワイヤレス)?ケース(?:のみ|単体|単品|だけ|なし|無し|欠品)",
    "Smart\\s*Case(?:のみ|単体|単品|だけ|なし|無し|欠品)",
    "\\b(?:charging\\s*)?case\\s*only\\b",
    "\\bno\\s*(?:charging\\s*)?case\\b",
  ].join("|"),
  "i",
);

/**
 * 付属品・保護ケース・イヤーチップ・ケーブル・欠品あり（イヤーチップ欠品含む）・ジャンク・海外版を除外するパターン。
 * 「ワイヤレス充電対応モデル」などの本体名称や「【箱傷み】」は誤って除外しない。
 */
const ACCESSORY_OR_DEFECT_RE = new RegExp(
  [
    "欠品",
    "海外",
    "ジャンク",
    "訳あり",
    "難あり",
    "動作不良",
    "故障",
    "破損",
    "互換",
    "交換用",
    "交換パーツ",
    "修理用",
    "パーツ",
    "部品",
    "用保護ケース",
    "保護ケース",
    "保護カバー",
    "ケースカバー",
    "シリコンケース",
    "レザーケース",
    "クリアケース",
    "ハードケース",
    "ソフトケース",
    "収納ケース",
    "キャリングケース",
    "イヤーチップ",
    "イヤピース",
    "イヤーピース",
    "イヤークッション",
    "イヤパッド",
    "イヤーパッド",
    "ヘッドバンド",
    "クッション",
    "ダストガード",
    "フィルム",
    "保護シート",
    "ガラス",
    "充電ケーブル",
    "ケーブル",
    "充電器",
    "充電スタンド",
    "チャージャー",
    "ドック",
    "電源アダプタ",
    "アダプタ",
    "変換",
    "ネックストラップ",
    "ストラップ",
    "カラビナ",
    "フック",
    "スタンド",
    "ホルダー",
    "マウント",
    "クリーニング",
    "掃除",
    "用(?:ケース|カバー|保護|イヤー|ストラップ|フィルム|充電|シリコン)",
    "対応(?:ケース|カバー|保護|イヤー|ストラップ|フィルム|充電|アクセサリ)",
  ].join("|"),
  "i",
);

/** AirPods Max のカラー名（実在庫・Apple 公式表記） */
const MAX_COLOR_RE = /(?:スペース\s*グレイ|スペース\s*グレー|スカイ\s*ブルー|ミッドナイト|スターライト|シルバー|ブルー|パープル|オレンジ|ピンク|グリーン)/;

/** AirPods Max の色を読む。イヤホン型や色不明は "-" */
export function airpodsColorOf(title: string, modelName: string): string {
  if (AIRPODS_INFO[modelName]?.family !== "Max") return "-";
  const m = title.normalize("NFKC").match(MAX_COLOR_RE);
  if (!m) return "-";
  return m[0].replace(/\s+/g, "").replace("スペースグレー", "スペースグレイ");
}

/** 名前ベースで AirPods 機種を推定する（部品番号と突き合わせる） */
function modelFromName(t: string): string | null {
  // 1. AirPods Max
  if (/AirPods\s*Max/i.test(t)) {
    // AirPods Max 2 (2026)
    if (/AirPods\s*Max\s*2(?![\d])|AirPods\s*Max\s*\(?第\s*2\s*世代\)?/i.test(t)) return "AirPods Max 2";
    // AirPods Max (2024 / USB-C)
    if (/USB-?C|2024/i.test(t)) return "AirPods Max (USB-C)";
    // AirPods Max (2020 / Lightning)
    if (/Lightning|2020/i.test(t)) return "AirPods Max (Lightning)";
    // 世代も端子も書かれていない「AirPods Max」は部品番号で判別（ここでは null）
    return null;
  }

  // 2. AirPods Pro
  if (/AirPods\s*Pro/i.test(t)) {
    // AirPods Pro 3
    if (/AirPods\s*Pro\s*(?:3(?![\d])|\(?第\s*3\s*世代\)?)/i.test(t)) return "AirPods Pro 3";
    // AirPods Pro 2（USB-C / Lightning を厳密に分離）
    if (/AirPods\s*Pro\s*(?:2(?![\d])|\(?第\s*2\s*世代\)?)/i.test(t)) {
      const hasUsbC = /USB-?C|2023/i.test(t);
      const hasLightning = /Lightning|2022/i.test(t);
      if (hasUsbC && !hasLightning) return "AirPods Pro 2 (USB-C)";
      if (hasLightning && !hasUsbC) return "AirPods Pro 2 (Lightning)";
      // 端子・年号の記載がない場合は部品番号に委ねる（誤分類防止）
      return null;
    }
    // AirPods Pro (第1世代)
    if (/AirPods\s*Pro\s*(?:1(?![\d])|\(?第\s*1\s*世代\)?)|(?:2019|2021)/i.test(t)) {
      return "AirPods Pro (第1世代)";
    }
    // イオシスの「Apple AirPods Pro MWP22J/A」のように世代明記なしは部品番号に委ねる
    return null;
  }

  // 3. AirPods（無印）
  // AirPods 5
  if (/AirPods\s*(?:5(?![\d])|\(?第\s*5\s*世代\)?)/i.test(t)) {
    return /ワイヤレス/i.test(t) ? "AirPods 5 (ワイヤレス充電ケース)" : "AirPods 5";
  }
  // AirPods 4
  if (/AirPods\s*(?:4(?![\d])|\(?第\s*4\s*世代\)?)/i.test(t)) {
    return /ノイズキャンセリング|ANC/i.test(t) ? "AirPods 4 (ANC)" : "AirPods 4";
  }
  // AirPods (第3世代)
  if (/AirPods\s*(?:3(?![\d])|\(?第\s*3\s*世代\)?)|【第\s*3\s*世代】\s*AirPods/i.test(t)) {
    return "AirPods (第3世代)";
  }
  // AirPods (第2世代)
  if (/AirPods\s*(?:2(?![\d])|\(?第\s*2\s*世代\)?)|【第\s*2\s*世代】\s*AirPods/i.test(t)) {
    return "AirPods (第2世代)";
  }
  // AirPods (第1世代) は対象外
  if (/AirPods\s*(?:1(?![\d])|\(?第\s*1\s*世代\)?)|【第\s*1\s*世代】\s*AirPods/i.test(t)) {
    return null;
  }

  return null;
}

/**
 * 商品名から「左右＋充電ケースが揃った AirPods 本体セット（または AirPods Max 本体）」を厳密に判定し、
 * 13 機種の正式名を返す。
 * 片耳のみ・充電ケース単品・ケース欠品・イヤーチップ欠品・付属品・海外版・対象外機種・判別不能は null。
 */
export function canonicalAirpodsModel(title: string): string | null {
  const t = title.normalize("NFKC");
  if (!/AirPods/i.test(t)) return null;
  if (
    SINGLE_EAR_RE.test(t) ||
    CASE_ONLY_OR_MISSING_RE.test(t) ||
    CHARGING_CASE_A_NUMBER_RE.test(t) ||
    ACCESSORY_OR_DEFECT_RE.test(t)
  ) {
    return null;
  }

  // 部品番号を抽出（複数ある・対象外番号・名前との食い違いがあれば null）
  const partMatches = [...t.matchAll(PART_NUMBER_RE)].map((m) => m[1].toUpperCase());
  if (partMatches.some((p) => EXCLUDED_PART_NUMBERS.has(p))) return null;

  const byPartList = [...new Set(partMatches.map((p) => PART_NUMBER_TO_MODEL[p]).filter((x): x is string => x !== undefined))];
  if (byPartList.length > 1) return null;
  const byPart = byPartList[0] ?? null;

  // AirPods 第1世代の明記がある場合は部品番号がなくても除外
  if (/AirPods\s*(?:1(?![\d])|\(?第\s*1\s*世代\)?)|【第\s*1\s*世代】\s*AirPods/i.test(t)) return null;

  const byName = modelFromName(t);

  // 名前と部品番号の両方が読めたのに食い違う場合は誤分類を防ぐため null
  if (byName && byPart && byName !== byPart) return null;

  const model = byName ?? byPart;
  if (!model || !(model in AIRPODS_INFO)) return null;

  return model;
}
