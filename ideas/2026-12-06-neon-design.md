# Neon 転送量削減（ビルド前 1 回一括読込＋短縮）設計書（2026-12-06）

## 1. 現状の転送量と課題（`d13c089` + `35c20d4` 後）

12/1 の計測（`ideas/2026-12-01-neon.md`）と、その後の改善（`d13c089` の `76.8MB → 43.7MB`、12/6 の店名コード `約0.68MB減`・夜間ビルド省略 `4回/日 → 3回/日`）を踏まえた、現在の `next build` 1 回あたり（約 43MB 前後）の主な内訳は以下の通り。

| 読み込み対象 | 主なコード箇所 | 現状（推定/ビルド） | 構造的なムダ |
| --- | --- | --- | --- |
| 検索用全在庫（約 7.6 万行＋Surface/AirPods/Tab 分） | `lib/searchData.ts` (`inventoryFile`) | 約 11〜13 MB | `url` は `lib/urlShorten.ts` で短縮済みだが、`modelName`・`shopName`・`altUrl`・`color`・`carrier` は生文字列で転送 |
| 機種別集計・安い順 30 件・各種統計 | `lib/modelStats.ts` (`getModelStats`, `getStorageMedians`, `getBatteryRows`, `getStorageRankMatrix`, `getMemorySsdRankMatrix`) / `lib/modelBest.ts` / `lib/modelInventory.ts` | 約 15〜20 MB | 350+ 機種 × ワーカーごとに何千回もの `aggregate` / `groupBy` / `findFirst` / `take: 30` を発行（検索用 JSON で既に読んでいる同じ行を別経路で再取得） |
| 中古 PC 全在庫（約 7,000 行） | `lib/pcInventory.ts` (`getPcItems`) | 約 6〜8 MB | Actions の 3〜4 ワーカーがそれぞれ 1 回（約 2 MB）ずつ `PcInventory` 全行を読む |
| 価格推移（全機種 × 180 日） | `lib/priceHistory.ts` (`getPriceHistory`) | 約 2.5〜3 MB（毎日増加） | 機種ごとに `PriceSnapshot` を毎回問い合わせ（180 日フルに溜まると 7〜10 MB/ビルドへ膨張） |

3 回/日（月 90 回）で計算すると、`43 MB × 90 ≒ 3.87 GB/月` に収まる見込みだが、今回の 41 機種追加・日次の `PriceSnapshot` 増加・手動 `site_only` や手元ビルドが重なると Free 上限 **5 GB/月** に近づく。

---

## 2. 設計方針：事前バケット分割キャッシュ（`.next-cache/`）＋ 辞書・URL 短縮

既存の「ビルド中にワーカーが全在庫をメモリへ持つ」素朴な `#5` 案の弱点（ワーカーごとのメモリ増・ローカル開発の煩雑さ・SQL と JS のズレリスク）を、以下の設計で解消する。

### 全体フロー（`BUILD_CACHE_DIR=.next-cache` 指定時のみ有効）

1. **`next build` の直前に 1 回だけ `scripts/export-build-cache.ts` を実行**（1〜数秒・4 本のバルククエリのみ）。
2. DB から読む際は **SQL 側で辞書コード化＋URL 短縮** を行い、Neon からの物理転送バイト数を最小化する：
   - **在庫全件（`DeviceInventory WHERE NOT "isSoldOut"`）**：
     - `shopName` → 小さい `shop_id`（`shops[]` の添字）または別取得の辞書へ、あるいは `GROUP BY` と共通表式 / 文字コード化で短縮（`shopName` 20〜30 バイト × 8 万行 ≒ 約 2 MB 削減）。
     - `modelName` → 機種名辞書テーブル（`models[]` 約 350 件）の 2〜3 バイト番号へ変換（約 1.5〜2 MB 削減）。
     - `url` だけでなく **`altUrl`（イオシス楽天 URL）** にも `lib/urlShorten.ts` の規則を適用。
     - `lib/urlShorten.ts` の `rules()` に Yahoo! 7 店のストア接頭辞（`https://store.shopping.yahoo.co.jp/<shop>/`）と PC ショップ URL 接頭辞（PC WRAP / Qualit）を追加。
   - **PC 在庫（`PcInventory WHERE NOT "isSoldOut"`）**：1 回だけ取得し、`productName` のメーカー重複除去（`lib/pcInventory.ts:64`）を適用して 1 ファイルへ保存。
   - **価格推移（`PriceSnapshot WHERE date >= since`）**：1 クエリで `modelSlug` ごとにまとめて取得し、`modelSlug` 単位の小ファイルへ分割。
   - **買取価格（`BuybackPrice`）**：`lib/buybackPrices.ts` 用に 1 回だけまとめて保存。
3. **JS で展開したあと、ビルドワーカーが読みやすい「機種バケット別 JSON」に事前分割して `.next-cache/` へ書き出す**：
   ```text
   .next-cache/
     manifest.json                 # 生成時刻・モデル別件数（getModelNameCounts 互換）
     pc-items.json                 # getPcItems() 用（1 回分のみ）
     buyback-prices.json           # 買取価格まとめ
     price-history/<slug>.json     # getPriceHistory(slug) 用（各数 KB）
     buckets/<key>.json            # inventoryFile(key) と同じ単位で分割した販売中在庫（各 10〜300 KB）
     model-to-keys.json            # model → 該当 bucket key 一覧（matchesModel の解決結果）
   ```

### この設計がデメリットを潰せる理由

- **ワーカーのメモリ肥大を防ぐ**：各 Next.js ビルドワーカーは、描画対象ページに必要な `buckets/<key>.json` と `price-history/<slug>.json`（数 KB〜数百 KB）だけを読む。全 8 万行をワーカーごとに抱えない。
- **ローカル開発（`npm run dev`）に影響ゼロ**：`BUILD_CACHE_DIR` 環境変数が未設定のときは従来通り Prisma（DB 直読）にフォールバックするため、普段の開発フローを一切壊さない。
- **即座に 1 行でロールバック可能**：`.github/workflows/scraper.yaml` で `export-build-cache.ts` と `BUILD_CACHE_DIR=.next-cache` を外すだけで従来の DB 集計へ戻せる。

---

## 3. 段階的な実装計画（3 フェーズ）

リスクを最小化するため、集計ロジックの書き換えを伴わない Phase 1 から順に進める。

### Phase 1：バルク書き出し ＋ 「丸ごと読込系 4 モジュール」のキャッシュ切替（低リスク・即効）

- **新規ファイル**：`scripts/export-build-cache.ts`（`.gitignore` に `/.next-cache/` を追加）
- **切替対象**（`process.env.BUILD_CACHE_DIR` があるときだけファイルから読む）：
  1. `lib/searchData.ts`（`inventoryFile`・`inventoryIndex`）
  2. `lib/pcInventory.ts`（`getPcItems`）— 3〜4 ワーカー重複（約 6〜8 MB）が約 1 MB 台へ消滅
  3. `lib/priceHistory.ts`（`getPriceHistory`）— 全 350+ 機種分を 1 クエリ（約 2 MB 台）に統合
  4. `lib/modelNames.ts`（`getModelNameCounts`）— `manifest.json` を参照
- **あわせて実施する URL・列短縮**（`lib/urlShorten.ts`）：
  - `altUrl` にも `shortUrlColumns` を適用、`rules()` に Yahoo! 7 店コード・PC ショップ接頭辞を追加。
  - `export-build-cache.ts` のバルク読込では `shopName`・`modelName` を SQL で辞書 ID 化し JS 側で復元（`inventoryFile` 出力 JSON は完全同一）。
- **効果見込み**：`約 43 MB → 約 22〜25 MB/ビルド`（3 回/日・月 90 回で **約 2.0〜2.3 GB/月**。この時点で Free 5 GB 未満に十分収まる）。

### Phase 2：機種ページ集計のキャッシュ化 ＋ SQL 完全一致テスト（中規模・本丸）

- **新規ファイル**：
  - `lib/buildCacheAgg.ts`（`buckets/<key>.json` から `getModelStats`・`getStorageMedians`・`getMedianAt`・`getBatteryRows`・`getStorageRankMatrix`・`getMemorySsdRankMatrix`・`getGoodConditionMin`・`getGoodRankMin`・`getGoodDevice`・`getMissingChargerCount`・`getGoodDeviceUnder`・`getYearWarrantyDevice` と同等の集計を算出）
  - `scripts/test-build-cache-parity.ts`（代表 20 機種：iPhone・iPad・MacBook・Mac デスクトップ・Watch・Surface・AirPods・Galaxy Tab で **SQL 版とキャッシュ版の全フィールド完全一致**を自動検証）
- **注意点（SQL との厳密一致を担保する箇所）**：
  - `medianPrice`：`price ASC, id ASC` で並べた `Math.floor(count / 2)` 番目を採用（偶数時は高い方、`lib/modelInventory.ts:24-33` と完全一致させるためキャッシュ行にも `id` 順を持たせる）。
  - `uniqueDevices`：`lib/modelStats.ts:43-51` の 10 列重複排除をそのまま流用。
  - `minBatteryWhere` / `HAS_CHARGER`：`lib/deviceSearch.ts` と `lib/modelBest.ts:11` の条件（ランク `S` のバッテリー未記載許容、`充電` 始まり除外）を共通ヘルパー化して 1 箇所で共有。
- **効果見込み**：`約 11〜14 MB/ビルド`（月 90 回で **約 1.0〜1.3 GB/月**）。DB 往復数千回がなくなり、Actions のビルド時間も短縮される。

### Phase 3（任意）：サイト全体集計のキャッシュ化

- `lib/budgetStats.ts`・`lib/modelBreakdown.ts`・`lib/marketStats.ts`・`lib/buyNow.ts`・`lib/whereToBuy.ts`・`lib/resaleValue.ts`・`lib/batteryDecision.ts`・`lib/priceFactors.ts`・`lib/simTotals.ts` を `.next-cache/` 対応にする。
- **効果見込み**：`約 9〜11 MB/ビルド`（**月 1 GB 未満**）。Phase 1〜2 の段階で 1 GB 台に落ちるため、必要に応じて後から実施で足りる。

---

## 4. 検証と運用ルール更新（着手前に実施）

1. **`STATE.md` ルールの明確化**：「在庫の全件取得（`findMany`）禁止」を「ビルド前の `.next-cache/` 一括書き出し（`scripts/export-build-cache.ts`）のみ許可。通常ページ・スクリプトでの全件 `findMany` は引き続き禁止」へ明文化する。
2. **出力完全一致の確認**：
   - Phase 1 実装後、DB 直読の `out/data/inventory/` と `BUILD_CACHE_DIR=.next-cache` 版の `out/data/inventory/` を `diff -r` で比較し、差分ゼロを確認する。
   - Phase 2 実装後、`test-build-cache-parity.ts` で 20 機種の `ModelStats`・`Device` 選定・金額が 1 円単位まで一致することを確認する。
3. **Neon 実測**：`.github/workflows/scraper.yaml` へ組み込んだ前後で、手元または 12/13 の Neon コンソール転送量を記録する。
