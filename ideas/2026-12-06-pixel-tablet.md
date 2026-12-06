# 2026-12-06 Google Pixel Tablet の市場性・実装方針調査

## 1. 結論（追加価値・競合・見込み在庫）

- **結論**: **技術的には追加コストほぼゼロ（楽天・Yahoo! ともに API 検索語・要求数 +0）で取り込めるが、実在庫の薄さとシリーズ1機種のみ（後継機なし）の点から優先度は「Surface・AirPods・Galaxy Tab の反映確認後（余力枠）」が妥当。**
- **DB の現状**: `DeviceInventory` に `Tablet` を含む機種名は **0件**（2026-12-06 DB 確認）。すでに [rakuten-sync/fetch.php](file:///c:/Users/GT/Desktop/git/used-phone-search/rakuten-sync/fetch.php#L46)（`KEYWORDS = ['iPhone', 'iPad', 'Pixel', 'Galaxy']`）および [scripts/fetch-yahoo.ts](file:///c:/Users/GT/Desktop/git/used-phone-search/scripts/fetch-yahoo.ts#L23)（同左）で `"Pixel"` の検索結果に含まれて取得済みだが、受け口の `canonicalPixelModel`（[lib/pixelCatalog.ts](file:///c:/Users/GT/Desktop/git/used-phone-search/lib/pixelCatalog.ts#L65-L78)）が `Pixel <数字>` と `Pixel Fold` しか通さないため全件落ちている。
- **競合状況（SEO / AI 引用余地）**:
  - 横断の中古在庫・価格比較サイト（`nukeni.com`・`sokonesan.com`）には Pixel Tablet の専用比較ページが検索上ほぼ見当たらず、個人取引・一部中古店をまとめた `price-rank.com` やショップ個別の検索ページが中心。
  - 一方、検索需要や在庫回転の面では iPad や Galaxy Tab（複数世代9機種）に比べて母数が小さい（**初代1機種のみ**、後継の Pixel Tablet 2 は開発中止報道・Google ストア終売傾向）。
- **見込み在庫・店数**:
  - 楽天の公開検索（11/13・12/2 の既存調査）では素のヒット数 327〜383件のうち **大半（イオシス約313件など）がケース・保護フィルム・充電器等の付属品混入**であり、本体実在庫は **約15〜30台前後**（じゃんぱら・イオシス・エムティーエム・ゲオモバイル・ソフマップの計3〜5店程度）と薄い見込み。
  - Yahoo!ショッピング（エムコム・モバステ等）やにこスマにも取り扱い実績はあるが在庫は流動的（1店あたり0〜数台）。

---

## 2. 公式スペック・サポート期限・価格（出典付き）

Pixel Tablet は **初代（2023年発売）の1モデルのみ**。2024年末には後継機「Pixel Tablet 2」の開発・発売計画中止が報じられており、Google ストアでも在庫限りの終売傾向にある。

### 基本仕様（公式確認値）

| 項目 | 内容 |
| --- | --- |
| 機種名 | Google Pixel Tablet |
| チップ | Google Tensor G2 + Titan M2 セキュリティ コプロセッサ |
| メモリ (RAM) | 8GB LPDDR5 |
| ストレージ (ROM) | 128GB / 256GB（UFS 3.1・microSD 非対応） |
| ディスプレイ | **10.95インチ LCD（液晶）**・2560×1600 (276 ppi)・16:10・500ニト・USI 2.0 タッチペン対応 |
| 通信方式 | **Wi-Fi モデルのみ**（セルラー / SIM 版なし。Wi-Fi 6・Bluetooth 5.2・UWB） |
| 生体認証 | 電源ボタン一体型指紋認証センサー |
| サイズ・重量 | 258 × 169 × 8.1 mm・**493 g**（充電スピーカーホルダー: 460 g） |
| カラー（日本展開） | Porcelain / Hazel（※Rose は米国のみ） |
| 主な日本版型番 | `GA04750-JP`（128GB Porcelain ホルダー付）、`GA04754-JP`（128GB Hazel ホルダー付）、`GA06156-JP`（128GB Porcelain 単体）、`GA06158-JP`（128GB Hazel 単体） |

- 出典:
  - Google ストア「[Google Pixel Tablet の技術仕様](https://store.google.com/jp/product/pixel_tablet_specs?hl=ja)」
  - Google Pixel Tablet ヘルプ「[Google Pixel Tablet の技術仕様](https://support.google.com/pixeltablet/answer/13360662)」

### 日本での発売日・公式定価（税込）

| SKU | 日本発売日 | 128GB | 256GB | 出典 |
| --- | --- | ---: | ---: | --- |
| 充電スピーカーホルダー付属モデル | **2023年6月20日**（5/11 予約開始） | 79,800円 | 92,800円 | [Google Japan Blog（2023年5月）](https://blog.google/intl/ja-jp/) |
| タブレット単体（ホルダーなし） | **2024年5月14日**（5/8 予約開始） | 68,800円 | 81,800円 | [Google Japan Blog（2024年5月）](https://blog.google/intl/ja-jp/) |
| 充電スピーカーホルダー（単体別売） | 2023年6月20日 | 17,800円（単体） | — | 各種国内発売報道（Google ストア価格） |

### ソフトウェア・セキュリティアップデート保証期限

- **提供保証期限: 2028年6月まで**（米国 Google ストアでの販売開始 2023年6月から **5年間**）
  - 当初は OS メジャーアップデート 3年間（2026年6月まで）・セキュリティ 5年間（2028年6月まで）だったが、Google のサポートポリシー改定により **OS アップデート・セキュリティアップデートともに 2028年6月まで（5年間）** に延長された。
- 出典: Google 公式ヘルプ「[Pixel のアップデート保証期間](https://support.google.com/pixelphone/answer/4457705)」

---

## 3. ショップ別在庫・商品名表記のクセと「ホルダー有無」の扱い

### ショップ別の在庫・表記傾向（Web 調査＋既存フィクスチャ確認）

| ショップ | 在庫感・価格帯の目安 | 商品名表記・運用上の特徴 |
| --- | --- | --- |
| **イオシス**（楽天 `pc-good` / 公式） | 実在庫は数台〜10数台規模（楽天検索の313件は大半がケース等付属品）。128GB Cランク 39,800円前後〜、256GB A/Bランク 54,800〜59,800円前後 | 実商品名の例（[scripts/test-galaxy-tab.ts](file:///c:/Users/GT/Desktop/git/used-phone-search/scripts/test-galaxy-tab.ts#L72)）:<br>`Google Pixel Tablet 128GB GA04754-JP Hazel Google 当社3ヶ月間保証 中古 イオシス`<br>・ホルダー欠品は `【充電スピーカー ホルダーなし】` 等と書くほか、型番（`GA04754-JP`＝付属、`GA06158-JP`＝単体）しか出ない例がある<br>・`iosis_scraper.py` はスマホ・iPad中心のため Galaxy Tab 同様に楽天側の取得が主体 |
| **じゃんぱら**（楽天 `janpara` / Yahoo!） | 6件前後。128GB/256GB とも 50,980〜61,980円前後 | ・`（充電スピーカーホルダー付属）` と `（充電スピーカーホルダー無し）` の両方が混在<br>・**充電スピーカーホルダー単体**（1.2〜1.5万円前後）も別商品として出品されるため、タイトル除外ルールが必須 |
| **ソフマップ**（楽天 `akiba-u-shop` / Yahoo!） | 1件前後〜数台（在庫薄） | ・管理コード `【344-ud】` 等が付く。本体（ホルダー付）のほか、ホルダー単体の取り扱い実績あり<br>・全機種 Wi-Fi モデルのため `Wi-Fi` 表記有無のゆれに注意 |
| **ゲオモバイル**（楽天 `geo-mobile`） | 0〜7件（ごく薄） | ・楽天市場店ではヒット極少（※ゲオ公式 EC は Akamai 拒否のため調査・スクレイプ対象外） |
| **エムティーエム**（楽天 `ekosuta` / Yahoo! `mcom2022`） | 0〜数台 | ・`新品同様` `超美品` などの状態良好品（Porcelain / Hazel）が中心。`Galaxy Tab` と同様に「タブレット」語が入る傾向 |
| **ニューズドテック / カメラのキタムラ** | 0〜極僅少 | ・スマホ主体。タブレットの継続在庫は見込みにくい |
| **Yahoo!ショッピング（7店）** | 合計 0〜数台 | ・`fetch-yahoo.ts` で `"Pixel"` を取得済み（追加要求なし）。エムコム・Quality Shop・モバステ等で偶発入荷 |
| **にこスマ**（`nicosuma.com`） | 入荷待ち〜数台（流動的） | ・取り扱い実績はあるが常時在庫は薄い。`scraper/nicosuma_scraper.py` の `PIXEL_COLLECTIONS` に `pixel-tablet` が未登録のため、拾う場合は個別追加が必要 |

### 「充電スピーカーホルダー付き」と「本体のみ」の混在をどう扱うか

Pixel Tablet 最大の落とし穴は **「充電スピーカーホルダー」の有無** にある（新品定価差 11,000円、ホルダー単体 17,800円、中古相場でも数千円〜1万円以上の差）。

1. **案A（推奨）: 1機種（`Google Pixel Tablet`）にまとめ、`networkStatus` を使った「札」で区別する**
   - Galaxy Watch / Pixel Watch の `missingCharger`（[lib/watchCatalog.ts](file:///c:/Users/GT/Desktop/git/used-phone-search/lib/watchCatalog.ts)・[DeviceCard.tsx](file:///c:/Users/GT/Desktop/git/used-phone-search/app/components/DeviceCard.tsx#L106-L110)）と同じ仕組みを流用し、商品名に `ホルダーなし` / `ホルダー無し` / `本体のみ` / 単体 SKU 型番（`GA06156` / `GA06158`）がある個体には `networkStatus = "ホルダーなし"` 等の札を出す。
   - 安心枠（`first_good` / `first_warranty`）からは札あり品を除外できるため、「本体のみの最安値」が「おすすめ1台」として誤案内されるのを防げる。
   - **Watch との違いの注記**: Pixel Tablet は **USB Type-C 充電が可能** であり、公式に単体販売版も存在する。「充電不可」ではなく「充電スピーカーホルダーなし（USB-C で充電可能。付属品の有無は各店ページで確認）」という位置づけで注記を出すのが正確。
2. **案B: 別モデル（`ホルダー付き` / `ホルダーなし`）として2ページ・2系統に分ける**
   - ショップ商品名が型番のみ（または記載なし）でホルダー有無を機械判別できないケースがあり、無理に分けると半数以上がドロップまたは誤分類される。在庫総数15〜30台の市場をさらに割ると各枠がスカスカになるため不向き。
3. **付属品・他製品除外の必須パターン**
   - イオシス等の検索ヒット（300件超）の大半を占めるノイズを落とすため、`ケース|カバー|フィルム|ガラス|ホルダーのみ|スタンド|ドック|ケーブル|アダプタ|ペン|タッチペン|スタイラス|USI|ジャンク` 等の厳格な除外正規表現、および **「容量（128GB / 256GB）が読めない商品（＝ホルダー単体やアクセサリの多く）を落とす」** フィルタを必須とする。

---

## 4. 実装方針案（`/pixel-tablet` 新設 vs `/pixel` 統合）

### `fetch.php` / `fetch-yahoo.ts` の変更要否

- **変更不要**。
  - [rakuten-sync/fetch.php](file:///c:/Users/GT/Desktop/git/used-phone-search/rakuten-sync/fetch.php#L46) の `KEYWORDS` と [scripts/fetch-yahoo.ts](file:///c:/Users/GT/Desktop/git/used-phone-search/scripts/fetch-yahoo.ts#L23) の `KEYWORDS` にすでに `'Pixel'` が入っており、API 要求数の増加ゼロで全対象ショップから商品データを取得済み。

### 置き場所・URL 設計の比較

コードベースを確認したところ、現在の `/pixel` 関連は **すべて「Pixel スマートフォン」前提** で密結合している：
- `lib/pixelCatalog.ts`: `isPixel = (model) => /^Pixel/.test(model)`
- `lib/pixelSpecs.ts`: 全機種が `panel: "有機EL"` 固定（Pixel Tablet は **液晶 / LCD**）
- `app/iphone/[slug]/page.tsx`: `device === "pixel"` で `ModelSimCalc`（格安SIM計算機）と `PIXEL_BUDGETS`（`/pixel/budget/[slug]`）を表示
- `lib/budgets.ts`: `/sumaho/budget/[slug]` の「中古スマホ」集計や `/pixel/budget/[slug]` が `PIXEL_MODELS` を参照
- `lib/shops.ts`: `PIXEL_SHOPS` にダイワンテレコム・カメラのキタムラ等スマホ取扱店を含む

このため、先例の `Google Pixel Watch`（`/pixel-watch`）や `Samsung Galaxy Tab`（`/galaxy-tab`）と同様の設計対比になる。

| 比較項目 | 案1: `/pixel-tablet` 新設（推奨） | 案2: `/pixel` 配下に統合 |
| --- | --- | --- |
| **DB の `modelName`** | `"Google Pixel Tablet"`（`"Google "` 始まりでスマホ `isPixel` に混ざらない） | `"Pixel Tablet"` |
| **URL 構成** | `/pixel-tablet`（一覧）＋ `/pixel-tablet/google-pixel-tablet`（詳細） | `/pixel` 内にタブレット欄＋ `/pixel/pixel-tablet` |
| **既存 `/pixel` への影響** | **なし**（`PIXEL_MODELS`・`ModelSimCalc`・`有機EL` 前提・`/sumaho/budget`・`test-normalizers.ts` すべて無傷） | 多数箇所に `model !== "Pixel Tablet"` の分岐追加が必要（SIM非表示・液晶表示・予算別除外・`PIXEL_SHOPS` ズレ調整・`scraper/common.py` 同期） |
| **画面・UI 上の課題** | ・1機種しかないため一覧 `/pixel-tablet` と詳細 `/pixel-tablet/google-pixel-tablet` が実質2重になりやすい<br>・トップタイル（15種）や `/search` タブが増え、スマホのタブ幅がさらに窮屈になる | ・トップタイルや `/search` タブを増やさずに済む<br>・`/pixel/how-long`（2028年6月）と同じアップデート保証文脈で並べられる |
| **導線設計** | `/galaxy` 末尾の `/galaxy-tab` 導線（[app/galaxy/page.tsx](file:///c:/Users/GT/Desktop/git/used-phone-search/app/galaxy/page.tsx#L159)）と同じく `/pixel` 末尾から `/pixel-tablet` へ誘導。在庫0件時は `noindex`＋`sitemap` 除外 | `/pixel` のシリーズ一覧末尾にタブレット枠を追加 |

**推奨方針**:
- 既存コードの安全性・一貫性から **案1（機種名 `"Google Pixel Tablet"`、`device: "pixel-tablet"` として `/pixel` から分離）** が望ましい。
- ただし、1機種のみかつ在庫薄のため、実装時は **トップページのメインタイルや `/search` タブをすぐ増やすかは任意（まずは `/pixel` からの内部リンク＋`device = "pixel-tablet"` だけで公開し、在庫が20〜30件以上安定するか・GSC で拾われるかを確認してからトップタイル昇格を判断）** とする段階導入も有効。
- 着手順番としては `STATE.md` 優先タスクの **1. Surface・AirPods・Galaxy Tab の本番反映後確認** を先に行い、その次のステップで進める。

---

## 5. テスト・検証要件

実装時は [scripts/test-galaxy-tab.ts](file:///c:/Users/GT/Desktop/git/used-phone-search/scripts/test-galaxy-tab.ts) を踏襲し、以下をテスト項目に含める。

1. **実商品名フィクスチャによる正規化テスト（`npm run test:pixel-tablet`）**:
   - 楽天ショップ（ゲオ・じゃんぱら・ソフマップ・イオシス・エムティーエム等）および Yahoo! の `"Pixel"` 取得データから `Tablet` を含む実商品名を収集（`scripts/fixtures/rakuten-pixel-tablet-titles.json`）。
   - 本体のみを正しく抽出し、**ケース・保護フィルム・USBケーブル・タッチペン・充電スピーカーホルダー単体・海外版** を誤認 0件で落とすことを検証。
2. **ホルダー有無の判定テスト**:
   - `GA04750-JP` / `GA04754-JP`（付属）、`GA06156-JP` / `GA06158-JP`（単体）、`ホルダーなし` / `ホルダー無し` / `本体のみ` の識別、および未記載商品の扱い（安全側に落とさず注記でカバーする等の仕様通り動作すること）を確認。
3. **既存正規化への非干渉テスト**:
   - `npm run test:normalize` が通ること、および既存のスマホ Pixel 機種（`Pixel 6`〜`Pixel 11` / `Pixel Fold`）や `Pixel Watch` の抽出結果が 1件も変わらないことを確認。
4. **ルーティング・ビルド・SEO 要件確認**:
   - `deviceOf("Google Pixel Tablet") === "pixel-tablet"`、`modelPagePath("Google Pixel Tablet") === "/pixel-tablet/google-pixel-tablet"`、`matchesModel` の一致確認。
   - `ModelSimCalc`（SIM計算機）・`RepairOrReplace` が非表示であること、画面表示が `10.95インチ・液晶`、保証期限が `2028年6月` となること。
   - `npm run lint` / `npx tsc --noEmit` / `next build` が通り、DB 在庫 0件の状態では `noindex` かつ `sitemap.xml` に含まれないこと。
