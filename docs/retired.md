# 廃止・見送りした施策

同じ施策を繰り返し提案しないための一覧。各行に「内容・時期・現在の扱い・記録先」をまとめている。試す前に見送った案件は `docs/changes.md`（10〜11月は `docs/changes-2026-11.md`）、削除したファイルは `git log --all -- <パス>` を参照する。

## インフラ
- **Vercel ホスティング**: 10/6 に Cloudflare Pages へ移行（Hobby プランは商用不可、Neon 計算時間対策）。プロジェクトは 11/23 削除（`ideas/2026-10-06.md`）。
- **シンレンタルサーバーへの静的デプロイ**: 10/4 見送り（国外からの SSH 制限のため）（`ideas/2026-10-04.md`）。
- **API ルート（`/api/*`）**: 10/6 廃止。死活監視は `/health.json`、楽天データは `json.gz` を Actions から取得する方式へ移行（`docs/operations.md`）。
- **旧ドキュメント類**: `docs/cloudflare-pages.md`・`tech_stack.md`・`youtube-shorts.md` は 11/23 削除。スキル `youtube-shorts` と `docs/shorts-design.md` は 11/28 削除。

## ショップ・アフィリエイト
- **ゲオ公式 EC のスクレイピング**: 9/27 廃止（Akamai にブロックされるため）。楽天市場店のみ対象（`ideas/2026-09-27.md`）。
- **イオシス公式の直接取得**: 11/3 停止（403 エラー）。楽天市場店で代替。
- **もしもアフィリエイト（Yahoo!ショッピング）**: 10/26 停止（メディア否認のため）。ValueCommerce へ移行（`ideas/2026-10-26.md`）。

## SNS
- **TikTok**: 10/28 停止（5本とも再生数 0〜1）。スキルは 11/28 削除（`ideas/2026-10-28.md`）。
- **X 有料プラン**: 11/16 解約（インプレッション制限を防げなかったため）（`ideas/2026-11-16.md`）。
- **AI エージェントによる X のブラウザ操作**: 11/17 停止（スパムラベル付与のため）→ 12/2〜 下書き作成のみに方針転換（スキル `x-ops`）。新規ユーザーへの返信は 11/14 停止 → 12/2 から手動で再開（1日3件まで）。
- **X の単一機種の値動き速報**: 11/16 廃止（`docs/changes-2026-11.md`）。

## YouTube ショート
- **オリジナルショート動画**: 11/23 新規作成を終了（1本あたり約1,000回で頭打ちになり、サイト流入にもつながらなかったため）（`ideas/2026-11-23-shorts.md`）。
- **ショート専用テーマ（ランク・値下がり・予算など）**: 11/23 終了。旧仕様（`shorts/README-retired.md`）は 11/28 削除。
- **冒頭（0秒目）の AI 生成クリップ（Flow）**: 11/22 終了（実写素材と効果差なし）。既存の `ai-*.mp4` は再利用可（`ideas/2026-11-22-b.md`）。
- **ショートのサムネ A/B テスト**: 11/11 終了（インプレッション不足）。横動画では 11/27 から再開。

## 削除したスクリプト（12/23 の整理）
- **旧サムネの作成スクリプト**（`longform/thumb-ab*`・`thumb-chara`・`thumb-old`・`thumb-17e`・`thumb-n2-*`・`thumb-c3-prep`・`thumb-v2`〜`v15`・`2026-11-21-iphone12/thumb*`）: 11月までの案。いまの型は `thumb-bf-finding.tsx`・`thumb-bf-prep.py`・`thumb-bf-check.py` と、12/12 以降の各回のファイル。
- **試作**（`longform/design-mock.ts`・`motion-demo.tsx`・`chara-expr.py`・`scripts/favicon-drafts.tsx`・`logo-drafts.tsx`・`shorts/tiktok-caption.ts`）: 役目を終えた。
- 元に戻すときは `git log --all -- <パス>` で消したコミットを探し、`git show <コミット>^:<パス> > <パス>`。
