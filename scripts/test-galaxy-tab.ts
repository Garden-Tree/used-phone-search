/**
 * Galaxy Tab の機種名・容量・色・ランクの読み取りの回帰テスト（npm run test:galaxy-tab。違いがあれば exit 1）。2026-12-02〜
 *
 * 1. ROWS: 手で期待値を書いた表（店ごとの書き方・付属品・海外版・カタログ外）
 * 2. 楽天の店の実際の商品名（2026-12-02 の店内検索「Galaxy Tab」。scripts/fixtures/rakuten-galaxy-tab-titles.json。スマホ・付属品・他社のタブレットも混ざる）を
 *    全部読ませて、機種ごとの件数を出す。行になったものは商品名に書かれた機種名・容量と食い違わないことを確かめる（誤読 0）。
 *    Galaxy Tab の商品名は、Galaxy Tab の読み取りを足す前の読み取り（スマホの Galaxy・イオシスなど）でも行にならなかったことを確かめる（今までの行は変わらない）
 * 3. カタログの整合（スラッグ・種類・店）と、検索の機種照合。スマホの Galaxy・Galaxy Watch に混ざらないこと
 */
import fs from "node:fs";
import path from "node:path";
import { RAKUTEN_SHOPS, type RakutenItem } from "@/lib/rakutenShops";
import { GALAXY_TAB_CATALOG, GALAXY_TAB_INFO, GALAXY_TAB_MODELS, canonicalGalaxyTabModel, isGalaxyTab } from "@/lib/galaxyTabCatalog";
import { GALAXY_TAB_NAME } from "@/lib/rakutenGalaxyTab";
import { GALAXY_MODELS, canonicalGalaxyModel, isGalaxy } from "@/lib/galaxyCatalog";
import { isGalaxyWatch } from "@/lib/galaxyWatchCatalog";
import { normalizeIosysItem } from "@/lib/rakutenIosys";
import { normalizeMtmItem } from "@/lib/rakutenMtm";
import { matchesModel, SEARCH_DEVICES } from "@/lib/modelMatch";
import { ALL_DEVICE_PAGE_MODELS, DEVICE_HUB, deviceOf, modelPagePath, modelToSlug, slugToModel } from "@/lib/catalog";
import { GALAXY_TAB_SHOPS, shopsFor } from "@/lib/shops";

let failures = 0;
const ng = (msg: string) => { failures++; console.log(`NG ${msg}`); };

type Want = { model: string; storage: number; rank: string; color: string; battery?: number | null };
// [店の shopCode, 商品名, fetch.php が送る rank, batt, 期待（null は行にしない）]
type Row = [shop: string, name: string, rank: string | null, batt: number | null, want: Want | null];

const T = (n: string) => `Samsung Galaxy Tab ${n}`;

const ROWS: Row[] = [
  // --- ゲオ（geo-mobile）。ランクは商品説明から（fetch.php の rank）、電池の記載なし ---
  ["geo-mobile", "【中古】【安心保証】 Galaxy Tab S9 FE SM-X510[128GB/6GB] Wi-Fiモデル グレー", "B", null, { model: T("S9 FE"), storage: 128, rank: "B", color: "グレー", battery: null }],
  ["geo-mobile", "【中古】【安心保証】 Galaxy Tab A9+ SM-X210NZAAXJP[64GB] Wi-Fiモデル グラファイト", "A", null, { model: T("A9+"), storage: 64, rank: "A", color: "グラファイト", battery: null }],
  ["geo-mobile", "【中古】【安心保証】 Galaxy Tab S8 Ultra SM-X900[256GB] Wi-Fiモデル グラファイト", "C", null, { model: T("S8 Ultra"), storage: 256, rank: "C", color: "グラファイト" }],
  ["geo-mobile", "【中古】【安心保証】 Galaxy Tab S11 Ultra SM-X930[512GB] Wi-Fiモデル グレー", "A", null, { model: T("S11 Ultra"), storage: 512, rank: "A", color: "グレー" }],
  // Tab A 10.1（A の後ろに空白）は A10 と読まない・カタログ外。A11+ は在庫1台でカタログ外
  ["geo-mobile", "【中古】【安心保証】 Galaxy Tab A 10.1 SM-T510[32GB] Wi-Fiモデル ブラック", "B", null, null],
  ["geo-mobile", "【中古】【安心保証】 Galaxy Tab A11+ SM-X230[128GB] Wi-Fiモデル グレー", "B", null, null],
  // スマホはこれまでどおり Galaxy の読み取り（Galaxy Tab の読み取りに入らない）
  ["geo-mobile", "【中古】【安心保証】 Galaxy S24 Ultra SC-52E[256GB] docomo チタニウムグレー", "A", null, null],

  // --- じゃんぱら（janpara）。国内版の Wi-Fi だけ。ランクは名前の【ランクA】、未使用は S ---
  ["janpara", "【中古】SAMSUNG 国内版 【Wi-Fi】 Galaxy Tab S11 グレー SM-X730NZAIXJP 【Dimensity 9400+/12GB/512GB】【秋葉4号】保証期間1ヶ月【ランクA】", null, 95,
    { model: T("S11"), storage: 512, rank: "A", color: "グレー", battery: 95 }],
  ["janpara", "【未使用】SAMSUNG 国内版 【Wi-Fi】 Galaxy Tab S11 Ultra グレー SM-X930NZAAXJP 【Dimensity 9400+/12GB/256GB】【大森】保証期間3ヶ月", null, null,
    { model: T("S11 Ultra"), storage: 256, rank: "S", color: "グレー" }],
  ["janpara", "【中古】SAMSUNG 国内版 【Wi-Fi】 Galaxy Tab S10 FE+ シルバー SM-X620NZSAXJP 【Exynos 1580/8GB/128GB】【大森】保証期間1ヶ月【ランクA】", null, null,
    { model: T("S10 FE+"), storage: 128, rank: "A", color: "シルバー" }],
  ["janpara", "【中古】SAMSUNG 国内版 【Wi-Fi】 Galaxy Tab S10+ ムーンストーングレー SM-X820NZAAXJP 【Dimensity 9300+/12GB/256GB】【仙台イービーンズ】保証期間1ヶ月【ランクC】", null, null,
    { model: T("S10+"), storage: 256, rank: "C", color: "ムーンストーングレー" }],
  ["janpara", "【中古】SAMSUNG 国内版 【Wi-Fi】 Galaxy Tab S8 Ultra SM-X900NZAGXJP グラファイト 【Snapdragon 8 Gen 1/12GB/256GB】【仙台イービーンズ】保証期間1ヶ月【ランクB】", null, null,
    { model: T("S8 Ultra"), storage: 256, rank: "B", color: "グラファイト" }],
  ["janpara", "【中古】SAMSUNG 国内版 【Wi-Fi】 Galaxy Tab S9 グラファイト SM-X710NZAAXJP 【Snapdragon 8 Gen 2 for Galaxy/8GB/128GB】【千葉】保証期間1ヶ月【ランクA】", null, null,
    { model: T("S9"), storage: 128, rank: "A", color: "グラファイト" }],
  // 海外版・付属品（カバー・キーボード・Sペン）は行にしない
  ["janpara", "【中古】SAMSUNG 海外版 【Wi-Fi】 Galaxy Tab A9+ グラファイト SM-X210 【Snapdragon 695/8GB/128GB】【川崎】保証期間1ヶ月【ランクA】", null, null, null],
  ["janpara", "【中古】SAMSUNG Galaxy Tab S10 FE│Tab S9｜Tab S9 FE Smart Book Cover ブラック【熊本】保証期間1週間", null, null, null],
  ["janpara", "【中古】SAMSUNG Galaxy Tab S10+｜S9+｜S9 FE+ Book Cover Keyboard ― AI Key EF-DX825UBEGJP【仙台イービーンズ】保証期間1週間", null, null, null],
  ["janpara", "【中古】SAMSUNG S Pen(Galaxy Tab S11 Ultra、Tab S11用)【OSU301】保証期間1週間", null, null, null],

  // --- ソフマップ（akiba-u-shop）。ランク・電池は商品説明から ---
  ["akiba-u-shop", "【中古】SAMSUNG(サムスン) Galaxy Tab S11 Ultra 256GB グレー SM-X930NZAAXJP Wi-Fi 【344-ud】", "A", 98, { model: T("S11 Ultra"), storage: 256, rank: "A", color: "グレー", battery: 98 }],
  ["akiba-u-shop", "【中古】SAMSUNG(サムスン) 〔展示品〕 Galaxy Tab S10 FE+ 128GB シルバー SM-X620NZSAXJP Wi-Fi 【262-ud】", "A", null, { model: T("S10 FE+"), storage: 128, rank: "A", color: "シルバー" }],
  ["akiba-u-shop", "【中古】SAMSUNG(サムスン) Galaxy Tab S6 Lite 64GB グレー SMP613 Wi-Fi 【258-ud】", "B", null, null],

  // --- イオシス（pc-good）。国内版の Wi-Fi だけ。電池は 80%以上／未満だけ ---
  ["pc-good", "Samsung Galaxy Tab S9 FE Wi-Fi SM-X510 グレー【RAM6GB/ROM128GB 国内版】 SAMSUNG 当社3ヶ月間保証 中古 イオシス", "A", null, { model: T("S9 FE"), storage: 128, rank: "A", color: "グレー", battery: 80 }],
  ["pc-good", "Samsung Galaxy Tab S10+ Wi-Fi SM-X820 ムーンストーングレー【RAM12GB/ROM256GB 国内版】 SAMSUNG 当社3ヶ月間保証 中古 イオシス", "B", null, { model: T("S10+"), storage: 256, rank: "B", color: "ムーンストーングレー" }],
  ["pc-good", "Galaxy Tab S11 Ultra SM-X930NZAAXJP グレー【RAM12GB/ROM256GB/Wi-Fiモデル 国内版】 SAMSUNG 当社3ヶ月間保証 中古 イオシス", "A", null, { model: T("S11 Ultra"), storage: 256, rank: "A", color: "グレー" }],
  ["pc-good", "Google Pixel Tablet 128GB GA04754-JP Hazel Google 当社3ヶ月間保証 中古 イオシス", "B", null, null],

  // --- エムティーエム（ekosuta）。ランクは名前の語 ---
  ["ekosuta", "【中古】新品同様 Galaxy Tab S9 128GB Wi-Fi グラファイト タブレット SAMSUNG 安心保証 即日発送 土日祝発送OK", null, null, { model: T("S9"), storage: 128, rank: "A", color: "グラファイト" }],
  ["ekosuta", "【中古】新品同様 Galaxy Tab S8 Ultra 256GB Wi-Fi グラファイト タブレット SAMSUNG 安心保証 即日発送 土日祝発送OK", null, null, { model: T("S8 Ultra"), storage: 256, rank: "A", color: "グラファイト" }],
  ["ekosuta", "【中古】超美品 Galaxy Tab A SM-T510 ブラック タブレット SAMSUNG 安心保証 即日発送 土日祝発送OK", null, null, null],
];

const item = (name: string, rank: string | null, batt: number | null, price = 50000): RakutenItem =>
  ({ code: "x", name, price, url: "https://item.rakuten.co.jp/x/1/", rank, nw: null, batt, car: null }) as RakutenItem;

const check = (label: string, got: unknown, want: unknown, ctx: string) => { if (got !== want) ng(`${ctx}: ${label} ${JSON.stringify(got)} ≠ ${JSON.stringify(want)}`); };

// 1. 手の表
for (const [shop, name, rank, batt, want] of ROWS) {
  const got = RAKUTEN_SHOPS[shop].normalize(item(name, rank, batt));
  const ctx = `${shop} ${name.slice(0, 60)}`;
  if (want === null) {
    if (got && isGalaxyTab(got.modelName)) ng(`${ctx}: 行にしないはずが ${got.modelName}`);
    continue;
  }
  if (!got) { ng(`${ctx}: 行にならない`); continue; }
  check("機種", got.modelName, want.model, ctx);
  check("容量", got.storage, want.storage, ctx);
  check("ランク", got.conditionRank, want.rank, ctx);
  check("色", got.color, want.color, ctx);
  check("メーカー", got.manufacturer, "Samsung", ctx);
  check("通信", got.carrier, "Wi-Fiモデル", ctx);
  if (want.battery !== undefined) check("電池", got.batteryHealth, want.battery, ctx);
}

// 2. 実際の商品名
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures/rakuten-galaxy-tab-titles.json"), "utf8")) as Record<string, [string, number][]>;
const counts = new Map<string, number>();
const byShop = new Map<string, number>();
let tabTitles = 0;
for (const [shop, items] of Object.entries(fixture)) {
  for (const [name, price] of items) {
    const got = RAKUTEN_SHOPS[shop].normalize(item(name, "B", null, price));
    if (GALAXY_TAB_NAME.test(name)) {
      tabTitles++;
      // 足す前の読み取りでも行にならなかったこと（今までの行は変わらない）
      const before = shop === "pc-good" ? normalizeIosysItem(item(name, "B", null, price)) : shop === "ekosuta" ? normalizeMtmItem(item(name, "B", null, price)) : canonicalGalaxyModel(name);
      if (before) ng(`${shop} ${name.slice(0, 60)}: 足す前の読み取りで行になっていた`);
    }
    if (!got || !isGalaxyTab(got.modelName)) continue;
    // 別の読み方（商品名の中の機種名）と食い違わない
    if (canonicalGalaxyTabModel(name) !== got.modelName) ng(`${shop} ${name.slice(0, 60)}: 機種 ${got.modelName} ≠ ${canonicalGalaxyTabModel(name)}`);
    if (!new RegExp(`(?:\\[|/|ROM|\\s)${got.storage >= 1024 ? got.storage / 1024 + "TB" : got.storage + "GB"}`).test(name)) ng(`${shop} ${name.slice(0, 60)}: 容量 ${got.storage}`);
    counts.set(got.modelName, (counts.get(got.modelName) ?? 0) + 1);
    byShop.set(shop, (byShop.get(shop) ?? 0) + 1);
  }
}
console.log(`商品名 ${tabTitles}件（Galaxy Tab を含むもの）→ 行 ${[...counts.values()].reduce((a, b) => a + b, 0)}件`);
console.log(`  店ごと: ${[...byShop].map(([s, n]) => `${s} ${n}`).join("・")}`);
for (const m of GALAXY_TAB_MODELS) console.log(`  ${m}: ${counts.get(m) ?? 0}`);

// 3. カタログの整合
for (const m of GALAXY_TAB_MODELS) {
  if (!GALAXY_TAB_INFO[m]) ng(`${m}: GALAXY_TAB_INFO がない`);
  if (deviceOf(m) !== "galaxy-tab") ng(`${m}: deviceOf ${deviceOf(m)}`);
  if (isGalaxy(m) || isGalaxyWatch(m)) ng(`${m}: スマホ／時計の判定に当たる`);
  if (slugToModel(modelToSlug(m)) !== m) ng(`${m}: スラッグ ${modelToSlug(m)} から戻らない`);
  if (!modelPagePath(m).startsWith("/galaxy-tab/samsung-galaxy-tab-")) ng(`${m}: パス ${modelPagePath(m)}`);
  if (!ALL_DEVICE_PAGE_MODELS.includes(m)) ng(`${m}: ALL_DEVICE_PAGE_MODELS にない`);
  if (shopsFor(m) !== GALAXY_TAB_SHOPS) ng(`${m}: shopsFor が GALAXY_TAB_SHOPS でない`);
  // 正式名の検索は完全一致（「Tab S10」が「Tab S10+」に・「Tab S9」が「Tab S9 FE」に当たらない）
  for (const other of GALAXY_TAB_MODELS) if (matchesModel(m, other) !== (m === other)) ng(`検索 ${m} → ${other} ${matchesModel(m, other)}`);
  for (const phone of GALAXY_MODELS) if (matchesModel(m, phone) || matchesModel(phone, m)) ng(`検索 ${m} ⇔ ${phone}`);
}
if (new Set(GALAXY_TAB_MODELS.map(modelToSlug)).size !== GALAXY_TAB_MODELS.length) ng("スラッグの重複");
if (DEVICE_HUB["galaxy-tab"].path !== "/galaxy-tab") ng("DEVICE_HUB");
if (!SEARCH_DEVICES.some((d) => d.key === "galaxy-tab" && d.prefix === "Samsung Galaxy Tab")) ng("SEARCH_DEVICES に galaxy-tab がない");
if (GALAXY_TAB_CATALOG.flatMap((s) => s.models).length !== GALAXY_TAB_MODELS.length) ng("カタログ");
if (!matchesModel("Samsung Galaxy Tab", T("S9 FE"))) ng("頭だけの検索が全機種に当たらない");
if (!matchesModel("Samsung Galaxy Tab S9", T("S9"))) ng("正式名の検索");

console.log(failures === 0 ? "OK" : `NG ${failures}件`);
process.exit(failures === 0 ? 0 : 1);
