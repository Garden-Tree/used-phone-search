import type { Prisma } from "@prisma/client";
import { batteryOf, carrierOf, networkStatusOf, rankOf, toStorage, type RakutenItem } from "@/lib/rakutenCommon";
import { codeKey, codeTokens } from "@/lib/androidCommon";
import { AQUOS_NAME_RE, canonicalAquosModel } from "@/lib/aquosCatalog";
import { XPERIA_NAME_RE, canonicalXperiaModel } from "@/lib/xperiaCatalog";
import { OPPO_CODE_RE, canonicalOppoModel } from "@/lib/oppoCatalog";
import { canonicalXiaomiModel } from "@/lib/xiaomiCatalog";
import { androidInfoOf } from "@/lib/androidInfo";
import { RAKUTEN_IOSYS_SHOP, core, parseCarrier, parseNetworkStatus } from "@/lib/rakutenIosys";

/**
 * 楽天市場店（ゲオ・じゃんぱら・ソフマップ・イオシス）の Sony Xperia・Sharp AQUOS の商品1件を DeviceInventory の行にする（2026-10-15〜）。
 * rakutenShops.ts の byDevice が、商品名に Xperia・AQUOS を含むものをここへ回す。ニューズドテック・キタムラ・エムティーエムは取り込まない。
 * 機種名は lib/xperiaCatalog.ts・lib/aquosCatalog.ts の表記（型番を優先して決める）。カタログ外（2020年以前・lite/basic の旧機種）・アクセサリなど読み取れないものは null
 *
 * - SIM ロック: SIM ロックの原則禁止（2021年10月）より後の発売の機種は、キャリア版も SIM フリーとして扱う。
 *   それ以前の発売（Xperia Ace II・10 III・1 III、AQUOS R6）は、商品名に「SIMフリー」「ロック解除」があるときだけ（「SIMロックあり」は常に false）
 * - キャリア: 国内の SIM フリー版（XQ-xxxx・SH-Mxx など）は "国内版"（DeviceCard が「SIMフリー（国内版）」と表示）、キャリア版はキャリア名。
 *   Y!mobile は SoftBank にまとめる。mineo など MVNO 名だけ（キャリアが読めない）なら null
 * - ゲオ・じゃんぱら・ソフマップは Galaxy（lib/rakutenGalaxy.ts）と同じ読み方（バッテリー・利用制限・ランクも同じ）
 *
 * OPPO・Xiaomi（Redmi・POCO 含む。2026-11-12〜）も同じ4店をここで読む（機種名は lib/oppoCatalog.ts・xiaomiCatalog.ts）。Xperia・AQUOS の読み方の結果は変えないよう、
 * 店ごとの正規表現・色・キャリアは OPPO・Xiaomi の分だけ別にしてある（oxColorOf・oxCarrier・*_OX_RE）。
 * - 色: 商品名の日本語の語（型番・英字の機種名・容量を書く位置が店ごとにゆれるため）
 * - キャリア: carrierOf と同じ決まり（UQ mobile → au、Y!mobile・ワイモバイル → SoftBank、楽天・Rakuten → 楽天モバイル）。mineo など MVNO だけなら null
 * - SIM ロック: 発売日が公式で確かめられていない機種は、商品名に「SIMフリー」「ロック解除」がなければ SIM ロックありとして扱う
 */

type Item = RakutenItem;
type Row = Prisma.DeviceInventoryCreateManyInput;

const JA = /[ぁ-んァ-ヶー一-龠]/;

/** 機種名・型番・容量・括弧を除いた残りから、日本語の色の名前を読む。なければ "-" */
function colorOf(...candidates: (string | undefined)[]): string {
  for (const c of candidates) {
    if (!c) continue;
    let s = c.normalize("NFKC");
    for (const t of codeTokens(s)) s = s.split(t).join(" ");
    s = s
      .replace(XPERIA_NAME_RE, " ")
      .replace(AQUOS_NAME_RE, " ")
      .replace(/\d+\s*(?:GB|TB)(?:\s*\/\s*\d+\s*(?:GB|TB))?/gi, " ")
      .replace(/\([^)]*\)|[[\]]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (s && JA.test(s)) return s;
  }
  return "-";
}

const SONY = { manufacturer: "Sony" } as const;
const SHARP = { manufacturer: "Sharp" } as const;
const OPPO = { manufacturer: "OPPO" } as const;
const XIAOMI = { manufacturer: "Xiaomi" } as const;

type Maker = "Sony" | "Sharp" | "OPPO" | "Xiaomi";
const isOx = (maker: Maker) => maker === "OPPO" || maker === "Xiaomi";

/** 機種名と、その機種のメーカー。読み取れなければ null */
function modelOf(raw: string): { modelName: string; manufacturer: Maker } | null {
  if (/Xperia/i.test(raw)) {
    const modelName = canonicalXperiaModel(raw);
    return modelName ? { modelName, ...SONY } : null;
  }
  if (/AQUOS/i.test(raw)) {
    const modelName = canonicalAquosModel(raw);
    return modelName ? { modelName, ...SHARP } : null;
  }
  if (/OPPO|Reno\s?\d/i.test(raw)) {
    const modelName = canonicalOppoModel(raw);
    return modelName ? { modelName, ...OPPO } : null;
  }
  if (/Xiaomi|Redmi|POCO/i.test(raw)) {
    const modelName = canonicalXiaomiModel(raw);
    return modelName ? { modelName, ...XIAOMI } : null;
  }
  return null;
}

/** OPPO・Xiaomi の色: 括弧の中を除いた残りの、日本語の語（"パープル CPH2639" → "パープル"、"Proイエロー8GB" → "イエロー"）。なければ "-" */
function oxColorOf(...candidates: (string | undefined)[]): string {
  for (const c of candidates) {
    if (!c) continue;
    const words = c
      .normalize("NFKC")
      .replace(/\([^)]*\)|\[[^\]]*\]|【[^】]*】/g, " ")
      .split(/\s+/)
      .map((w) => (w.match(/[ぁ-んァ-ヶー一-龠]+/g) ?? []).join(""))
      .filter(Boolean);
    if (words.length > 0) return words.join(" ");
  }
  return "-";
}

/** OPPO・Xiaomi のキャリア（上のコメントのとおり。Xperia・AQUOS の androidCarrier と違い、"ymobile"（じゃんぱら）も SoftBank に） */
function oxCarrier(raw: string): string | null {
  if (/y!?mobile|ワイモバイル/i.test(raw)) return "SoftBank";
  return androidCarrier(raw.replace(/Rakuten/gi, "楽天"));
}

/** SIM ロックの扱い（上のコメントのとおり） */
function simUnlockedOf(raw: string, modelName: string, maker?: Maker): boolean {
  if (/SIMロックあり|ロックあり/.test(raw)) return false;
  if (/SIMフリー|ロック解除|SIM解除/.test(raw)) return true;
  const released = androidInfoOf(modelName)?.released;
  if (maker && isOx(maker)) return !!released && released >= "2021-10";
  return !released || released >= "2021-10";
}

/** carrierOf の「国内版SIMフリー」は iPhone 向け（Apple版と表示される）なので、ここでは "国内版" にする */
function androidCarrier(raw: string): string | null {
  const c = carrierOf(raw);
  return c === "国内版SIMフリー" ? "国内版" : c;
}

function row(item: Item, modelName: string, manufacturer: Maker, raw: string, fields: Omit<Row, "manufacturer" | "modelName" | "price" | "url" | "isSoldOut" | "networkStatus" | "simUnlocked">): Row {
  return {
    manufacturer, modelName, networkStatus: networkStatusOf(item), simUnlocked: simUnlockedOf(raw, modelName, manufacturer),
    price: item.price, url: item.url, isSoldOut: false, ...fields,
  };
}

// ゲオ: 【中古】【安心保証】 Xperia 5 III SO-53B[128GB] docomo グリーン
const GEO_RE = /((?:Xperia|AQUOS)[^[]*?)\s*\[(\d+)(GB|TB)\]\s*(.*)$/;
// ゲオの OPPO・Xiaomi: 【中古】【安心保証】 OPPO A5 5G OPG06[128GB] au ホワイト／… Xiaomi Redmi 15 5G[128GB] SoftBank ミッドナイトブラック
const GEO_OX_RE = /((?:OPPO|Xiaomi|Redmi|POCO)[^[]*?)\s*\[(\d+)(GB|TB)\]\s*(.*)$/i;

export function normalizeGeoAndroid(shopName: string, item: Item): Row | null {
  const m = item.name.match(GEO_RE) ?? item.name.match(GEO_OX_RE);
  if (!m || !item.url || !(item.price > 0)) return null;
  const [, modelPart, size, unit, restRaw] = m;
  const model = modelOf(modelPart);
  if (!model) return null;
  const rest = restRaw.trim().replace(/^SIMロック解除\s*/, "");
  const carrierMatch = rest.match(/^(SIMフリー|docomo|au|SoftBank|楽天モバイル|Y!mobile|UQ\s*(?:mobile|モバイル))\s*/i);
  const color = carrierMatch ? rest.slice(carrierMatch[0].length) : rest;
  return row(item, model.modelName, model.manufacturer, item.name, {
    storage: toStorage(size, unit),
    color: isOx(model.manufacturer) ? oxColorOf(color) : colorOf(color),
    conditionRank: rankOf(item.rank),
    batteryHealth: null, // ゲオの楽天店はバッテリーの記載がない
    carrier: carrierMatch ? (isOx(model.manufacturer) ? oxCarrier : androidCarrier)(carrierMatch[1]) : null,
    shopName,
  });
}

// じゃんぱら（メーカー → キャリア → 【SIM】→ 機種・色 → メモリ → 容量 → 型番の順）:
//   【中古】SONY docomo 【SIMフリー】 Xperia 5 IV 8GB 128GB SO-54C ブラック【イオンモール新利府】保証期間1ヶ月【ランクA】
//   【未使用】SONY docomo 【SIMフリー】 Xperia 1 VII スレートブラック 12GB 256GB SO-51F【津田沼】保証期間3ヶ月
const JANPARA_RE =
  /^【(中古|未使用)】\s*(?:SONY|SHARP)\s+(?:(\S+)\s+)?【([^】]+)】\s*((?:Xperia|AQUOS).*?)\s+(?:\d+GB\s+)?(\d+)\s*(GB|TB)\b([^【]*)【[^】]*】\s*保証期間[^【]*(?:【ランク([A-Z])】)?/;

// じゃんぱらの OPPO・Xiaomi（メーカーは "Oppo"・"Xiaomi"。キャリアがないこともある）:
//   【中古】Oppo 楽天モバイル 【SIMフリー】 OPPO A3 5G 4GB 128GB パープル CPH2639【川崎駅前】保証期間1ヶ月【ランクA】
//   【中古】Xiaomi 国内版 【SIMフリー】 Redmi Note 10 Pro グレイシャーブルー 6GB 128GB M2101K6R【ECセンター】保証期間1ヶ月【ランクC】
//   【中古】Xiaomi 【SIMフリー】 Xiaomi 15 ブラック 12GB 256GB【柏】保証期間1ヶ月【ランクA】
const JANPARA_OX_RE =
  /^【(中古|未使用)】\s*(?:Oppo|Xiaomi)\s+(?:(\S+)\s+)?【([^】]+)】\s*(.*?)\s+(?:\d+GB\s+)?(\d+)\s*(GB|TB)\b([^【]*)【[^】]*】\s*保証期間[^【]*(?:【ランク([A-Z])】)?/i;

export function normalizeJanparaAndroid(shopName: string, item: Item): Row | null {
  const m = item.name.match(JANPARA_RE) ?? item.name.match(JANPARA_OX_RE);
  if (!m || !item.url || !(item.price > 0)) return null;
  const [, condition, carrierLabel = "", , modelPart, size, unit, after, rankRaw] = m;
  const model = modelOf(item.name);
  if (!model) return null;
  return row(item, model.modelName, model.manufacturer, item.name, {
    storage: toStorage(size, unit),
    // 色は機種名の直後（Xperia 1 VII スレートブラック）か、型番の後ろ（SO-54C ブラック）
    color: isOx(model.manufacturer) ? oxColorOf(modelPart, after) : colorOf(modelPart, after),
    conditionRank: rankOf(rankRaw, condition === "未使用"),
    batteryHealth: batteryOf(item),
    carrier: (isOx(model.manufacturer) ? oxCarrier : androidCarrier)(carrierLabel),
    shopName,
  });
}

// ソフマップ:
//   【中古】SONY(ソニー) Xperia 1 V 512GB カーキグリーン XQ-DQ44 SIMフリー 【344-ud】
//   【中古】SONY(ソニー) Xperia 1 V 256GB ブラック SOSAZ3 Softbank SIMフリー 〔ネットワーク利用制限▲〕 【258-ud】（SOSAZ3 は独自の型番表記。機種は名前で決める）
const SOFMAP_RE = /^【(中古|未使用)[^】]*】\s*(?:\S+?\([^)]*\))?\s*((?:Xperia|AQUOS).*?)\s+(\d+)\s*(GB|TB)\s+(.*?)\s*(?:【[^】]*】)?\s*$/i;

// ソフマップの OPPO・Xiaomi（メーカーの書き方が「OPPO(オッポ)」「XIAOMI」「楽天モバイル」「UQMOBILE」などゆれるので、容量の手前までを機種名の部分にする）:
//   【中古】OPPO(オッポ) OPPO Reno14 5G 256GB オパールホワイト CPH2737 SIMフリー 【276-ud】
//   【中古】XIAOMI Redmi 12 5G 128GB ミッドナイトブラック MZB0ETQJP SIMフリー 【348-ud】
//   【中古】楽天モバイル OPPO A73 64GB オレンジ ZKVE2002OR 楽天 SIMフリー 【352-ud】
const SOFMAP_OX_RE = /^【(中古|未使用)[^】]*】\s*(.*?)\s+(\d+)\s*(GB|TB)\s+(.*?)\s*(?:【[^】]*】)?\s*$/i;

export function normalizeSofmapAndroid(shopName: string, item: Item): Row | null {
  const m = item.name.match(SOFMAP_RE) ?? (/OPPO|Xiaomi|Redmi|POCO/i.test(item.name) ? item.name.match(SOFMAP_OX_RE) : null);
  if (!m || !item.url || !(item.price > 0)) return null;
  const [, condition, , size, unit, restRaw] = m;
  const model = modelOf(item.name);
  if (!model) return null;
  const [first = ""] = restRaw.split(/\s+/);
  return row(item, model.modelName, model.manufacturer, item.name, {
    storage: toStorage(size, unit),
    color: isOx(model.manufacturer) ? oxColorOf(first) : colorOf(first),
    conditionRank: rankOf(item.rank, condition === "未使用"),
    batteryHealth: batteryOf(item),
    // 型番の後ろに「Softbank SIMフリー」のように書かれる。キャリアの記載がなければ国内版
    carrier: (isOx(model.manufacturer) ? oxCarrier : androidCarrier)(item.car ?? restRaw.replace(/^\S+\s*/, "")),
    shopName,
  });
}

/**
 * 容量が商品名にないイオシスの商品の容量（GB）。公式の仕様ページで内蔵メモリ（ROM）を確かめた型番だけ
 * （ドコモ: docomo.ne.jp 2026-10-15、au/SoftBank/追加ドコモ: sony.jp・au.com・jp.sharp・softbank.jp 2026-12-23）。
 * 複数容量のある型番（A501SO など）や未確認の型番（A303SH・SOG17 など）は入れない（決められなければ行にしない）
 */
const CARRIER_CODE_STORAGE: Record<string, number> = {
  "SO-51G": 256, "SO-51F": 256, "SO-51E": 256, "SO-51D": 256, "SO-51C": 256, "SO-51B": 256,
  "SO-52G": 128, "SO-52F": 128, "SO-52D": 128, "SO-52E": 128, "SO-52C": 128, "SO-52B": 128,
  "SO-53D": 128, "SO-53C": 64, "SO-53B": 128, "SO-54C": 128, "SO-41B": 64,
  "SOG14": 128, "SOG15": 256, "SOG16": 128, "SOG18": 128, "A402SO": 128,
  "SH-51G": 256, "SH-51F": 256, "SH-51E": 256, "SH-51D": 256, "SH-51C": 64, "SH-51B": 128,
  "SH-52F": 64, "SH-52E": 64, "SH-52D": 256, "SH-52C": 256,
  "SH-53F": 128, "SH-53E": 128, "SH-53D": 64, "SH-53C": 128,
  "SH-54E": 512, "SH-54D": 128, "SH-54B": 64,
  "SHG14": 128, "SHG13": 64, "SHG11": 128, "SHG10": 128, "SHG08": 64, "SHG07": 64,
  "A405SH": 128, "A401SH": 256,
};
const CARRIER_STORAGE_BY_KEY = new Map(Object.entries(CARRIER_CODE_STORAGE).map(([code, gb]) => [codeKey(code), gb]));

function storageFromCarrierCode(raw: string): number {
  for (const t of codeTokens(raw)) {
    const gb = CARRIER_STORAGE_BY_KEY.get(codeKey(t));
    if (gb) return gb;
  }
  return 0;
}

// OPPO の SIMフリー版の型番 → 容量（GB）。どれも国内では容量が1種類だけの機種（2026-11-14 に OPPO 公式の各機種スペック
// https://www.oppo.com/jp/smartphones/<series>/<model>/specs/ で確かめた。SIMフリー版の値）。イオシス楽天は OPPO の商品名に容量を書かない（11/14 で約45件が落ちていた）。
// キャリア版（OPGxx・A×××OP）は au・Y!mobile の製品ページが無くなっていて確かめられないので入れない（推測しない）
const OPPO_CODE_STORAGE: Record<string, number> = {
  CPH2651: 512, // Find X8
  CPH2737: 256, // Reno14 5G
  CPH2541: 256, // Reno10 Pro 5G
  CPH2699: 128, CPH2603: 128, CPH2523: 128, CPH2353: 128, // Reno13 A・11 A・9 A・7 A
  CPH2735: 128, CPH2725: 128, CPH2639: 128, CPH2557: 128, CPH2385: 128, // A5 5G・A5x・A3 5G・A79 5G・A77
  CPH2309: 64, CPH2303: 64, // A55s 5G・A54 5G
};

function storageFromOppoCode(raw: string): number {
  for (const m of raw.normalize("NFKC").matchAll(OPPO_CODE_RE)) {
    const gb = OPPO_CODE_STORAGE[m[0].toUpperCase()];
    if (gb) return gb;
  }
  return 0;
}

// イオシス 楽天市場店。商品名の例:
//   【ネットワーク利用制限−】Xperia1 VII SO-51F スレートブラック 【docomo版SIMフリー】 SONY 当社6ヶ月保証 イオシス
//   Xperia5 V SO-53D ブラック 【docomo版SIMフリー】 SONY 当社3ヶ月間保証 中古 イオシス
// 容量は名前にない。名前にあればそれ、なければドコモ・OPPO の型番の表（上）で決め、決められなければ行にしない（推測しない）。
// ランクは fetch.php が送る item.rank、バッテリーは normalizeIosysItem と同じ（未使用 100・「80%未満」79・それ以外 80）
export function normalizeIosysAndroid(item: Item): Row | null {
  if (!item.url || !(item.price > 0)) return null;
  if (/\[(?:未使用|中古|新品)\]|ケース|フィルム|Watch|Buds|イヤホン|RAM\d|Pad/.test(item.name)) return null;
  const raw = core(item.name);
  const model = modelOf(raw);
  if (!model) return null;
  const unused = /^【未使用】|\s未使用\s+(?:【[^】]*】\s*)?イオシス/.test(item.name);
  const conditionRank = rankOf(item.rank, unused);
  const batteryHealth = conditionRank === "S" ? 100 : /80%未満|バッテリー劣化/.test(raw) ? 79 : 80;

  // 「12GB/256GB」（メモリ/容量）は後ろが容量
  const sm = raw.match(/\d+GB\/(\d+)(GB|TB)/) ?? raw.match(/(\d+)(GB|TB)/);
  const storage = sm ? toStorage(sm[1], sm[2]) : storageFromCarrierCode(raw) || storageFromOppoCode(raw);
  if (!storage) return null;

  const carrier = parseCarrier(raw);
  // 色は、先頭の【…】を除いて、後ろの【docomo版SIMフリー】の手前までの語（機種名・型番・容量を除く）
  const body = raw.replace(/^(?:【[^】]*】)+/, "").split("【")[0];
  const ox = isOx(model.manufacturer);
  const color = ox ? oxColorOf(body) : colorOf(body);
  // OPPO・Xiaomi は【UQmobile版SIMフリー】【Y!mobile版SIMフリー】【Rakuten版SIMフリー】【mineo版SIMフリー】が多いので、括弧の中から読む
  const label = raw.match(/【([^】]*?)版SIMフリー】/)?.[1];
  const oxCarrierValue = label === undefined ? (carrier === "Apple" ? "国内版" : carrier) : /国内/.test(label) ? "国内版" : oxCarrier(label);
  return {
    manufacturer: model.manufacturer, modelName: model.modelName, storage, color: color === "-" ? "不明" : color,
    conditionRank, batteryHealth, shopName: RAKUTEN_IOSYS_SHOP, price: item.price, url: item.url, isSoldOut: false,
    carrier: ox ? oxCarrierValue : carrier === "Apple" ? "国内版" : carrier,
    networkStatus: parseNetworkStatus(raw, carrier),
    simUnlocked: simUnlockedOf(raw, model.modelName, model.manufacturer),
  };
}
