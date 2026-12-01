/**
 * X の返信先の候補を探す（読むだけ・api.fxtwitter.com の公開 API）。12/2〜 案A: Claude が候補と下書きを出し、返信はユーザーが手で
 *
 *   npx tsx scripts/x-reply-candidates.ts [--hours 12] [--accounts a,b,c]
 *
 * - fxtwitter の検索は使えない（503「X/Twitter search is unavailable」12/1）。代わりにガジェット系のアカウントの最新の投稿を読み、
 *   直近 N 時間の iPhone・中古・スマホの話題を表示数の多い順に並べる（「いま見られている投稿」への返信が効く・x-ops）
 * - 1アカウント1回だけ取る（間に 1.5 秒）。User-Agent は一般的な名前（個人の情報を送らない）
 */
const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const HOURS = Number(arg("--hours") ?? 12);
const ACCOUNTS = (arg("--accounts") ?? "iPhoneMania_jp,gori_me,ketaiwatch,itm_mobile,Hayaponlog,KazuCreative,Windroid7,sofmap_reuse,iosis_official,janpara_official").split(",");
const TOPIC = /iPhone|アイフォン|中古|スマホ|Pixel|Galaxy|iPad|MacBook|機種変|買い替え|値下げ|値上げ|セール/i;

type St = { url: string; text: string; created_timestamp: number; views?: number; likes?: number; replies?: number; author?: { screen_name: string } };

(async () => {
  const now = Date.now() / 1000;
  const rows: St[] = [];
  for (const a of ACCOUNTS) {
    try {
      const r = await fetch(`https://api.fxtwitter.com/2/profile/${a}/statuses`, { headers: { "User-Agent": "Mozilla/5.0 (reply-candidates)" } });
      const j = await r.json() as { code: number; results?: St[] };
      if (j.code !== 200 || !j.results) { console.error(`${a}: ${j.code}`); continue; }
      for (const s of j.results) if (now - s.created_timestamp < HOURS * 3600 && TOPIC.test(s.text)) rows.push(s);
    } catch (e) { console.error(`${a}: ${e}`); }
    await new Promise((r) => setTimeout(r, 1500));
  }
  rows.sort((x, y) => (y.views ?? 0) - (x.views ?? 0));
  for (const s of rows.slice(0, 15)) {
    const h = ((now - s.created_timestamp) / 3600).toFixed(1);
    console.log(`[${s.views ?? "?"}表示・♥${s.likes ?? 0}・返信${s.replies ?? 0}・${h}時間前] @${s.author?.screen_name}\n  ${s.text.replace(/\s+/g, " ").slice(0, 120)}\n  ${s.url}`);
  }
  if (!rows.length) console.log(`直近 ${HOURS} 時間に話題の投稿なし`);
})();

export {};
