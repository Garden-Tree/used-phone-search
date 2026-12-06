import type { Prisma } from "@prisma/client";
import { rankOf, type RakutenItem } from "@/lib/rakutenCommon";
import { airpodsColorOf, canonicalAirpodsModel } from "@/lib/airpodsCatalog";
import { RAKUTEN_JANPARA_SHOP } from "@/lib/rakutenJanpara";
import { RAKUTEN_SOFMAP_SHOP } from "@/lib/rakutenSofmap";
import { RAKUTEN_IOSYS_SHOP } from "@/lib/rakutenIosys";

/**
 * 楽天市場店の Apple AirPods（2026-12-03〜）。
 * じゃんぱら・イオシス・ソフマップの商品1件を DeviceInventory の行にする（ゲオモバイルは 2026-12-03 調査で 0 件のため対象外）。
 * rakutenShops.ts の振り分けが、商品名に AirPods を含むものをここへ回す。
 *
 * 「左右＋充電ケースが揃った本体セット（または AirPods Max 本体）」だけを行にする（lib/airpodsCatalog.ts の canonicalAirpodsModel）。
 * 片耳のみ・充電ケース単品・欠品あり（イヤーチップ欠品等）・保護ケースやケーブル等の付属品・海外版・第1世代は null（行にしない）。
 *
 * DB スキーマは変更しない:
 *   manufacturer = "Apple", modelName = 正式機種名（"AirPods ..."）, storage = 0 統一,
 *   memoryGB = null, color = AirPods Max は色 / イヤホン型は "-",
 *   batteryHealth = null（AirPods は電池最大容量 % の表記がない）, networkStatus = null, simUnlocked = false, carrier = null。
 *
 * 商品名の例（scripts/fixtures/rakuten-airpods-titles.json に実物 629 ユニーク件）:
 *   じゃんぱら   【中古】Apple AirPods Pro 第2世代（2023/USB-C） MTJV3J/A【三宮駅前】保証期間1ヶ月【ランクB】
 *                【未使用】Apple AirPods Pro 3 MFHP4J/A【仙台イービーンズ】保証期間1ヶ月
 *   イオシス     Apple AirPods Pro3 MFHP4J/A [中古] 【当社1ヶ月間保証】 イオシス
 *                Apple AirPods Max (USB-C) パープル MWW83ZA/A [中古] 【当社1ヶ月間保証】 イオシス
 *   ソフマップ   【中古】Apple(アップル) AirPods Max MWW73ZA／A オレンジ 【377-ud】
 */

type Row = Prisma.DeviceInventoryCreateManyInput;

function build(shopName: string, item: RakutenItem, conditionRank: string): Row | null {
  if (!item.url || !(item.price > 0)) return null;
  const modelName = canonicalAirpodsModel(item.name);
  if (!modelName) return null;
  return {
    manufacturer: "Apple",
    modelName,
    storage: 0,
    color: airpodsColorOf(item.name, modelName),
    conditionRank,
    batteryHealth: null,
    networkStatus: null,
    simUnlocked: false,
    carrier: null,
    shopName,
    price: item.price,
    url: item.url,
    isSoldOut: false,
  };
}

/** じゃんぱら: 【中古】/【未使用】/【未開封】Apple で始まる純正品だけ（iFace・SpinFit 等の社外品は通さない）。ランクは名前の【ランクA】 */
export function normalizeJanparaAirpods(item: RakutenItem): Row | null {
  const name = item.name;
  if (!/^【(?:中古|未使用|未開封)】Apple\s/i.test(name)) return null;
  const unused = /^【(?:未使用|未開封)】/.test(name);
  const rank = rankOf(name.match(/【ランク([A-Z])】/)?.[1], unused);
  return build(RAKUTEN_JANPARA_SHOP, item, rank);
}

/** ソフマップ: 【中古】/【未使用】Apple で始まる純正品だけ。ランクは fetch.php が送る item.rank */
export function normalizeSofmapAirpods(item: RakutenItem): Row | null {
  const name = item.name;
  if (!/^【(?:中古|未使用)】Apple(?:\(アップル\))?\s/i.test(name)) return null;
  return build(RAKUTEN_SOFMAP_SHOP, item, rankOf(item.rank, /^【未使用/.test(name)));
}

/** イオシス: Apple で始まる純正品だけ。ランクは fetch.php が送る item.rank（[未使用]/[新品] は S） */
export function normalizeIosysAirpods(item: RakutenItem): Row | null {
  const name = item.name;
  if (!/^Apple\s/i.test(name)) return null;
  const unused = /^【未使用】|\s未使用\s+(?:【[^】]*】\s*)?イオシス|\[(?:未使用|新品)\]/.test(name);
  return build(RAKUTEN_IOSYS_SHOP, item, rankOf(item.rank, unused));
}
