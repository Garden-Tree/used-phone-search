import { Prisma } from "@prisma/client";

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

type Rule = { head: string; tail: string };
// 先に書いたものが優先（コード = 添字 + 1。0 は短縮なし）。頭が同じなら末尾ありを先に。末尾が空の規則は「末尾なし」と同じ（害はない）
const rules = (): Rule[] => [
  { head: RAKUTEN_HEAD, tail: rakutenTail },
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

/** SQL で短くした url を元に戻す */
export function expandUrl(pc: number, u: string): string {
  const r = rules()[pc - 1];
  return r ? r.head + u + r.tail : u;
}
