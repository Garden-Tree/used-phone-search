import type { Prisma } from "@prisma/client";
import { batteryOf, rankOf, type RakutenItem } from "@/lib/rakutenCommon";
import { canonicalSurfaceModel, parseSurfaceSpec } from "@/lib/surfaceCatalog";
import { RAKUTEN_JANPARA_SHOP } from "@/lib/rakutenJanpara";
import { RAKUTEN_SOFMAP_SHOP } from "@/lib/rakutenSofmap";
import { RAKUTEN_IOSYS_SHOP } from "@/lib/rakutenIosys";

/**
 * 楽天市場店の Microsoft Surface（Pro / Laptop / Laptop Go / Go。2026-12-02〜）。
 * じゃんぱら・ソフマップ・イオシスの商品1件を DeviceInventory の行にする（MacBook と同じく memoryGB＋storage を持つ）。
 * rakutenShops.ts の振り分けが、商品名に Surface を含むものをここへ回す。
 *
 * 商品名の例（scripts/fixtures/rakuten-surface-titles.json に実物のサンプル 830 件）:
 *   じゃんぱら   【中古】Microsoft Surface Pro8 【i5 1145G7 8G 256G】 8PR-00010【大須】保証期間1ヶ月【ランクC】
 *                【中古】Microsoft Surface Pro (第11世代/2024) LCDディスプレイ 【Snapdragon X Plus 16G 512G】 ZHY-00029 ブラック【ECセンター】保証期間1ヶ月【ランクA】
 *   ソフマップ   【中古】Microsoft(マイクロソフト) Surface Pro9 〔Core i7／16GB／SSD256GB〕 QIL-00062 フォレスト 【344-ud】
 *                【中古】Microsoft(マイクロソフト) Surface Laptop Copilot+ PC 〔Snapdragon X Plus／16GB／UFS1TB〕 EP2-31880 プラチナ 【251-ud】
 *   イオシス     Surface Pro8 8PX-00010 プラチナ【Core i7(3.0GHz)/16GB/512GB SSD/Win11Pro】 MICROSOFT 当社3ヶ月間保証 中古 イオシス
 *                中古パソコン Surface Laptop4 13.5インチ 5D1-00016 マットブラック【Core i7(3.0GHz)/16GB/256GB SSD/Win11Pro】 MICROSOFT 当社3ヶ月間保証 イオシス
 *
 * 機種・メモリ・ストレージのどれかが読めない、価格が0以下、対象外機種・付属品は null（行にしない）。
 * Surface は simUnlocked=false・carrier=null・networkStatus=null（Mac と同じ持ち方）。
 */

type Row = Prisma.DeviceInventoryCreateManyInput;

// Surface で実在庫に出るカタカナの色名（店舗名や「ディスプレイ」「ブラック」以外の一般語を拾わないようホワイトリストで抽出）
const COLOR_RE = /(?:マット\s*ブラック|コバルト\s*ブルー|アイス\s*ブルー|オーシャン\s*グリーン|ポピー\s*レッド|プラチナ|グラファイト|ブラック|サファイア|フォレスト|デューン|サンドストーン|バイオレット|セージ|ジェイド|シルバー|バーガンディ|ゴールド|ストーングレー)/;

function colorOf(title: string): string {
  const m = title.match(COLOR_RE);
  return m ? m[0].replace(/\s+/g, "") : "-";
}

function build(shopName: string, item: RakutenItem, conditionRank: string): Row | null {
  if (!item.url || !(item.price > 0)) return null;
  const modelName = canonicalSurfaceModel(item.name);
  if (modelName === null) return null;
  const { memoryGB, storageGB } = parseSurfaceSpec(item.name);
  if (memoryGB === null || storageGB === null) return null;
  return {
    manufacturer: "Microsoft",
    modelName,
    storage: storageGB,
    memoryGB,
    color: colorOf(item.name),
    conditionRank,
    batteryHealth: batteryOf(item),
    networkStatus: null,
    simUnlocked: false,
    carrier: null,
    shopName,
    price: item.price,
    url: item.url,
    isSoldOut: false,
  };
}

/** じゃんぱら: 【中古】/【未使用】で始まる。ランクは名前の【ランクA】 */
export function normalizeJanparaSurface(item: RakutenItem): Row | null {
  const name = item.name;
  if (!/^【(?:中古|未使用)/.test(name)) return null;
  const rank = rankOf(name.match(/【ランク([A-Z])】/)?.[1], /^【未使用/.test(name));
  return build(RAKUTEN_JANPARA_SHOP, item, rank);
}

/** ソフマップ: 【中古】/【未使用】で始まる。ランクは fetch.php が送る item.rank */
export function normalizeSofmapSurface(item: RakutenItem): Row | null {
  const name = item.name;
  if (!/^【(?:中古|未使用)/.test(name)) return null;
  return build(RAKUTEN_SOFMAP_SHOP, item, rankOf(item.rank, /^【未使用/.test(name)));
}

/** イオシス: ランクは fetch.php が送る item.rank。未使用品の見分けは iPhone・Mac と同じ */
export function normalizeIosysSurface(item: RakutenItem): Row | null {
  const name = item.name;
  const unused = /^【未使用】|\s未使用\s+(?:【[^】]*】\s*)?イオシス/.test(name);
  return build(RAKUTEN_IOSYS_SHOP, item, rankOf(item.rank, unused));
}
