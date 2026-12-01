/**
 * X で「中古スマホを探している個人」の投稿を探す（読むだけ・Yahoo!リアルタイム検索の公開ページ）。12/2〜 案A: 返信はユーザーが手で
 *
 *   npx tsx scripts/x-people-candidates.ts [--hours 24]
 *
 * - fxtwitter の検索は使えない（503）ので、Yahoo!リアルタイム検索（search.yahoo.co.jp/realtime）の __NEXT_DATA__ を読む
 * - クエリは数本だけ・間に 2 秒（負荷をかけない）。リンクつき・返信・店や業者らしい名前・買取の話は外す
 * - 返信しない人（x-ops）: すでに買った・アドバイスを求めていない・業者／アフィリエイト。最後は人が読んで選ぶ
 */
const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const HOURS = Number(arg("--hours") ?? 24);
const QUERIES = ["中古iPhone", "中古スマホ", "iPhone 買い替え", "機種変 iPhone", "中古iPad", "中古 Pixel", "じゃんぱら", "イオシス"];
// 迷っている・探している・困っている投稿だけ（2語の検索は結果が少なすぎるので、広く取ってから絞る）
const WANT = /迷|悩|どれ|どっち|おすすめ|オススメ|買おう|買いたい|欲しい|ほしい|探し|検討|替えよう|変えよう|機種変しよう|追えん|分からん|わからない|教えて/;
const SHOP = /公式|ショップ|買取|モバイル店|販売|店$|store|shop|official|楽天|Amazon|PR|アフィ/i;
const NOT = /買取|査定|売った|売りました|プレゼント|キャンペーン|抽選|フォロー.*RT/;

type E = { id: string; url: string; displayText: string; createdAt: number; replyCount: number; likesCount: number; screenName: string; name: string; urls: unknown[]; inReplyTo: string };

(async () => {
  const now = Date.now() / 1000;
  const seen = new Map<string, E & { q: string }>();
  for (const q of QUERIES) {
    try {
      const r = await fetch(`https://search.yahoo.co.jp/realtime/search?p=${encodeURIComponent(q)}&ei=UTF-8`, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" } });
      const html = await r.text();
      const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
      const entries: E[] = m ? JSON.parse(m[1]).props?.pageProps?.pageData?.timeline?.entry ?? [] : [];
      for (const e of entries) {
        const text = e.displayText.replace(/\t(START|END)\t/g, "");
        if (now - e.createdAt > HOURS * 3600 || !WANT.test(text) || e.screenName === "used_gadelog" || e.urls?.length || e.inReplyTo || SHOP.test(e.name) || SHOP.test(e.screenName) || /じゃんぱら|イオシス|ゲオ|janpara|iosys/i.test(e.name + " " + e.screenName) || /欲しい人いない|譲ります|出品/.test(text) || NOT.test(text)) continue;
        if (!seen.has(e.id)) seen.set(e.id, { ...e, displayText: text, q });
      }
    } catch (err) { console.error(`${q}: ${err}`); }
    await new Promise((r) => setTimeout(r, 2000));
  }
  const rows = [...seen.values()].sort((a, b) => b.createdAt - a.createdAt);
  for (const e of rows.slice(0, 20)) {
    const h = ((now - e.createdAt) / 3600).toFixed(1);
    console.log(`[${h}時間前・♥${e.likesCount}・返信${e.replyCount}・「${e.q}」] ${e.name} @${e.screenName}\n  ${e.displayText.replace(/\s+/g, " ").slice(0, 140)}\n  https://x.com/${e.screenName}/status/${e.id}`);
  }
  if (!rows.length) console.log(`直近 ${HOURS} 時間に候補なし`);
})();

export {};
