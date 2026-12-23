import { cache } from "react";
import prisma from "@/lib/prisma";
import { BUYBACK_PROGRAMS } from "@/lib/buyback";

/**
 * 店の買取価格（表 BuybackPrice・scraper/buyback_scraper.py・週1回）を画面で使う形にする（2026-10-28〜）。
 * 比べるのは店ごとの「きれいな状態」（ネットオフ 美品 a・にこスマ 良品 A・モバステ 中古の上限）。未開封は別に持つ。
 * 表は iPhone × 容量 × 店の区分で約1,400行と小さいので、機種ごと・一覧ごとに必要な行だけ取る（在庫の表ではない）
 *
 * 更新が止まった店は比べない（2026-12-23〜）: 取得を断られた店は前回の値が表に残るので、BUYBACK_FRESH_DAYS 日より古い店は
 * 画面から外す（モバステは 10/28 の値のまま8週間「最高値」に出ていた）。取得が戻れば自動で並ぶ。
 * 店名・店数・日付は freshBuybackShops() から作り、ページに直接書かない
 */
export const BUYBACK_FRESH_DAYS = 14;

export type BuybackShop = {
  name: string;
  /** 比べる区分（きれいな状態）と、その表記 */
  good: string;
  goodLabel: string;
  unopened: string;
  /** リンク先。A8 があれば A8（店のトップ。機種のページへの直リンクは A8 の決まりが分からないので使わない）、なければ価格が載っているページ */
  a8Href: string | null;
  /** 出典の表記とリンク（価格が載っているページ） */
  source: { label: string; url: string };
};

const netoffA8 = BUYBACK_PROGRAMS.find((p) => p.name === "ネットオフ")?.href ?? null;
const mobasteA8 = BUYBACK_PROGRAMS.find((p) => p.name === "モバステ")?.href ?? null;

export const BUYBACK_SHOPS: BuybackShop[] = [
  { name: "ネットオフ", good: "a", goodLabel: "美品", unopened: "s", a8Href: netoffA8, source: { label: "ネットオフ", url: "https://www.netoff.co.jp/mobilebuy/smartphone/iphone/" } },
  { name: "にこスマ", good: "A", goodLabel: "良品", unopened: "", a8Href: null, source: { label: "にこスマ買取", url: "https://www.nicosuma.com/sell" } },
  { name: "モバステ", good: "used_max", goodLabel: "中古の上限", unopened: "unopened", a8Href: mobasteA8, source: { label: "モバステ（パステック）", url: "https://pastec.net/iphone" } },
];

export type BuybackCell = { shop: string; price: number; label: string; href: string; linkType: "a8" | "direct" };
export type BuybackStorageRow = { storage: number; cells: BuybackCell[]; best: BuybackCell | null };

const cellOf = (shop: BuybackShop, price: number, url: string): BuybackCell => ({
  shop: shop.name, price, label: shop.goodLabel, href: shop.a8Href ?? url, linkType: shop.a8Href ? "a8" : "direct",
});

/** 店ごとの最終更新（表に無い店は入らない） */
export const buybackUpdatedAt = cache(async (): Promise<Map<string, Date>> => {
  const g = await prisma.buybackPrice.groupBy({ by: ["shopName"], _max: { updatedAt: true } });
  return new Map(g.flatMap((x) => (x._max.updatedAt ? [[x.shopName, x._max.updatedAt] as const] : [])));
});

/** 比べる店（BUYBACK_FRESH_DAYS 日以内に更新できた店だけ・BUYBACK_SHOPS の順）と、そのうちいちばん古い更新日 */
export const freshBuybackShops = cache(async (): Promise<{ shops: BuybackShop[]; asOf: Date | null }> => {
  const at = await buybackUpdatedAt();
  const limit = Date.now() - BUYBACK_FRESH_DAYS * 24 * 3600 * 1000;
  const shops = BUYBACK_SHOPS.filter((s) => (at.get(s.name)?.getTime() ?? 0) >= limit);
  const times = shops.map((s) => at.get(s.name)!.getTime());
  return { shops, asOf: times.length ? new Date(Math.min(...times)) : null };
});

/** 「2店で」。1店以下なら「店ごとに」 */
export const buybackCountText = (n: number) => (n >= 2 ? `${n}店で` : "店ごとに");

const goodWhere = (shops: BuybackShop[]) => shops.map((s) => ({ shopName: s.name, grade: s.good }));

/** 1機種の容量ごとの買取価格（きれいな状態・店ごと）。データがなければ [] */
export const getModelBuyback = cache(async (model: string): Promise<BuybackStorageRow[]> => {
  const { shops } = await freshBuybackShops();
  const rows = await prisma.buybackPrice.findMany({
    where: { model, OR: goodWhere(shops) },
    select: { storage: true, shopName: true, price: true, url: true },
  });
  return toStorageRows(rows);
});

function toStorageRows(rows: { storage: number; shopName: string; price: number; url: string }[]): BuybackStorageRow[] {
  const storages = [...new Set(rows.map((r) => r.storage))].sort((a, b) => a - b);
  return storages.map((storage) => {
    const cells = BUYBACK_SHOPS.flatMap((shop) => {
      const r = rows.find((x) => x.storage === storage && x.shopName === shop.name);
      return r ? [cellOf(shop, r.price, r.url)] : [];
    });
    const best = [...cells].sort((a, b) => b.price - a.price)[0] ?? null;
    return { storage, cells, best };
  });
}

export type BuybackModelRow = { model: string; storage: number; cells: BuybackCell[]; best: BuybackCell | null; storages: number };

/**
 * 一覧（/iphone/kaitori）: 機種ごとに1行。容量は「載っている店がいちばん多い容量」（同じなら小さい方）。
 * models の順に返す（買取のデータがない機種は出さない）
 */
export const getBuybackList = cache(async (models: string[]): Promise<{ rows: BuybackModelRow[]; updated: Date | null }> => {
  const { shops, asOf } = await freshBuybackShops();
  const rows = await prisma.buybackPrice.findMany({
    where: { model: { in: models }, OR: goodWhere(shops) },
    select: { model: true, storage: true, shopName: true, price: true, url: true },
  });
  const out: BuybackModelRow[] = [];
  for (const model of models) {
    const byStorage = toStorageRows(rows.filter((r) => r.model === model));
    if (byStorage.length === 0) continue;
    const pick = [...byStorage].sort((a, b) => b.cells.length - a.cells.length || a.storage - b.storage)[0];
    out.push({ model, storage: pick.storage, cells: pick.cells, best: pick.best, storages: byStorage.length });
  }
  return { rows: out, updated: asOf };
});
