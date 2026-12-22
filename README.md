# Used Phone Search（中古スマホ一括検索）

中古ショップの在庫を一括で比較・検索できるサイト（https://used.gadelog.com）。対象は iPhone・iPad・Mac・Android・Watch・中古パソコン。

- **技術スタック**: Next.js 16（静的エクスポート）・Prisma + Neon・Python スクレイパー・楽天 API（PHP／シンレンタルサーバー）・Cloudflare Pages
- **構成と運用**: [docs/operations.md](./docs/operations.md) ／ **セットアップ**: [docs/setup.md](./docs/setup.md)

| ファイル | 内容 |
| --- | --- |
| [STATE.md](./STATE.md) | 現在の決定事項・確認台帳・変更禁止項目（最初に確認） |
| [AGENTS.md](./AGENTS.md) | AI エージェント共通の運用ルール（Claude Code は `CLAUDE.md`、Antigravity は `GEMINI.md`・`.agents/skills.json` と併用） |
| [docs/operations.md](./docs/operations.md) | システム構成・秘密情報の管理場所・定期処理・障害対応 |
| [docs/measurement.md](./docs/measurement.md) | GA4・Search Console の設定と計測ルール |
| [docs/design.md](./docs/design.md) | デザインガイドライン |
| [docs/changes.md](./docs/changes.md) | 変更履歴と「やらない」判断の記録（10〜11月は [docs/changes-2026-11.md](./docs/changes-2026-11.md)） |
| [docs/retired.md](./docs/retired.md) | 廃止・見送りした施策 |
| [ideas/](./ideas/) | 日付ごとの経緯・分析メモ |

- **主要ディレクトリ**: `app/`（ページ）・`lib/`（集計・カタログ・データ正規化）・`scraper/`（Python スクレイパー）・`rakuten-sync/`（楽天データ取得）・`scripts/`（取り込み・テスト）・`longform/`・`shorts/`（動画制作）・`prisma/`（DB スキーマ）
