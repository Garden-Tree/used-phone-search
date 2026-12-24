# 運用手順（インフラ・データ更新・障害対応）

## 全体構成

```
[シンレンタルサーバー cron 2:40/8:40/14:40/20:40] ~/rakuten-sync/fetch.php（約30分）
   楽天商品検索 API → 公開ディレクトリ配下の推測されにくいパスに <shopCode>.json.gz（config.php の output_dir）
   └→ 全店完了後、workflow_dispatch で GitHub Actions を起動
                                   ↓
[GitHub Actions scraper.yaml]  上記の起動がメイン（定期 0/6/12 UTC は予備・gate ジョブで制御）
 1. スクレイピング（にこスマ・エムモバ）→ Neon（ショップごとに洗い替え）
 2. 楽天 json.gz を取得（Secrets RAKUTEN_DATA_URL）→ scripts/ingest-rakuten.ts。Yahoo・Amazon も取り込み
 3. iPad 機種名正規化 → 公式店とモール店の名寄せ（link-duplicate-shops.ts）→ 価格推移記録 → check-health.ts
 4. next build（output: "export"）→ scripts/ci-deploy.sh deploy（wrangler pages deploy）
    ※ 2:40 の回（JST 2〜5時台）は 4 を飛ばす（12/6〜・Neon 転送量対策）。本番の更新は1日3回・10時／16時／22時ごろ
                                   ↓
              Cloudflare Pages（used.gadelog.com・プロジェクト used-phone-search）。全ページ静的・/health.json
                                   ↑
[シンレンタルサーバー cron 毎日10:00] ~/rakuten-sync/healthcheck.php → 異常時のみメール通知
```

- **サイトが更新されるのは Actions でビルド・デプロイされたときだけ**。配信時に DB へは接続しない。
- ローカル再現: `npx wrangler pages dev out --port 8790`（`public/_headers` も反映される。`*.pages.dev` は noindex）。
- Cloudflare Pages 無料プランの上限: デプロイ月500回・2万ファイル・1ファイル 25MiB（デプロイ前に `ci-deploy.sh` がチェックする）。
- 楽天 API の取得をシンレンタルサーバーで行う理由は、楽天アプリが IP 制限（許可 IP 方式）であり、GitHub Actions では IP を固定できないため。

## 技術構成

- Next.js 16（App Router・静的エクスポート）・React 19・Tailwind CSS 4・Prisma + Neon（`DeviceInventory`・`PriceSnapshot` 等）
- スクレイパーは Python 製。共通処理は `scraper/common.py` の `run_scraper`（安全チェック → DELETE → 一括 INSERT）。
- `/search` は静的1ページ構成。機種ごとの在庫 JSON（`lib/searchData.ts`）をブラウザ側で絞り込む（`lib/modelMatch.ts`）。
- 主要な `lib/` モジュール: `shops.ts`、`*Catalog.ts`、`modelInventory.ts`／`modelStats.ts`（DB 側集計）、`priceHistory.ts`、`affiliate.ts`、`rakutenShops.ts`／`yahooShops.ts`
- パース処理や照合ロジックを変更したら `npm run test:normalize` を実行する。

## 秘密情報の管理場所（値は記載しない・AI エージェントは扱わない）

| 用途 | 保管場所 |
| --- | --- |
| DB | GitHub Secrets `DATABASE_URL`・ローカル `.env`（**本番 DB**） |
| Gemini | `.env.local` の `GEMINI_API_KEY`（無料枠のため公開動画のみ送信・`scripts/gemini-video.ts`） |
| デプロイ | GitHub Secrets `CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID` |
| 楽天 JSON の出力先 | GitHub Secrets `RAKUTEN_DATA_URL`・`config.php` の `output_dir`（ディレクトリ名は Git に記載しない） |
| Yahoo! | GitHub Secrets `YAHOO_APP_ID`（未設定なら取り込みをスキップ） |
| Amazon | GitHub Secrets `AMAZON_CREDENTIAL_ID`・`_SECRET`・`AMAZON_PARTNER_TAG`、Variables `AMAZON_CREDENTIAL_VERSION`（既定 3.3） |
| ValueCommerce | GitHub Secrets `VC_SID`・`VC_PID`（未設定だともしも経由に戻る＝否認済み） |
| Actions 即時起動 | `config.php` の `github_dispatch_token`（期限 2027/10/05） |
| 楽天 API | `config.php`（値は `docs/private.local.md`） |
| GA4 | ワークフローの `NEXT_PUBLIC_GA_ID`（公開値） |
| DNS | シンドメイン（`used` CNAME → `used-phone-search.pages.dev`）。変更はユーザーが実施 |
| レンタルサーバー | シンレンタルサーバー（管理パネル `https://secure.wpx.ne.jp/`・詳細は `docs/private.local.md`） |

`config.php` は直接読まない・編集しない（構文確認が必要な場合は一度きりの cron で `php -l` を実行し、結果ファイルのみ確認する）。

## 定期処理

| スケジュール | 実行場所 | 処理内容 | ログ |
| --- | --- | --- | --- |
| 2:40/8:40/14:40/20:40 | サーバー cron | 楽天データ取得 → Actions 起動 | `~/rakuten-sync/fetch.log`（`saved:`・`dispatch: HTTP 204`） |
| 上記の直後（定期は予備） | GitHub Actions | 取得・取り込み・ビルド・デプロイ（2:40 の回は取り込みと監視だけ） | 失敗時は GitHub からメール通知 |
| UTC 0〜5時の回（日本9時台） | GitHub Actions | IndexNow 送信 | `IndexNow: HTTP 200` |
| 毎日 10:00 | サーバー cron | `healthcheck.php` | 異常時のみメール通知 |
| 毎日 7:56 | サーバー cron（ブログ用） | WP キャッシュ削除 | 出力なし |

- cron の標準出力はすべてメール送信されるため、標準エラー出力は別ファイルへリダイレクトする。
- 管理パネルのコマンド欄は `&`・`2>&1`・`&&`・`-delete`・`[ ]`・日本語・引用符を受け付けない。
- 単発で動かす cron は「分 時 日 月 *」で日付まで指定し、実行後に削除する。
- シンレンタルサーバーに接続できず楽天 JSON を取得できない場合は、別ランナーで自動リトライする（`rakuten_retry`、最大2回）。
- Neon への読み取り専用クエリは最大2回まで自動リトライする（`lib/prisma.ts`）。書き込みはリトライしない。

## 障害対応

### 「データ更新に問題があります」メールが届いたとき
1. メール本文の「問題」欄を確認する。
2. ビルドや全店舗が止まっている場合 → GitHub Actions タブを確認。実行自体がなければ、無効化されていないか確認し手動実行（Run workflow）。`fetch.log` の `dispatch:` が 204 以外ならトークン切れ。失敗している場合はログを確認（デプロイ失敗は API トークンか Pages 上限が多い）。
3. スクレイパー対象店のみ失敗 → Actions のログを確認（相手サイトの HTML 構造変更が多い）。
4. 楽天ショップのみ失敗 → `fetch.log` を確認。`HTTP 401/403` はアプリの有効期限・許可 IP・Access Key の不備、`saved: ... FAILED` は権限・容量不足。取り込みログの「○時間前のもの」は `fetch.php` の未実行、「50%未満」は楽天側の不調。
5. ページが開けない場合 → DNS、Cloudflare の Custom domains、SSL 証明書を確認。
6. 価格推移が更新されない場合 → 「価格推移の記録」ステップのログを確認。

### エラーと警告の基準
相手側の一時的な 403・429・タイムアウトに対して回避策は取らない。1回だけなら警告、連続したらエラーとする。
- スクレイパー: 1店舗の失敗は `::warning::`。2店舗以上の同時失敗、または Traceback 発生時はエラー。
- `scripts/check-health.ts`（Amazon は鮮度チェック対象外）
  - エラー: 1店舗でも13時間超／8時間超が2店舗以上／前回と今回で連続「0件」／24時間更新なし／価格推移停止／DB 接続不可
  - 警告: 8〜13時間が1店舗／今回のみ「0件」
  - 中古パソコン店舗: 18時間超で警告、30時間超でエラー（8時間超のカウントには含めない）
  - テスト実行: `npx tsx scripts/check-health.ts --report <health.json> [--previous <health.json>]`
- 取得が12時間超止まったスクレイパー店舗は在庫を `isSoldOut` に切り替える（`hide_stale_inventory`）。取得が復旧すれば自動で再表示される。
- **イオシス公式は取得しない**（403 のため。別 IP での回避はしない）。`iosis_limit` と `run_all_scrapers.py` の既定値は 0。再開確認は `gh workflow run iosis-probe.yaml` を使う。休止中は楽天市場店をイオシスとして掲載する。
- **ダイワン公式はリニューアル休止中**（10/21〜。告知は「12月中旬予定」のままで、12/23 も休止の表示）。`daiwan_limit` と既定値は 0。再開後は一覧 URL を確認して 100 に戻す。
- イオシスは3ページごとに1秒間隔で取得する。カテゴリの最初の3ページが全滅、または3ページ失敗が2回連続したら中断する。

### 在庫数が急減したとき
- 件数が既存の50%未満になった場合は洗い替えを中止する。意図的な減少なら `FORCE_REPLACE=1`、楽天は `ingest-rakuten.ts <dir> --allow-shrink` を指定して実行する。

### サイトを今すぐ更新したいとき
- `gh workflow run scraper.yaml --ref main`（約16分）。コードやデザイン変更だけなら `-f site_only=true`（約6〜7分）。
- **手動実行は1日1回まで**（1回あたり Neon から約45MB 読み込む）。同時実行せず1本ずつ回す。
- 定期実行（0/6/12 UTC）は予備扱い。直近5時間以内に `workflow_dispatch` の実行があれば `gate` ジョブで停止する（二重実行すると Neon 転送量と Yahoo の 429 が倍増するため）。

## データソースごとのメモ

### 楽天
- スクリプト更新手順: `rakuten-sync/fetch.php` を編集 → Docker の PHP で `php -l` 実行 → ファイルマネージャで `~/rakuten-sync/fetch.php` を上書き（アップロード前後に SHA-256 で一致を確認）。`config.php` は上書きしない。
- 動作確認: `php fetch.php --dry janpara`（先頭3ページを `sample-janpara.json` に保存。店舗指定時は Actions を起動しない）。PC は `--pc <店>`。
- 楽天 API はローカルから直接呼べない。商品名サンプルは `search.rakuten.co.jp/search/mall/<語>/?sid=<店番号>` から取得し、`npx tsx` で `RAKUTEN_SHOPS[shopCode].normalize` に通して検証する。
- ショップ追加はスキル `add-shop` を参照。手順は ①サーバーの `fetch.php` を上書き → ②`json.gz` の生成を確認 → ③`scripts/ci-deploy.sh` の `SHOP_CODES` に追加して push（先に追加すると取り込みが失敗する）。保証内容はショップ公式ページで確認し、リンクは楽天アフィリエイトのみ使う。
- ショップごとの追加検索語（`fetch.php`）: `MAC_SHOP_CODES`（MacBook）、`ANDROID_SHOP_CODES`／`ANDROID_KEYWORDS`（Xperia・AQUOS・OPPO・Xiaomi）、`WATCH_SHOP_CODES`（Apple Watch）。ゲオのリクエスト数は `MAX_REQUESTS=1500` 以内に収める。
- インバース・WORLDMOBILE: 1台ごとの個別ページのみ対象。バッテリー表記は `LOOSE_BATTERY_SHOPS`（他店には広げない）。
- 洗い替えはショップ単位（iPhone・iPad・Pixel を一括）。一覧の一部が取れない回は、そのカテゴリが一時的に非表示になる。
- 中古ノート PC: `<shopCode>-pc.json.gz` → `scripts/ingest-rakuten-pc.ts`（パーサーは `lib/rakutenPc.ts`）。

### 機種名の正規化
- iPad: `canonicalIpadModel`（`lib/ipadCatalog.ts`）。新機種は `IPAD_CATALOG` に追加。機種未指定の検索対象は iPhone のみ。
- Pixel: `scraper/common.py` の `PIXEL_MODELS` と `lib/pixelCatalog.ts` の2か所（＋`PIXEL_INFO`）を更新。Pixel 5a 以前は対象外。
- Mac: `lib/macCatalog.ts`（`canonicalMacModel`・`parseMacSpec`。Intel モデルは除外）。
- Android: `lib/rakutenAndroid.ts`（型番優先。`xperia/aquos/oppo/xiaomiCatalog.ts`）。テスト: `npm run test:android`・`npm run test:oppo-xiaomi`。
- Watch: `lib/rakutenWatch.ts`・`watchCatalog.ts`（`storage`＝mm、`carrier`＝通信方式）。Galaxy／Pixel Watch はスマホとの混同を防ぐため、機種名を `"Samsung Galaxy Watch…"`・`"Google Pixel Watch…"` で始める。ケーブル欠品は `missingCharger` でバッジ表示。テスト: `npm run test:watch`・`npm run test:galaxy-pixel-watch`。
- Galaxy Tab: `lib/rakutenGalaxyTab.ts`・`galaxyTabCatalog.ts`（機種名は "Samsung Galaxy Tab…"・国内版の Wi-Fi だけ・carrier＝Wi-Fiモデル）。楽天の検索語は Galaxy のまま。テスト `npm run test:galaxy-tab`
- 新型 iPhone: `lib/catalog.ts` に追加し、比較ペアは `lib/compare.ts` に登録する。機種ページ・OGP・sitemap は自動生成される。
- Amazon 検索には Android・Watch を含めない。

### 同一企業の別売り場（`ALIAS_SHOPS`・ショップ数にはカウントしない）
- `scripts/link-duplicate-shops.ts` で公式側レコードに `altPrice`・`altUrl` を付与し、モール側レコードを非表示にする。
- イオシス⇔楽天: 機種・容量・色・キャリア・ランク・電池80%未満で照合。`lib/rakutenIosys.ts` と `scraper/iosis_scraper.py` のパース仕様は片方を変えたらもう片方も合わせる。
- エムモバ⇔エムコム Yahoo: 機種・容量・ランク・価格で照合。公式の一覧は `sort_by`・複数の `filter` を付けずに開く（robots.txt で禁止）。1件ずつ2.5秒間隔（約6分）で、403・429 が出たらその回はやめる。

### Yahoo!ショッピング
- `scripts/fetch-yahoo.ts`（API v3・2秒間隔）→ `yahoo-data/` → `ingest-rakuten.ts yahoo-data --family yahoo`
- ショップ追加: `lib/yahooShops.ts` に登録。商品名サンプルは `store.shopping.yahoo.co.jp/<ストアID>/search.html?p=iPhone+中古&b=1` から集めて `scripts/test-normalizers.ts` の `CORPUS` に追加する。保証は各店の `guide.html` で確認。
- リンクは ValueCommerce 経由のみ（`lib/affiliate.ts`）。生レスポンス確認: `npx tsx scripts/fetch-yahoo.ts --debug --shop <ストアID>`。
- クレジット表記は `AdDisclosure.tsx`（必須。指定の HTML のまま、色・大きさを変えない）。
- ゲオの Yahoo!店（`geoshopping`・12/23〜）は在庫として取り込まず、`fetch-yahoo.ts --geo-prices`（約13分・裏で実行）→ `link-geo-yahoo.ts` が商品番号でゲオ楽天市場店の行に価格とリンクを添える。Yahoo! のほうが安い1台は `price`・`url` を Yahoo! にして楽天を `altPrice`・`altUrl` に回す（並び順・最安値・相場も安いほうになる。同額なら楽天のまま）。価格推移の記録より前に行う。取れなかった回は楽天だけの表示になる。
- API の回数制限は1分30回ほど（超えると 429）。

### Amazon 整備済み品（Creators API）
- `scripts/fetch-amazon.ts` → `amazon-data/amazon.json.gz` → `ingest-rakuten.ts amazon-data --family amazon`
- 規約要件: リンクは `detailPageURL` をそのまま使用し、価格に「○時点」を明記する。**価格推移には含めない**。20時間超の在庫は非表示にする。
- 動作確認: `npx tsx scripts/fetch-amazon.ts --debug --dry`

### 買取価格（BuybackPrice・iPhone）
- `scraper/buyback_scraper.py`（ネットオフ・にこスマ・モバステ）を週1回実行。既存件数の半分未満なら洗い替えを中止する。403・429 に対して回避策は取らない。14日より古い店は画面の比較から自動で外れ、取得が戻れば自動で戻る（`lib/buybackPrices.ts` の `BUYBACK_FRESH_DAYS`）。9日更新がないと `check-health.ts` が失敗で知らせる。止まっていると分かっている店は `BUYBACK_KNOWN_STOPPED` に入れると警告のみになる（モバステは 12/23 に取り込みを確認して外した）。
- モバステ（12/23〜）: GitHub Actions からは 403、レンタルサーバーからは 200。`fetch.php` の `syncBuyback` が楽天の取得のあとに週1回・1ページだけ取り（User-Agent は在庫の取得と同じ・再試行なし・失敗したら20時間以上あける）、`mobaste-buyback.json.gz` を置く。`buyback_scraper.py` がそれを読み、更新日時はサーバーの取得時刻にする。サーバーからも断られるようになったら取得をやめる。ログは `fetch.log` の `buyback mobaste:`。単独で動かすときは `php fetch.php --buyback`。
- 強制再取得は `FORCE_BUYBACK=1`、動作確認は `--dry`。利用箇所は `/iphone/resale-value`（`lib/resaleValue.ts`）。
- 買取の A8 リンクは `lib/buyback.ts` の `BUYBACK_PROGRAMS`。A8 提供の URL・文言・画像は改変せず、PR 表記を明示する。

### 中古パソコン（PcInventory）
- `scraper/pcwrap_scraper.py`、`qualit_scraper.py`（一覧ページのみ・2秒間隔。Qualit 規約第3条準拠）、`pcnext_scraper.py`、`bestock_scraper.py`。11時間に1回まで（強制実行は `FORCE_PC=1`）。失敗してもスマホ側の処理は止めない。
- 動作確認は `--dry`、テストは `python test_pc_spec.py`。ランク対応は `scraper/pc_spec.py`。
- MacBook は `scripts/ingest-pc-shops-mac.ts` で `DeviceInventory` に取り込む（`MAC_ONLY_SHOPS`）。
- `/pc` は20件未満なら noindex（`PC_MIN_INDEX_ITEMS`）、予算別は10件未満で noindex。相場推移は `PcPriceSnapshot`。
- リンクは A8 経由（遷移先はショップ公式ドメイン内に限定）。

### IndexNow
- `scripts/indexnow.ts` が `out/sitemap.xml` の URL を送信する。UTC 0〜5時の回のみ実行（`site_only` と楽天リトライ回は除外）。失敗時は警告扱い。
- 鍵ファイル `public/619cc190a530a2739b8c46ad71b82fb9.txt` は公開前提のため削除しない（変更時はファイル名・中身・`KEY` をセットで更新）。
- 403＝鍵ファイルの取得不可、422＝ホスト不一致、429＝送信過多。送信件数確認: `npx tsx scripts/indexnow.ts --dry-run`。

## DB 運用

- スキーマ変更: `prisma/schema.prisma` を編集 → `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` で差分確認 → `npx prisma db push`。**`.env` は本番 DB を指している**ため、破壊的な変更は事前にユーザーへ確認する。
- Neon は Launch プラン（Free プランは月5GB 上限で、超過するとビルドが止まる。Free に戻すかは `STATE.md` で管理）。**在庫を全件取得しない**。集計は `lib/modelInventory.ts` の `groupMinPrice`・`medianPrice` を使う。
- ローカルの `next build` もデフォルトでは本番 DB を参照するため、動作確認は Docker の DB で行う。

## デプロイ手順

- **main への push だけではデプロイされない**。次回の GitHub Actions 実行時に反映される。
- 基本フロー: ローカルで `npx next build`（Docker DB 使用）→ **ユーザーの承認後に main へ直接 push** → 次回 Actions 実行で反映 → 本番確認。

## ローカル DB（Docker）

- `docker compose up -d` で起動後、`DATABASE_URL="postgresql://user:password@localhost:5432/used_phone_db"` を指定して `npx prisma db push`、`scraper/run_all_scrapers.py`、`npx next dev` を実行する。
- Docker Desktop が起動しない場合: Docker を完全終了し `wsl --shutdown` を実行 → `%LOCALAPPDATA%\Docker\run` と `%LOCALAPPDATA%\docker-secrets-engine` を `.stale-<日時>` にリネームして再起動する（削除や Reset to factory defaults は行わない）。

## YouTube 運用メモ

- A/B テスト後のサムネイル差し替え手順: ①JS で `input[type=file]` の click を無効化 → ②サムネイル欄の `⋮` →「ファイルをアップロード」をクリック →「テストは削除されます」で続行 → ③`#file-loader` にファイルを送信 → サムネイル欄が更新されたのを確認してから保存（直接送信すると保存が固まるため）。
- Analytics API（読み取り専用）: `.secrets/yt-oauth-client.json`・`.secrets/yt-token.json`（Git 管理外）。トークン切れ時は `npx tsx scripts/yt-auth.ts` を実行（認可操作はユーザーが行う）。
- 指標の取得: `npx tsx scripts/yt-metrics.ts [--days 30] [--out .claude/tmp/yt.tsv]`。データは2〜3日遅延する。**インプレッション数と CTR は API で取得できない**ため YouTube Studio で確認する。
- 動画のアップロードには API を使わない（未審査アプリのため非公開に固定される）。

## 有効期限

| 期限 | 対象 |
| --- | --- |
| 2027/09/26 | 楽天ウェブサービスのアプリ |
| 2027/10/05 | GitHub トークン `used-phone-search dispatch` |
