---
name: add-shop
description: >-
  used.gadelog.com に中古スマホの取り扱いショップ（楽天市場店・Yahoo!ショッピング店・自社サイト）を追加する。
  候補調査（1台ずつの個別商品ページか・バッテリー表記・保証内容）からデータ取得（楽天はサーバーの fetch.php、Yahoo は API）、
  商品名パーサーとテスト作成、lib/shops.ts 登録、GitHub Actions での取り込み、本番表示の確認までを行う。
  ユーザーが「店を足して」「他のショップも取れる？」「楽天の◯◯を追加」などと依頼したときに使う。
---

# ショップ追加手順

詳細仕様は `docs/operations.md`「データソースごとのメモ」を参照。進捗・結果報告は日本語で簡潔に行う。

## 必須ルール

- **サーバー上の `fetch.php` を変更する前に、必ずユーザーの承認を取る**（`rakuten-sync/config.php` には触れない）。
- 楽天 API で取得した商品は**楽天アフィリエイト以外へリンクしない**。ゲオ公式 EC はスクレイピングしない。
- DB から `findMany` で全件取得しない（集計には `groupBy`・`count` を使う）。
- ショップ情報（保証・赤ロム保証・バッテリー表記）は公式ページで確認した値のみとし、`lib/shops.ts` で一元管理する。

## 作業手順

1. **候補調査（サブエージェント）**: 商品名に容量1つ・型番・状態ランクが明記された「1台ずつの個別ページ」かどうか（容量や色を選択肢で選ばせるページは対象外）、バッテリー残量表記の有無、保証期間、アフィリエイト提携（A8 等）を調査し、`ideas/YYYY-MM-DD-shops.md` に記録する。
2. **商品名サンプルの保存**: 収集した商品名サンプルを `.claude/tmp/new-shops-samples-<日付>.md` に保存する。
3. **データ取得の実装**:
   - **楽天**: `rakuten-sync/fetch.php` の `SHOP_CODES` に追加する（バッテリー表記が説明文のみにある店舗は `LOOSE_BATTERY_SHOPS` にも追加）→ 構文チェックを実行:
     - PowerShell（Antigravity）: `docker run --rm -v "${PWD}\rakuten-sync:/a" php:8.3-cli php -l /a/fetch.php`
     - Git Bash（Claude Code）: `MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W)/rakuten-sync:/a" php:8.3-cli php -l /a/fetch.php`
     → ユーザーの承認後にサーバーへ上書き（ブラウザ操作用サブエージェント）。**反映順は `docs/operations.md` どおり**（①`fetch.php` 上書き → ②`json.gz` 生成確認 → ③`scripts/ci-deploy.sh` の `SHOP_CODES` に追加。先に追加すると取り込みが失敗する）。
   - **Yahoo!**: `lib/yahoo*.ts` と `scripts/fetch-yahoo.ts` を更新する。
4. **商品名パーサー実装**: `lib/rakuten<店名>.ts` を作成 → `lib/rakutenShops.ts` に登録 → `scripts/test-normalizers.ts` のコーパス**末尾に**サンプルを追加 → `npm run test:normalize -- --update` → `npm run test:normalize`。
5. **ショップ定義の登録**: `lib/shops.ts` に店名・保証・赤ロム保証・バッテリー表記（`exact`／`range`）・対象カテゴリを登録する。
6. **反映確認とドキュメント更新**: 次回の GitHub Actions ログで `<店名>: {"ok":true,...,"inserted":N}` になっていることと、本番の機種ページにショップが表示されることを確認する。完了後、`docs/operations.md`・`STATE.md`（楽天ショップ欄）・`docs/changes.md` を更新する。
