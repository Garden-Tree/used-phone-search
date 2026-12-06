/**
 * Apple AirPods（Pro / 無印 第2〜5世代 / Max）のカタログ・パーサー・除外ルール・照合・表示ヘルパーのテスト。
 *   npm run test:airpods
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  AIRPODS_CATALOG,
  AIRPODS_INFO,
  AIRPODS_MODELS,
  airpodsColorOf,
  canonicalAirpodsModel,
  isAirpods,
} from "@/lib/airpodsCatalog";
import { RAKUTEN_SHOPS, type RakutenItem } from "@/lib/rakutenShops";
import { deviceOf, modelPagePath, modelToSlug, slugToModel } from "@/lib/catalog";
import { matchesModel } from "@/lib/modelMatch";
import { medianLabel, storageLabel } from "@/lib/format";
import { hubSummary, shortModelName } from "@/lib/hubSummary";
import { buildFaq, modelDescription } from "@/lib/modelFaq";
import { specLine, type Device } from "@/app/components/DeviceCard";

let passed = 0;
function check(label: string, fn: () => void) {
  try {
    fn();
    passed++;
  } catch (e) {
    console.error(`FAIL: ${label}`);
    throw e;
  }
}

const mkItem = (shop: string, name: string, rank: string | null = "B", price = 25000): RakutenItem => ({
  code: `${shop}:1`,
  name,
  price,
  url: `https://item.rakuten.co.jp/${shop}/1/`,
  rank,
  nw: null,
  batt: null,
  car: null,
});

// 1. カタログ・スラッグ整合性
check("catalog & slugs are unique and complete", () => {
  assert.equal(AIRPODS_MODELS.length, 13);
  const slugs = new Set<string>();
  for (const m of AIRPODS_MODELS) {
    assert.ok(isAirpods(m), `isAirpods(${m})`);
    assert.equal(deviceOf(m), "airpods");
    assert.ok(m in AIRPODS_INFO, `AIRPODS_INFO[${m}]`);
    const slug = modelToSlug(m);
    assert.ok(!slugs.has(slug), `duplicate slug: ${slug}`);
    slugs.add(slug);
    assert.equal(slugToModel(slug), m, `slugToModel(${slug})`);
    assert.equal(modelPagePath(m), `/airpods/${slug}`);
  }
  assert.equal(modelToSlug("AirPods 5"), "airpods-5");
  assert.equal(modelToSlug("AirPods 5 (ワイヤレス充電ケース)"), "airpods-5-wireless");
  assert.equal(modelToSlug("AirPods Pro 2 (USB-C)"), "airpods-pro-2-usb-c");
  assert.equal(modelToSlug("AirPods Pro 2 (Lightning)"), "airpods-pro-2-lightning");
  assert.equal(AIRPODS_CATALOG.length, 3);
});

// 2. 手書き正常系（全13機種・各店フォーマット）
const POSITIVE_CASES: [string, string, string][] = [
  ["【中古】Apple AirPods Pro 3 MFHP4J/A【秋葉5号】保証期間1ヶ月【ランクA】", "AirPods Pro 3", "-"],
  ["Apple AirPods Pro3 MFHP4J/A [中古] 【当社1ヶ月間保証】 イオシス", "AirPods Pro 3", "-"],
  ["【中古】Apple AirPods Pro 第2世代（2023/USB-C） MTJV3J/A【三宮駅前】保証期間1ヶ月", "AirPods Pro 2 (USB-C)", "-"],
  ["Apple AirPods Pro2 MTJV3J/A【2023】 [未使用] 【当社1ヶ月間保証】 イオシス", "AirPods Pro 2 (USB-C)", "-"],
  ["【中古】Apple AirPods Pro 第2世代（2022/Lightning） MQD83J/A【大宮東口】保証期間1ヶ月", "AirPods Pro 2 (Lightning)", "-"],
  ["Apple AirPods Pro2 MQD83J/A [中古] 【当社1ヶ月間保証】 イオシス", "AirPods Pro 2 (Lightning)", "-"],
  ["【中古】Apple AirPods Pro 第1世代（2019） MWP22J/A【川崎】保証期間1ヶ月", "AirPods Pro (第1世代)", "-"],
  ["【中古】Apple AirPods Pro 第1世代（2021/MagSafe） MLWK3J/A【浜松駅前】保証期間1ヶ月", "AirPods Pro (第1世代)", "-"],
  ["Apple AirPods Pro MWP22J/A [中古] 【当社1ヶ月間保証】 イオシス", "AirPods Pro (第1世代)", "-"],
  ["【未使用】Apple AirPods 5 ワイヤレス充電ケース付きモデル MKFT4J/A【京都】保証期間1ヶ月", "AirPods 5 (ワイヤレス充電ケース)", "-"],
  ["Apple AirPods5 ワイヤレス充電対応モデル MKFT4J/A【2026年モデル】 [中古] 【当社1ヶ月間保証】 イオシス", "AirPods 5 (ワイヤレス充電ケース)", "-"],
  ["【未使用】Apple AirPods 5 MKFW4J/A【秋葉5号】保証期間1ヶ月", "AirPods 5", "-"],
  ["Apple 【箱傷み】AirPods5 MKFW4J/A【2026年モデル】 [未使用] 【当社1ヶ月間保証】 イオシス", "AirPods 5", "-"],
  ["【中古】Apple AirPods 4 アクティブノイズキャンセリング搭載モデル MXP93J/A【OSU301】保証期間1ヶ月", "AirPods 4 (ANC)", "-"],
  ["Apple AirPods4 アクティブノイズキャンセリング搭載 MXP93J/A【2024年モデル】 [中古] イオシス", "AirPods 4 (ANC)", "-"],
  ["【中古】Apple AirPods 4 MXP63J/A【ECセンター】保証期間1ヶ月", "AirPods 4", "-"],
  ["Apple AirPods4 MXP63J/A【2024年モデル】 [未使用] イオシス", "AirPods 4", "-"],
  ["【中古】Apple AirPods（第3世代） MagSafe充電ケース MME73J/A【新宿】保証期間1ヶ月", "AirPods (第3世代)", "-"],
  ["Apple 【第3世代】AirPods Lightning充電ケース付き MPNY3J/A [中古] イオシス", "AirPods (第3世代)", "-"],
  ["【中古】Apple AirPods（第2世代） Lightning充電ケース MV7N2J/A【渋谷】保証期間1ヶ月", "AirPods (第2世代)", "-"],
  ["Apple 【第2世代】AirPods with Charging Case MV7N2J/A [中古] イオシス", "AirPods (第2世代)", "-"],
  ["【中古】Apple AirPods Max 2 ミッドナイト MHWK4ZA/A【秋葉】保証期間1ヶ月", "AirPods Max 2", "ミッドナイト"],
  ["Apple AirPods Max 2 スターライト MHWL4ZA/A [中古] イオシス", "AirPods Max 2", "スターライト"],
  ["【中古】Apple AirPods Max（2024/USB-C） パープル MWW83ZA/A【新宿】保証期間1ヶ月", "AirPods Max (USB-C)", "パープル"],
  ["【中古】Apple(アップル) AirPods Max MWW73ZA／A オレンジ 【377-ud】", "AirPods Max (USB-C)", "オレンジ"],
  ["【中古】Apple AirPods Max（2020/Lightning） スペースグレイ MGYH3J/A【秋葉】保証期間1ヶ月", "AirPods Max (Lightning)", "スペースグレイ"],
  ["Apple AirPods Max スカイブルー MGYL3J/A [中古] イオシス", "AirPods Max (Lightning)", "スカイブルー"],
];

for (const [title, expectedModel, expectedColor] of POSITIVE_CASES) {
  check(`positive: ${title}`, () => {
    const m = canonicalAirpodsModel(title);
    assert.equal(m, expectedModel);
    assert.equal(airpodsColorOf(title, m!), expectedColor);
  });
}

// 3. 手書き除外エッジケース（片耳・充電ケース単品・欠品・付属品・社外品・海外版・第1世代・曖昧/矛盾）
const EXCLUDE_CASES: [string, string][] = [
  // 片耳のみ
  ["片耳表記", "【中古】Apple AirPods Pro 第2世代（2023/USB-C） 片耳 MTJV3J/A"],
  ["左耳のみ", "【中古】Apple AirPods Pro 3 左耳のみ MFHP4J/A"],
  ["右耳のみ", "【中古】Apple AirPods Pro 第2世代（2023/USB-C） 右耳のみ"],
  ["(L)表記", "【中古】Apple AirPods 4 (L) MXP63J/A"],
  ["(R)表記", "【中古】Apple AirPods 4 (R) MXP63J/A"],
  ["【左】表記", "【中古】Apple AirPods Pro 3 【左】 MFHP4J/A"],
  ["【右】表記", "【中古】Apple AirPods Pro 3 【右】 MFHP4J/A"],
  ["Lのみ", "【中古】Apple AirPods Pro 第2世代（2023/USB-C） Lのみ"],
  ["R単体", "【中古】Apple AirPods 4 アクティブノイズキャンセリング搭載モデル R単体"],
  ["左側", "【中古】Apple AirPods（第3世代） 左側のみ MME73J/A"],
  ["右イヤホン", "【中古】Apple AirPods Pro 2 USB-C 右イヤホン"],
  ["イヤホンのみ", "【中古】Apple AirPods Pro 3 イヤホンのみ"],
  ["本体のみ（ケースなし）", "【中古】Apple AirPods Pro 2 USB-C 本体のみ"],
  ["英語Left Earbud", "Apple AirPods Pro 2 USB-C Left Earbud MTJV3J/A"],
  ["英語Right Only", "Apple AirPods 4 Right Only MXP63J/A"],
  ["英語Single Earbud", "Apple AirPods Pro 3 Single Earbud"],
  // 充電ケース単品・ケース欠品
  ["充電ケースのみ A2190", "【中古】Apple AirPods Pro 第1世代（2019） 充電ケースのみ A2190【柏】保証期間1ヶ月"],
  ["MagSafe充電ケースのみ A2566", "【中古】Apple AirPods（第3世代） MagSafe充電ケースのみ A2566【福岡天神】保証期間1ヶ月"],
  ["充電ケース単体", "【中古】Apple AirPods Pro 第2世代（2023/USB-C） 充電ケース単体"],
  ["ケース単品", "【中古】Apple AirPods 4 ケース単品"],
  ["充電ケースなし", "【中古】Apple AirPods Pro 3 充電ケースなし MFHP4J/A"],
  ["ケース欠品", "Apple 【充電ケース欠品】AirPods Pro2 MTJV3J/A [中古] イオシス"],
  ["Smart Caseのみ", "【中古】Apple AirPods Max 2 Smart Caseのみ"],
  ["Smart Case欠品", "【中古】Apple AirPods Max (USB-C) Smart Case欠品 MWW43ZA/A"],
  ["英語Case Only", "Apple AirPods Pro 2 USB-C Charging Case Only"],
  ["ケースA番号 A2968", "【中古】Apple AirPods Pro 第2世代（2023/USB-C） A2968"],
  ["ケースA番号 A2700", "【中古】Apple AirPods Pro 第2世代（2022/Lightning） A2700"],
  ["ケースA番号 A3122", "【中古】Apple AirPods Pro 3 A3122"],
  ["ケースA番号 A3059", "【中古】Apple AirPods 4 ANC A3059"],
  ["ケースA番号 A3530", "【中古】Apple AirPods 5 A3530"],
  ["ケースA番号 A1602", "【中古】Apple AirPods（第2世代） A1602"],
  // 欠品・付属品・社外品・不良・海外版
  ["イヤーチップ欠品", "Apple 【イヤーチップ欠品】AirPods Pro3 MFHP4J/A [中古] 【当社1ヶ月間保証】 イオシス"],
  ["iFace保護ケース", "【中古】iFace AirPods5用保護ケース【府中ル・シーニュ】保証期間1週間"],
  ["SpinFitイヤーチップ", "【未使用】SpinFit AuraFine AirPods Pro 3用イヤーチップ XSサイズ 1ペア"],
  ["対応カバー", "AirPods Pro 2対応カバー シリコン クリア"],
  ["イヤークッション", "【中古】Apple AirPods Max イヤーパッド クッション"],
  ["充電ケーブル", "Apple AirPods Pro 2 充電ケーブル USB-C"],
  ["電源アダプタ", "Apple Apple 20W USB-C 電源アダプタ MWVV3AM/A [未使用] イオシス"],
  ["ジャンク", "【中古】Apple AirPods Pro 3 MFHP4J/A ジャンク"],
  ["海外版", "【中古】Apple AirPods 4 アクティブノイズキャンセリング搭載モデル （海外版）【OSU301】保証期間1ヶ月"],
  // 対象外・曖昧・矛盾
  ["AirPods 第1世代", "【中古】Apple AirPods（第1世代） MMEF2J/A【OSU301】保証期間1ヶ月"],
  ["Pro 2 端子・部品番号とも不明", "【中古】Apple AirPods Pro 第2世代【新宿】保証期間1ヶ月"],
  ["Max 世代・端子・部品番号とも不明", "【中古】Apple AirPods Max シルバー【新宿】保証期間1ヶ月"],
  ["名前と部品番号の食い違い", "【中古】Apple AirPods Pro 第2世代（2023/USB-C） MQD83J/A"],
  ["Max 2名前とMax1部品番号の食い違い", "【中古】Apple AirPods Max 2 MWW43ZA/A"],
];

for (const [reason, title] of EXCLUDE_CASES) {
  check(`exclude (${reason}): ${title}`, () => {
    assert.equal(canonicalAirpodsModel(title), null);
  });
}

// 4. 楽天ショップ実商品名サンプル（全629ユニーク件）の回帰テスト
const fixturePath = path.resolve(process.cwd(), "scripts/fixtures/rakuten-airpods-titles.json");
const fixture: Record<string, string[]> = JSON.parse(fs.readFileSync(fixturePath, "utf8"));

check("fixture: janpara / pc-good / akiba-u-shop normalize cleanly with 0 leaks", () => {
  const expectedAccepted: Record<string, number> = {
    janpara: 558,
    "pc-good": 38,
    "akiba-u-shop": 5,
    "geo-mobile": 0,
  };
  const leakedRe = /片耳|左耳|右耳|充電ケースのみ|ケースのみ|欠品|保護ケース|イヤーチップ|海外版|AirPods（第1世代）|MMEF2J|電源アダプタ|A2190|A2566/;
  const seenModels = new Set<string>();

  for (const [shopCode, titles] of Object.entries(fixture)) {
    const shop = RAKUTEN_SHOPS[shopCode];
    assert.ok(shop, `RAKUTEN_SHOPS[${shopCode}] exists`);
    let accepted = 0;
    for (const title of titles) {
      const row = shop.normalize(mkItem(shopCode, title));
      if (row) {
        accepted++;
        seenModels.add(row.modelName);
        assert.ok(isAirpods(row.modelName), `non-AirPods row from ${shopCode}: ${row.modelName}`);
        assert.equal(row.manufacturer, "Apple");
        assert.equal(row.storage, 0);
        assert.equal(row.batteryHealth, null);
        assert.equal(row.networkStatus, null);
        assert.equal(row.simUnlocked, false);
        assert.equal(row.carrier, null);
        assert.ok(!leakedRe.test(title), `leaked excluded title: ${title}`);
        if (AIRPODS_INFO[row.modelName].family === "Max") {
          assert.notEqual(row.color, "-", `Max should have color: ${title}`);
        } else {
          assert.equal(row.color, "-", `non-Max should have color "-": ${title}`);
        }
      }
    }
    assert.equal(accepted, expectedAccepted[shopCode], `${shopCode} accepted count`);
  }
  // 全13機種が実在庫サンプルに1件以上存在することを確認
  assert.equal(seenModels.size, AIRPODS_MODELS.length, "all 13 models covered in fixture");
});

// 5. 他店（ゲオモバイル等）へ AirPods が流れても iPhone パーサーに誤読されないこと
check("other shops (geo-mobile) safely drop AirPods titles", () => {
  assert.equal(
    RAKUTEN_SHOPS["geo-mobile"].normalize(mkItem("geo-mobile", "【中古】【安心保証】 Apple AirPods Pro 3 MFHP4J/A")),
    null,
  );
  // ランクS判定（未使用）の確認
  const janUnused = RAKUTEN_SHOPS.janpara.normalize(mkItem("janpara", "【未使用】Apple AirPods Pro 3 MFHP4J/A【仙台イービーンズ】保証期間1ヶ月", null));
  assert.equal(janUnused?.conditionRank, "S");
  const iosysUnused = RAKUTEN_SHOPS["pc-good"].normalize(mkItem("pc-good", "Apple AirPods5 MKFW4J/A【2026年モデル】 [未使用] 【当社1ヶ月間保証】 イオシス", null));
  assert.equal(iosysUnused?.conditionRank, "S");
});

// 6. 機種照合（matchesModel）
check("matchesModel distinguishes all AirPods variants strictly", () => {
  assert.equal(matchesModel("AirPods 4", "AirPods 4"), true);
  assert.equal(matchesModel("AirPods 4", "AirPods 4 (ANC)"), false);
  assert.equal(matchesModel("AirPods 4 (ANC)", "AirPods 4"), false);
  assert.equal(matchesModel("AirPods 5", "AirPods 5"), true);
  assert.equal(matchesModel("AirPods 5", "AirPods 5 (ワイヤレス充電ケース)"), false);
  assert.equal(matchesModel("AirPods Pro 2 (USB-C)", "AirPods Pro 2 (Lightning)"), false);
  assert.equal(matchesModel("AirPods Max 2", "AirPods Max (USB-C)"), false);
  assert.equal(matchesModel("AirPods Pro", "AirPods Pro 3"), true);
  assert.equal(matchesModel("AirPods Pro", "AirPods Pro 2 (USB-C)"), true);
  assert.equal(matchesModel("AirPods Pro", "AirPods 4"), false);
  assert.equal(matchesModel("AirPods", "AirPods Max 2"), true);
  assert.equal(matchesModel("AirPods", "iPhone 16"), false);
  assert.equal(matchesModel("iPhone 16", "AirPods Pro 3"), false);
});

// 7. storage=0 での表示・要約・FAQ に「0GB」が出ないこと
check("display helpers produce no 0GB for storage=0 AirPods", () => {
  assert.equal(storageLabel(0, "AirPods Pro 3"), "");
  assert.equal(medianLabel(0, "AirPods Pro 3"), "相場");
  assert.equal(shortModelName("AirPods Pro 2 (USB-C)"), "Pro 2 USB-C");

  const sampleDevice: Device = {
    id: "1",
    manufacturer: "Apple",
    modelName: "AirPods Pro 3",
    storage: 0,
    color: "-",
    conditionRank: "A",
    batteryHealth: null,
    networkStatus: null,
    simUnlocked: false,
    carrier: null,
    shopName: "じゃんぱら（楽天市場店）",
    price: 32800,
    url: "https://item.rakuten.co.jp/janpara/1/",
    isSoldOut: false,
  };
  assert.equal(specLine(sampleDevice, true), "AirPods Pro 3");
  assert.equal(specLine(sampleDevice, false), "AirPods Pro 3");

  const maxDevice: Device = { ...sampleDevice, modelName: "AirPods Max 2", color: "ミッドナイト" };
  assert.equal(specLine(maxDevice, true), "AirPods Max 2・ミッドナイト");
  assert.equal(specLine(maxDevice, false), "ミッドナイト");

  const desc = modelDescription("AirPods Pro 3", {
    minPrice: 29800,
    medianPrice: 34800,
    medianStorage: 0,
    count: 100,
    shopCount: 2,
    byShop: [{ key: "じゃんぱら（楽天市場店）", minPrice: 29800, count: 90 }],
    byStorage: [{ key: "0", minPrice: 29800, count: 100 }],
  });
  assert.ok(!desc.includes("0GB"), `desc contains 0GB: ${desc}`);
  assert.ok(desc.includes("本体セットのみ"));

  const faqs = buildFaq({
    model: "AirPods Pro 3",
    isIphone: false,
    isAirpods: true,
    minPrice: 29800,
    medianPrice: 34800,
    medianStorage: 0,
    cheapestNote: "ランクB",
    goodMin: 29800,
    count: 100,
    shopCount: 2,
    updatedText: "12/3 12:00",
    byShop: [{ key: "じゃんぱら（楽天市場店）", minPrice: 29800, count: 90 }],
    supportAnswer: null,
  });
  for (const f of faqs) {
    assert.ok(!f.a.includes("0GB"), `faq contains 0GB: ${f.a}`);
    assert.ok(!f.a.includes("赤ロム"), `faq contains 赤ロム: ${f.a}`);
  }

  const summary = hubSummary(
    "AirPods",
    ["AirPods Pro 3"],
    new Map([["AirPods Pro 3", { medianPrice: 34800, medianStorage: 0, minPrice: 29800, count: 100 }]]),
    3,
  );
  assert.ok(summary && !summary.includes("0GB") && !summary.includes("容量"), `summary: ${summary}`);
});

console.log(`ALL ${passed} AirPods tests passed.`);
