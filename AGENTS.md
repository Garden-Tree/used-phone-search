<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# ドキュメントの運用ルール

- `STATE.md` は現在の決定事項と確認予定をまとめる唯一のファイル。毎セッション自動で読み込まれる（Claude Code は `CLAUDE.md`、Antigravity は `GEMINI.md` 経由。読み込まれていない場合は作業前に必ず読む）。
- **機能の追加・運用の変更・確認台帳の項目追加や判定を行ったら、同じ作業ターン内に `STATE.md` を更新する。**
- **変更の実施や「やらない」判断をしたら、同じ作業ターン内に `docs/changes.md` へ1行追記する。提案をする前に、`docs/changes*.md`（10〜11月は `docs/changes-2026-11.md`）・`git log --grep`・本番ページで実施済みでないか確認する。**
- 経緯・分析・根拠データは `ideas/YYYY-MM-DD.md` に記録し、`STATE.md` には結論だけを残す。
- **動画（ショート・横動画）の企画出しの前に、`docs/videos.md`（これまでのタイトル・テーマ・話者・冒頭・指標の一覧）を確認する。** 一覧は動画を書き出した日と、YouTube の指標を `docs/video-metrics.tsv` に記録した日に `npx tsx scripts/video-index.ts` で再生成する。
- 運用手順（インフラ・秘密情報の管理場所・障害対応）は `docs/operations.md`、計測は `docs/measurement.md` を参照する。
- **`STATE.md` が 5KB を超えたら、判定済み・完了済みの項目を `ideas/` へ退避する。**
- 関連リポジトリ: ブログ本体の運用は `../blog-surporter`（同じ `gadelog.com` ドメイン・GA・レンタルサーバーを共有）。

# 作業環境の使い分け（Claude Code / Antigravity）

- スキルは `.claude/skills/` に一元管理し、Antigravity からは `.agents/skills.json` 経由で同じスキルを読み込む。
- ブラウザ操作は、Claude Code では専用 Chrome プロファイル「used」（`list_connected_browsers` の Windows の Chrome のうち、Studio のチャンネル名が「中古スマホ一括検索」のもの。番号は変わる（12/21 は Browser 3、12/22 は Browser 2））、Antigravity では `browser` サブエージェントを使う。
- Windows のシェルは Claude Code が Git Bash、Antigravity が PowerShell（`pwsh`）。環境変数の指定（`VAR=val cmd` と `$env:VAR="val"; cmd`）や `curl`（PowerShell では `curl.exe`）などは実行環境に合わせて使う。
- **`longform/`・`shorts/` は D: へのジャンクション。この中のファイルを `git rm` で消さない**（リンクごと外れて全ファイルが消えたように見える・12/23 発生）。`rm` でファイルだけ消してから `git add -A -- <パス>`。外れたら PowerShell で `New-Item -ItemType Junction -Path longform -Target D:\git_data\used-phone-search\longform`（`shorts` も同様。データは D: に残っている）。
