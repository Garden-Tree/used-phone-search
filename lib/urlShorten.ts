import { Prisma } from "@prisma/client";
import { RAKUTEN_SHOPS } from "@/lib/rakutenShops";

/**
 * 検索用 JSON を書き出すときの、DB から読む url の短縮（Neon の転送量。url の列だけで 76,000 行 約 7.5MB。12/1）。
 * 長い共通の頭（と楽天アフィリエイトの末尾）を SQL で取り除いて読み、JS で元の url に組み立て直す。
 * 組み立てた url は DB の値と1文字も変わらない（SQL は頭・末尾が完全に一致したときだけ短くする。どれにも当たらない url はそのまま読む）。
 * この表は短縮の効きを決めるだけで、足りなくても url は正しい（正しさは表の網羅に依存しない）。
 * 頭・末尾は DB の実際の url（12/1）から調べた。楽天市場店の url は `https://item.rakuten.co.jp/<店>/<商品>/?rafcid=…` で、末尾は全店で同じ
 */
const RAKUTEN_HEAD = "https://item.rakuten.co.jp/";
// 楽天の末尾（/?rafcid=…）は楽天アプリの ID を含むので、リポジトリ（公開）に書かない。書き出しのはじめに DB からいちばん多い末尾を1回読む（rakutenTail）
let rakutenTail = "";

// 楽天の店ごとの頭（`https://item.rakuten.co.jp/<店>/`。店名コード・12/5）。店の一覧は lib/rakutenShops.ts のキー（取り込む店と同じ）から作る。
// 1行あたり「<店>/」の文字数（6〜13文字）だけ読む量が減る。店の頭に当たらない楽天の url（一覧にない店）は今までの楽天の頭の規則で短くなる
const RAKUTEN_SHOP_HEADS = Object.keys(RAKUTEN_SHOPS).map((code) => `${RAKUTEN_HEAD}${code}/`);

type Rule = { head: string; tail: string };
// 先に書いたものが優先（コード = 添字 + 1。0 は短縮なし）。頭が同じなら末尾ありを先に。末尾が空の規則は「末尾なし」と同じ（害はない）。
// 長い頭（店ごと）を短い頭（楽天共通）より先に。コードは同じ書き出しの中で SQL と expandUrl が同じ表から決めるだけで、保存はしない（並びを変えても互換の心配はない）。
// 多い組み合わせ（店ごと＋末尾あり）を前に置き、コードを1桁に収める（pc は文字で届くので2桁は1バイト多い）
const rules = (): Rule[] => [
  ...RAKUTEN_SHOP_HEADS.map((head) => ({ head, tail: rakutenTail })),
  { head: RAKUTEN_HEAD, tail: rakutenTail },
  ...RAKUTEN_SHOP_HEADS.map((head) => ({ head, tail: "" })),
  { head: RAKUTEN_HEAD, tail: "" },
  { head: "https://store.shopping.yahoo.co.jp/", tail: "" },
  { head: "https://www.nicosuma.com/products/", tail: "" },
  { head: "https://ec.emcom.site/products/", tail: "" },
  { head: "https://www.amazon.co.jp/dp/", tail: "" },
];

let tailPromise: Promise<void> | null = null;
/** 楽天の url のいちばん多い末尾を DB から1回だけ読む（1行だけ返る集計）。読めなければ末尾なしで短くする（url は正しいまま） */
export function loadRakutenTail(read: (q: Prisma.Sql) => Promise<{ t: string | null }[]>): Promise<void> {
  tailPromise ??= read(Prisma.sql`
    SELECT substring(url from '/[?]rafcid=[^/]*$') AS t FROM "DeviceInventory"
    WHERE left(url, ${RAKUTEN_HEAD.length}::int) = ${RAKUTEN_HEAD}::text
    GROUP BY 1 ORDER BY count(*) DESC LIMIT 1`)
    .then((r) => { rakutenTail = r[0]?.t ?? ""; })
    .catch(() => { tailPromise = null; });
  return tailPromise;
}

// SQL の長さは文字数（length）。LIKE は _ % が記号になるので使わず、left / right の完全一致で見る
function matchSql(r: Rule): Prisma.Sql {
  const headOk = Prisma.sql`left(url, ${r.head.length}::int) = ${r.head}::text`;
  if (!r.tail) return headOk;
  return Prisma.sql`${headOk} AND length(url) >= ${r.head.length + r.tail.length}::int AND right(url, ${r.tail.length}::int) = ${r.tail}::text`;
}

/** 短縮コード（pc）と短くした url（u）を返す SELECT の式。`url AS u` の代わりに使う（loadRakutenTail のあとで呼ぶ） */
export const shortUrlColumns = (RULES = rules()): Prisma.Sql => Prisma.sql`
  CASE ${Prisma.join(RULES.map((r, i) => Prisma.sql`WHEN ${matchSql(r)} THEN ${i + 1}::int`), " ")} ELSE 0 END AS pc,
  CASE ${Prisma.join(
    RULES.map((r) => Prisma.sql`WHEN ${matchSql(r)} THEN substr(url, ${r.head.length + 1}::int, length(url) - ${r.head.length + r.tail.length}::int)`),
    " ",
  )} ELSE url END AS u`;

/** shortUrlColumns の SQL と同じ規則を JS で当てる（テスト用。SQL と同じく最初に当たった規則で、頭・末尾が完全に一致したときだけ短くする） */
export function shortenUrl(url: string): { pc: number; u: string } {
  const RULES = rules();
  for (let i = 0; i < RULES.length; i++) {
    const { head, tail } = RULES[i];
    if (url.startsWith(head) && url.length >= head.length + tail.length && url.endsWith(tail)) {
      return { pc: i + 1, u: url.slice(head.length, url.length - tail.length) };
    }
  }
  return { pc: 0, u: url };
}

/** SQL で短くした url を元に戻す（pc = 0・表にないコードは u をそのまま返す） */
export function expandUrl(pc: number, u: string): string {
  const r = rules()[pc - 1];
  return r ? r.head + u + r.tail : u;
}
