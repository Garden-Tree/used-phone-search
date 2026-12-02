# 計測（GA4 / Search Console）

確認スケジュールと判断基準は `STATE.md` の確認台帳で管理する。このファイルには計測設定と指標の見方をまとめる。

## 計測設定

- **GA4**: プロパティ `556047315`（used 専用）、測定 ID `G-YV3ZR0N6B1`（ワークフローの `NEXT_PUBLIC_GA_ID`）。自宅 IP を内部トラフィックとして除外している（値は `docs/private.local.md`）。IP が変わったらタグ設定の内部トラフィック定義を更新する。
- ブログ本体のプロパティとは完全に分ける。Google タグ設定で「ウェブサイトで検出された Google タグを使用」は選ばない（ブログとデータが混ざるため）。
- **Search Console**: URL プレフィックス `https://used.gadelog.com/`（HTML タグで所有権確認済み）、sitemap 送信済み。
- **構造化データ**: 機種ページは `Product`（`AggregateOffer`）＋ `BreadcrumbList`、比較ページは `BreadcrumbList`。
- **Clarity**: 本番環境のみ・`lazyOnload` で読み込み（ID は `docs/private.local.md`）。
- **死活監視**: `/health.json`（ビルドごとに出力）＋ サーバー cron（詳細は `docs/operations.md`）。

## Search Console の見方

- **順位よりも CTR を重視する**。検索クエリに含まれる語をタイトルへ自然に入れる。
- **効果判定は最低2週間待つ。7日間で200表示未満のクエリは判定対象外**。
- 検索結果の一行だけで疑問が解決するクエリはクリックされにくい。

## ショップへのクリック計測（`shop_click`）

- `app/components/ShopClickTracker.tsx` が商品カードの `data-*` 属性を送信する: `shop_name`、`model_name`、`storage`、`condition_rank`、`price`、`link_type`（`rakuten`／`a8`／`vc`／`moshimo`／`amazon`／`direct`）、`placement`（配置枠: `good_pick`・`warranty_pick`・`first_*` など、リンク近くの `data-placement`）。
- 買取リンクは `shop_name` の末尾に「（買取）」、回線リンクは「（回線）」が付く。
- **判定は28日間の「クリックしたユーザー数」で行う**（少数の連打で週次クリック数が倍増・半減するため）。
- **A8 管理画面のクリック数はユーザー数として使わない**（クローラーによるクリックが多いため）。CVR は GA4 の `shop_click` を分母にして算出する。
- 楽天のアフィリエイト ID はブログと共通のため、楽天管理画面側ではサイト別の切り分けができない。

## AI 検索からの流入確認（毎週月曜）

回答できるページがない質問があれば、セクションやページを追加する。記録先は `ideas/YYYY-MM-DD.md`。

| 確認先 | 記録項目 |
| --- | --- |
| GSC「検索の生成 AI 機能のパフォーマンス」 | 合計表示回数・上位10ページ |
| GSC 検索結果（28日間・500行） | 会話形式・比較・価格推移・ショップ・予算に関するクエリ（下記 JS で抽出） |
| Bing「AI Performance」 | 引用回数・grounding query・引用ページ |
| GA4 ランディングページ × チャネル「AI Assistant」 | 流入ページと `shop_click` |
| ChatGPT 一時チャット（`chatgpt.com/?temporary-chat=true`・未ログイン） | 下記の確認クエリで引用されるか、競合サイト、引用元データ |

確認クエリ:
①iPad 第9世代の中古相場とどこが安いか ②MacBook Air M4 中古の相場と最安値 ③iPhone 中古 相場 一覧 ④iPhone 16 中古 価格 ⑤iPad Air 第5世代 中古 ⑥2万円以下のおすすめ中古スマホ ⑦5万円以下の中古iPhone ⑧Galaxy S24 Ultra 中古相場 ⑨Galaxy S25 Ultra 中古相場 ⑩iPad Pro 11 M4 中古 ⑪iPad Air M4 と Pro M4 中古ならどっち ⑫Apple Watch 中古ならどれ ⑬iPhone 15 Pro 中古相場 ⑭iPhone 18 Pro Max 中古最安値

- AI の引用結果は実行ごとにぶれるため、引用されなかったクエリは新しい一時チャットで再実行し、2回連続で出なかったものだけ対応候補にする。

GSC の表示件数を 500 にしてブラウザのコンソールで実行する抽出用 JS:
```js
const rows=[...document.querySelectorAll('table tbody tr')].map(r=>[...r.querySelectorAll('td')].map(t=>t.innerText.trim()));
const re=/いつ|値下がり|下が|比較|vs|どっち|どれ|おすすめ|寿命|バッテリー|電池|買うべき|違い|予算|万円|推移|相場|どこ|買取|いくら|新品|一覧|コスパ|\?|？/i;
rows.filter(r=>re.test(r[0])).map(r=>r[0]+'|'+r[2]+'|'+r[4]).join('\n') // クエリ|表示回数|順位
```

判断基準: 同じクエリが2週連続で出ていて、答えるページがない（または20位より下）ならページやセクションを作成する。比較ペアは `lib/compare.ts`、購入先比較は `/iphone/where-to-buy`、値下がりは `/iphone/resale-value#last-30-days`、価格差の要因は `/iphone/price-factors` を参照。
