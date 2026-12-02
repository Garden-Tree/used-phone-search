/**
 * Microsoft Surface（Pro / Laptop / Laptop Go / Go）のカタログ・商品名読み取り・機種照合テスト（2026-12-02〜）。
 *   npm run test:surface
 *
 * 1. 手書きエッジケース（19機種・同梱品・欠品表記・付属品単品・対象外機種・4G/5G 誤読防止）
 * 2. 楽天3店（じゃんぱら・ソフマップ・イオシス）の実商品名サンプル全件（scripts/fixtures/rakuten-surface-titles.json・830件）で
 *    誤読・付属品混入・他機種混入が 0 件であることを検証
 * 3. カタログ・スラッグ・DEVICE_HUB・SURFACE_INFO・matchesModel・ショップ一覧の整合性検証
 */
import { readFileSync } from "node:fs";
import { RAKUTEN_SHOPS } from "@/lib/rakutenShops";
import {
  SURFACE_CATALOG,
  SURFACE_INFO,
  SURFACE_MODELS,
  canonicalSurfaceModel,
  isSurface,
  isSurfaceAccessory,
  parseSurfaceSpec,
} from "@/lib/surfaceCatalog";
import { ALL_DEVICE_PAGE_MODELS, DEVICE_HUB, deviceOf, modelPagePath, modelToSlug } from "@/lib/catalog";
import { matchesModel } from "@/lib/modelMatch";
import { SURFACE_SHOPS, shopsFor } from "@/lib/shops";

let failures = 0;
const ng = (msg: string) => {
  failures++;
  console.error(`NG: ${msg}`);
};

const u = "https://item.rakuten.co.jp/test/1/";
const norm = (shop: string, name: string, price = 50000, rank: string | null = "B") =>
  RAKUTEN_SHOPS[shop].normalize({ code: "x", name, price, url: u, rank, nw: null, car: null, batt: null });

// ── 1. カタログ・スラッグ・基本情報の整合性 ─────────────────────
if (SURFACE_MODELS.length !== 19) ng(`SURFACE_MODELS 件数が想定と違う: ${SURFACE_MODELS.length}`);
if (DEVICE_HUB.surface.path !== "/surface" || DEVICE_HUB.surface.brand !== "Microsoft") ng("DEVICE_HUB.surface が想定と違う");
if (SURFACE_SHOPS.length !== 3) ng(`SURFACE_SHOPS が3店ではない: ${SURFACE_SHOPS.length}`);

const seenSlugs = new Set<string>();
for (const m of SURFACE_MODELS) {
  if (!isSurface(m)) ng(`isSurface("${m}") が false`);
  if (deviceOf(m) !== "surface") ng(`deviceOf("${m}") が "${deviceOf(m)}"`);
  if (!ALL_DEVICE_PAGE_MODELS.includes(m)) ng(`ALL_DEVICE_PAGE_MODELS に "${m}" がない`);
  if (!SURFACE_INFO[m]) ng(`SURFACE_INFO に "${m}" がない`);
  if (shopsFor(m) !== SURFACE_SHOPS) ng(`shopsFor("${m}") が SURFACE_SHOPS ではない`);
  const slug = modelToSlug(m);
  if (!/^surface-[a-z0-9-]+$/.test(slug)) ng(`スラッグが不正: "${m}" → "${slug}"`);
  if (seenSlugs.has(slug)) ng(`スラッグ重複: "${slug}"`);
  seenSlugs.add(slug);
  if (modelPagePath(m) !== `/surface/${slug}`) ng(`modelPagePath("${m}") が想定と違う`);
}
for (const k of Object.keys(SURFACE_INFO)) {
  if (!SURFACE_MODELS.includes(k)) ng(`SURFACE_INFO に未登録機種 "${k}"`);
}
if (SURFACE_CATALOG.flatMap((s) => s.models).length !== SURFACE_MODELS.length) ng("SURFACE_CATALOG と SURFACE_MODELS が不一致");

const SLUG_EXPECT: Record<string, string> = {
  "Surface Pro (第12世代)": "surface-pro-12th-gen",
  "Surface Pro 12インチ": "surface-pro-12",
  "Surface Pro (第11世代)": "surface-pro-11th-gen",
  "Surface Pro 7+": "surface-pro-7-plus",
  "Surface Pro 7": "surface-pro-7",
  "Surface Laptop (第8世代)": "surface-laptop-8th-gen",
  "Surface Laptop 13インチ": "surface-laptop-13",
  "Surface Laptop (第7世代)": "surface-laptop-7th-gen",
  "Surface Laptop Go 3": "surface-laptop-go-3",
  "Surface Laptop Go": "surface-laptop-go",
  "Surface Go 3": "surface-go-3",
};
for (const [m, want] of Object.entries(SLUG_EXPECT)) {
  const got = modelToSlug(m);
  if (got !== want) ng(`スラッグ: "${m}" → "${got}"（期待 "${want}"）`);
}

// ── 2. 手書きエッジケース ─────────────────────────────────────
const MODEL_CASES: [string, string | null][] = [
  // 対象19機種（表記ゆれ含む）
  ["【中古】Microsoft(マイクロソフト) Surface Pro (第12世代) 〔Snapdragon X2 Plus X2P-64-100／16GB／SSD512GB〕 EP2-73278 ブラック 【377-ud】", "Surface Pro (第12世代)"],
  ["【中古】Microsoft Surface Pro 12インチ EP2-27651 プラチナ 【SD X Plus X1P-42-100 16G 256G(SSD) 12LCD(2196×1464)】【戸塚】保証期間1ヶ月【ランクA】", "Surface Pro 12インチ"],
  ["【中古】Microsoft(マイクロソフト) Surface Pro Copilot+ PC 〔Snapdragon X Plus／16GB／UFS256GB〕 EP2-27651 プラチナ 【251-ud】", "Surface Pro 12インチ"],
  ["【中古】Microsoft(マイクロソフト) Surface Pro Copilot+ PC 〔Snapdragon X Plus／16GB／SSD512GB〕 EP2-27779 オーシャン グリーン 【262-ud】", "Surface Pro 12インチ"],
  ["Surface Pro 12インチ + キーボード(スリムペン付き) EP2-46399 プラチナ 【Snapdragon(3.3GHz)/16GB/256GB SSD/Win11Home】 MICROSOFT 当社3ヶ月間保証 中古 イオシス", "Surface Pro 12インチ"],
  ["【中古】Microsoft Surface Pro (第11世代/2024) OLEDディスプレイ 【Snapdragon X Elite 16G 1T】 ZIB-00039 サファイア【津田沼】保証期間1ヶ月【ランクB】", "Surface Pro (第11世代)"],
  ["Surface Pro11 ZID-00011 プラチナ【Snapdragon(3.4GHz)/32GB/1TB SSD/Win11Home】 MICROSOFT 当社3ヶ月間保証 中古 イオシス", "Surface Pro (第11世代)"],
  ["【中古】Microsoft Surface Pro9 + Surface Proスリムペン2 付き Signatureキーボード 【i5 1235U 16G 256G】 L0S-00001 プラチナ【福岡天神】保証期間1ヶ月【ランクC】", "Surface Pro 9"],
  ["【電源アダプタ欠品】Surface Pro8 LTE Advanced EIG-00010 プラチナ【Core i5(2.6GHz)/8GB/256GB SSD/Win11Pro】 MICROSOFT 当社3ヶ月間保証 中古 イオシス", "Surface Pro 8"],
  ["【中古】Microsoft Surface Pro7+ (i5 8G 256G) 【i5-1135G7 8G 256G(SSD) WiFi 12LCD(2736×1824)】【府中ル・シーニュ】保証期間1ヶ月【ランクC】", "Surface Pro 7+"],
  ["【中古】Microsoft Surface Pro7 タイプカバー同梱 【i5 1035G4 8G 128G】 QWU-00006 プラチナ【川越クレアモール】保証期間1ヶ月【ランクC】", "Surface Pro 7"],
  ["【中古】Microsoft Surface Pro6 【i5 8350U 8G 128G】 LPZ-00014【OSU301】保証期間1ヶ月【ランクC】", "Surface Pro 6"],
  ["【中古】Microsoft(マイクロソフト) Surface Laptop (第8世代) 〔Snapdragon X2 Elite／16GB／SSD512GB〕 EP2-59492 ブラック 【262-ud】", "Surface Laptop (第8世代)"],
  ["【中古】Microsoft(マイクロソフト) 〔展示品〕 Surface Laptop 〔Snapdragon X2 Plus X2P-64-100／16GB／SSD512GB〕 EP2-62833 ブラック 【262-ud】", "Surface Laptop (第8世代)"],
  ["中古パソコン Surface Laptop8 13.8インチ EP2-47609 ブラック【Core Ultra5(2.2GHz)/16GB/256GB SSD/Win11Pro】 MICROSOFT 当社6ヶ月保証 イオシス", "Surface Laptop (第8世代)"],
  ["【中古】Microsoft Surface Laptop (2025) 13インチ 【Snapdragon X Plus 16G 512G】EP2-30351 バイオレット【ECセンター】保証期間1ヶ月【ランクA】", "Surface Laptop 13インチ"],
  ["【中古】Microsoft(マイクロソフト) Surface Laptop Copilot+ PC 〔Snapdragon X Plus／16GB／UFS1TB〕 EP2-31880 プラチナ 【251-ud】", "Surface Laptop 13インチ"],
  ["【中古】Microsoft(マイクロソフト) Surface Laptop (第7世代) 〔Snapdragon X Elite／16GB／SSD512GB〕 EP2-18314 ブラック 【377-ud】", "Surface Laptop (第7世代)"],
  ["中古パソコン 【電源アダプタ欠品】Surface Laptop5 13.5インチ RB1-0004 プラチナ【Core i7(2.7GHz)/16GB/256GB SSD/Win11Pro】 MICROSOFT 当社3ヶ月間保証 イオシス", "Surface Laptop 5"],
  ["【中古】Microsoft Surface Laptop4 15インチ 【Ryzen 7 4980U 8G 512G】 5W6-00043 マットブラック【仙台駅東口】保証期間1ヶ月【ランクC】", "Surface Laptop 4"],
  ["中古パソコン Surface Laptop3 13.5インチ プラチナ VGY-00018【Corei5(1.2GHz)/8GB/128GB SSD/Win11Home】 MICROSOFT 当社3ヶ月間保証 イオシス", "Surface Laptop 3"],
  ["【中古】Microsoft(マイクロソフト) Surface Laptop Go 3 〔Core i5／16GB／SSD512GB〕 S0D-00002 アイスブルー 【344-ud】", "Surface Laptop Go 3"],
  ["中古パソコン Surface Laptop Go2 セージ 8QC-00032【Core i5(2.4GHz)/8GB/128GB SSD/Win11Home】 MICROSOFT 当社3ヶ月間保証 イオシス", "Surface Laptop Go 2"],
  ["中古パソコン Surface Laptop Go アイスブルー THH-00034【Core i5(1.0GHz)/8GB/128GB SSD/Win11Home】 MICROSOFT 当社3ヶ月間保証 イオシス", "Surface Laptop Go"],
  ["Surface Go3 LTE Advanced 8VI-00013 プラチナ【Core i3(1.3GHz)/8GB/128GB SSD/Win11Pro】 MICROSOFT 当社3ヶ月間保証 中古 イオシス", "Surface Go 3"],
  ["【中古】Microsoft Surface Go2 【M3 8100Y 4G 64G(Flash)】 RRX-00012【秋葉2号】保証期間1ヶ月【ランクB】", "Surface Go 2"],

  // 対象外機種（すべて null）
  ["【中古】Microsoft Surface Pro (第5世代) (i5 4G 128G) FJT-00014【宇田川】保証期間1ヶ月【ランクC】", null],
  ["【中古】Microsoft Surface Pro4 (i5 4G 128G)【大阪本店】保証期間1ヶ月【ランクC】", null],
  ["【中古】Microsoft(マイクロソフト) Surface ProX 〔Microsoft SQ1／8GB／SSD128GB〕 MJX-00011 ブラック 【344-ud】", null],
  ["【中古】Microsoft Surface Pro 10 【Core Ultra 5 16G 256G】", null],
  ["【中古】Microsoft(マイクロソフト) Surface Laptop 13インチ (第2世代) 〔Snapdragon X2 Plus／16GB／UFS512GB〕 EP2-77827 バイオレット 【262-ud】", null],
  ["中古パソコン Surface Laptop6 13.5インチ ZJQ-00020 ブラック【Core Ultra5(1.7GHz)/16GB/256GB SSD/Win11Pro】 MICROSOFT 当社3ヶ月間保証 イオシス", null],
  ["【中古】Microsoft(マイクロソフト) Surface Laptop 2 〔Core i5／8GB／SSD128GB〕 LQL-00025 プラチナ 【269-ud】", null],
  ["【中古】Microsoft Surface Laptop (i5 8G 256G)【新宿】保証期間1ヶ月【ランクC】", null],
  ["【中古】Microsoft Surface Laptop Studio 【i7 11370H 16G 512G】", null],
  ["【中古】Microsoft Surface Book 3 【i7 16G 256G】", null],
  ["【中古】Microsoft Surface Go (PentiumGold 8G 128G)【ECセンター】保証期間1ヶ月【ランクB】", null],
  ["【中古】Microsoft Surface Go 4 【N200 8G 64G】", null],
  ["【中古】Microsoft Surface Duo 2 128GB グレイシア", null],
  ["【中古】Microsoft Surface 3 (4G LTE) 128GB【鹿児島中町】保証期間1ヶ月【ランクB】", null],

  // 付属品・周辺機器（すべて null）
  ["【中古】Microsoft Surface Pro Signature キーボード 英語 ブラック【町田】保証期間1週間", null],
  ["【中古】Microsoft スリムペン付き Surface Pro Signature キーボード 日本語 ブラック Pro8/9/X/13インチ用 8X6-00019【大阪本店】保証期間1週間", null],
  ["【中古】Microsoft Surface Pro 12インチ キーボード(スリムペン付き) オーシャン グリーン Pro12インチ用 EP2-33076【千葉】保証期間1週間", null],
  ["MICROSOFT Surface Pro 12 インチ キーボード EP2-32032 ストーングレー [中古] 【当社1ヶ月間保証】 イオシス", null],
  ["【中古】Microsoft Surface GO タイプカバー KCP-00019 ブラック【浜松駅前】保証期間1週間", null],
  ["【中古】Microsoft(マイクロソフト) Surface スリム ペン 2 8WV-00007 【352-ud】", null],
  ["【中古】Microsoft Surface 45W USB-C ウォール チャージャー EP2-29817【立川フロム中武】保証期間1週間", null],
  ["【中古】Microsoft Surface Mouse WS3-00007【大須】保証期間1週間", null],
  ["【中古】Microsoft Surface Pro 9 用 保護フィルム ガラス", null],
];

for (const [title, want] of MODEL_CASES) {
  const got = canonicalSurfaceModel(title);
  if (got !== want) ng(`canonicalSurfaceModel: "${title.slice(0, 65)}" → ${got}（期待 ${want}）`);
}

// スペック解析エッジケース（メモリ・ストレージ・1TB=1024・4G LTE 誤読防止）
const SPEC_CASES: [string, number | null, number | null][] = [
  ["【中古】Microsoft Surface Pro (第11世代/2024) OLEDディスプレイ 【Snapdragon X Elite 16G 1T】 ZIB-00039 サファイア", 16, 1024],
  ["【中古】Microsoft(マイクロソフト) Surface Laptop Copilot+ PC 〔Snapdragon X Plus／16GB／UFS1TB〕 EP2-31880 プラチナ", 16, 1024],
  ["【中古】Microsoft(マイクロソフト) Surface Go3 〔Pentium Gold／4GB／eMMC64GB〕 8V8-00030 プラチナ", 4, 64],
  ["Surface Pro11 ZID-00011 プラチナ【Snapdragon(3.4GHz)/32GB/1TB SSD/Win11Home】 MICROSOFT", 32, 1024],
  ["【中古】Microsoft Surface Go2 【M3 8100Y 4G 64G(Flash)】 RRX-00012", 4, 64],
  ["【中古】Microsoft Surface Pro7+ (i5 8G 256G) 【i5-1135G7 8G 256G(SSD) WiFi 12LCD(2736×1824)】", 8, 256],
  ["【中古】Microsoft Surface 3 (4G LTE) 128GB", null, null],
  ["【未使用】Microsoft Surface Laptop(第8世代) 13.8インチ EP2-47609 ブラック【秋葉2号】保証期間3ヶ月", null, null],
];
for (const [title, wantMem, wantSto] of SPEC_CASES) {
  const got = parseSurfaceSpec(title);
  if (got.memoryGB !== wantMem || got.storageGB !== wantSto) {
    ng(`parseSurfaceSpec: "${title.slice(0, 65)}" → ${JSON.stringify(got)}（期待 mem=${wantMem}, sto=${wantSto}）`);
  }
}

// 価格0・URL空は null
if (norm("janpara", MODEL_CASES[5][0], 0) !== null) ng("価格0が null にならない");

// ── 3. 実商品名サンプル全件テスト（scripts/fixtures/rakuten-surface-titles.json） ──
const fixture: Record<string, [string, number][]> = JSON.parse(
  readFileSync("scripts/fixtures/rakuten-surface-titles.json", "utf8"),
);

// 独立した厳格な付属品チェック（本体同梱・欠品表記を除いた上で、明らかに周辺機器だけの語を含むもの）
const STRICT_ACC_CHECK = (name: string) => {
  const stripped = name
    .replace(/【[^】]*欠品[^】]*】/g, " ")
    .replace(/\+\s*(?:Surface\s*Pro\s*)?(?:スリム\s*ペン\s*\d?\s*付き\s*)?(?:Signature\s*)?(?:キーボード|タイプ\s*カバー)(?:\([^)]*\))?/gi, " ")
    .replace(/タイプ\s*カバー同梱/g, " ");
  return /キーボード|タイプ\s*カバー|スリム\s*ペン|Surface\s*ペン|マウス|Mouse|ドック|Dock|チャージャー|アダプタ|Dial|フィルム|ケース|Pro\d.*用|インチ用/i.test(stripped);
};

const byModel = new Map<string, { total: number; janpara: number; "akiba-u-shop": number; "pc-good": number }>();
let fixtureTotal = 0;
let fixtureParsed = 0;
const otherShops = ["geo-mobile", "kamaya-awards", "emedama", "ekosuta"] as const;

for (const [shop, entries] of Object.entries(fixture)) {
  for (const [name, price] of entries) {
    fixtureTotal++;
    const row = norm(shop, name, price, "B");
    if (row) {
      fixtureParsed++;
      if (row.manufacturer !== "Microsoft") ng(`manufacturer 不正: ${name}`);
      if (!SURFACE_MODELS.includes(row.modelName)) ng(`未登録モデル: ${row.modelName} ← ${name}`);
      if (!row.memoryGB || ![4, 8, 16, 24, 32, 64].includes(row.memoryGB)) ng(`memoryGB 不正(${row.memoryGB}): ${name}`);
      if (![64, 128, 256, 512, 1024, 2048].includes(row.storage)) ng(`storage 不正(${row.storage}): ${name}`);
      if (!/^[SABCDJ]$/.test(row.conditionRank)) ng(`conditionRank 不正(${row.conditionRank}): ${name}`);
      if (row.simUnlocked !== false || row.carrier !== null || row.networkStatus !== null) ng(`SIM/carrier/nw 不正: ${name}`);
      if (STRICT_ACC_CHECK(name)) ng(`付属品が混入: ${row.modelName} ← ${name}`);
      if (price < 10000) ng(`1万円未満の異常価格が混入(${price}円): ${row.modelName} ← ${name}`);

      // 誤分類クロスチェック
      if (/Pro\s*7\+/i.test(name) && row.modelName !== "Surface Pro 7+") ng(`Pro 7+ 誤読: ${row.modelName} ← ${name}`);
      if (/Laptop\s*Go/i.test(name) && !row.modelName.startsWith("Surface Laptop Go")) ng(`Laptop Go 誤読: ${row.modelName} ← ${name}`);
      if (/第\s*12\s*世代/.test(name) && row.modelName !== "Surface Pro (第12世代)") ng(`Pro 第12世代 誤読: ${row.modelName} ← ${name}`);
      if (/第\s*11\s*世代/.test(name) && row.modelName !== "Surface Pro (第11世代)") ng(`Pro 第11世代 誤読: ${row.modelName} ← ${name}`);
      if (/第\s*8\s*世代/.test(name) && row.modelName !== "Surface Laptop (第8世代)") ng(`Laptop 第8世代 誤読: ${row.modelName} ← ${name}`);
      if (/第\s*7\s*世代/.test(name) && row.modelName !== "Surface Laptop (第7世代)") ng(`Laptop 第7世代 誤読: ${row.modelName} ← ${name}`);

      const cur = byModel.get(row.modelName) ?? { total: 0, janpara: 0, "akiba-u-shop": 0, "pc-good": 0 };
      cur.total++;
      cur[shop as "janpara" | "akiba-u-shop" | "pc-good"]++;
      byModel.set(row.modelName, cur);
    } else if (!isSurfaceAccessory(name) && canonicalSurfaceModel(name) !== null) {
      // 対象モデル名だがスペック欠落（例: 未使用品でメモリ・SSD表記なし）は仕様どおり除外
      const spec = parseSurfaceSpec(name);
      if (spec.memoryGB !== null && spec.storageGB !== null) {
        ng(`対象機種＋スペックありなのに null: [${shop}] ${name}`);
      }
    }

    // 他の店（Surface 非対応店）で誤って別機種として取り込まれないか確認
    for (const os of otherShops) {
      const r = RAKUTEN_SHOPS[os].normalize({ code: "x", name, price, url: u, rank: "B", nw: null, car: null, batt: null });
      if (r !== null) ng(`非対応店 ${os} が Surface 商品名を誤読(${r.modelName}): ${name}`);
    }
  }
}

// 19機種すべて実サンプルから1件以上読めているか確認
for (const m of SURFACE_MODELS) {
  if (!byModel.has(m)) ng(`実サンプルから 0 件の機種がある: ${m}`);
}

// ── 4. matchesModel 照合テスト ───────────────────────────────
const MATCH_CASES: [string, string, boolean][] = [
  ["Surface Pro 7", "Surface Pro 7", true],
  ["Surface Pro 7", "Surface Pro 7+", false],
  ["Surface Pro 7+", "Surface Pro 7", false],
  ["Surface Pro 12インチ", "Surface Pro 12インチ", true],
  ["Surface Pro 12インチ", "Surface Pro (第12世代)", false],
  ["Surface Pro (第12世代)", "Surface Pro 12インチ", false],
  ["Surface Laptop Go", "Surface Laptop Go", true],
  ["Surface Laptop Go", "Surface Laptop Go 2", false],
  ["Surface Laptop Go", "Surface Laptop Go 3", false],
  ["Surface Go", "Surface Go 3", true],
  ["Surface Go", "Surface Laptop Go 3", false],
  ["Surface Pro", "Surface Pro 9", true],
  ["Surface Pro", "Surface Laptop 5", false],
  ["Surface Laptop", "Surface Laptop 4", true],
  ["Surface Laptop", "Surface Pro 8", false],
  ["iPhone 15", "Surface Pro 8", false],
  ["Surface Pro 8", "iPhone 15", false],
  ["MacBook Air 13インチ M4", "Surface Laptop 5", false],
];
for (const [q, name, want] of MATCH_CASES) {
  if (matchesModel(q, name) !== want) ng(`matchesModel("${q}", "${name}") → ${!want}（期待 ${want}）`);
}

console.log(`実商品名サンプル: ${fixtureParsed}/${fixtureTotal} 件を Surface 19機種として正規化（誤読・付属品混入 0件）`);
for (const m of SURFACE_MODELS) {
  const c = byModel.get(m);
  console.log(`  ${m.padEnd(26)} 計${String(c?.total ?? 0).padStart(3)} (じゃんぱら:${c?.janpara ?? 0} / ソフマップ:${c?.["akiba-u-shop"] ?? 0} / イオシス:${c?.["pc-good"] ?? 0})`);
}

if (failures > 0) {
  console.error(`\n${failures} 件の失敗`);
  process.exit(1);
}
console.log(`\nOK: Surface テスト全件パス（モデル手書き ${MODEL_CASES.length} 件・スペック ${SPEC_CASES.length} 件・実商品名 ${fixtureTotal} 件・照合 ${MATCH_CASES.length} 件）`);
