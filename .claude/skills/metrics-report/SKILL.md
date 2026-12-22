---
name: metrics-report
description: >-
  used.gadelog.com の各種指標（GA4 の PV・セッション・流入元・ショップクリック、YouTube の再生数・登録者・インプレッション、
  GSC・Bing、アフィリエイト収益）を集計・分析し、成長ポイントと停滞要因を整理して改善施策を提案する。
  ユーザーが「最新のPV」「再生数取ってきて」「数字を見て」「伸ばすにはどうしたら」「分析して」などと依頼したときに使う。
---

# 各種指標の取得と分析

報告は日本語で、表を使って簡潔にまとめる。ブラウザ操作は Claude Code なら専用 Chrome プロファイル「used」（`list_connected_browsers` の Windows の Chrome のうち、Studio のチャンネル名が「中古スマホ一括検索」のもの。番号は変わる（12/21 は Browser 3、12/22 は Browser 2））、Antigravity なら `browser` サブエージェントを使う。分析結果は `ideas/YYYY-MM-DD.md` に記録し、前回値と比較する。計測定義は `docs/measurement.md` を参照。

## 指標の取得方法

| 指標 | 取得手順 |
| --- | --- |
| GA4（日本のみ） | `../blog-surporter/scripts` に一時スクリプトを作成（`ga-pv-jp.mjs` をベースに複製）し実行する。Git Bash: `GA4_PROPERTY_ID=556047315 node --env-file-if-exists=.env.local scripts/tmp-<名前>.mjs`／PowerShell: `$env:GA4_PROPERTY_ID="556047315"; node --env-file-if-exists=.env.local scripts/tmp-<名前>.mjs`。ショップクリックはイベント `shop_click`、店舗名は `customEvent:shop_name`。**使用後は一時スクリプトを削除する** |
| アクセス急増の内訳 | `date`・`landingPage`・`deviceCategory`・`city`・`pageReferrer` で分解する |
| YouTube 動画別データ | `npx tsx scripts/yt-metrics.ts --days 14`（2〜3日遅延）。リアルタイム再生数は Data API の `videos?part=statistics` |
| インプレッション・CTR・視聴維持・収益化進捗 | YouTube Studio のアナリティクス画面で確認（ブラウザ操作用サブエージェント） |
| GSC・Bing | ブラウザ操作用サブエージェントで管理画面を確認 |
| アフィリエイト収益 | A8・楽天・VC・Amazon の各管理画面を確認（セッション切れ時はユーザーにログインを依頼。パスワード入力は行わない） |

## 分析テンプレート

1. 週次の訪問数・PV・ショップクリック数（前週比 %）
2. 流入元別（ChatGPT・direct・Bing・Google・X・YouTube）の推移
3. ランディングページ上位とショップクリック上位（成果0件のショップも確認）
4. YouTube の1本あたり再生数・チャンネル登録増減・収益化条件までの距離
5. 改善施策を3〜4件、根拠となる数値を添えて提案する（本番環境への変更はユーザーの承認後に実施）
6. 提案前に `docs/changes*.md`・`git log`・本番ページで実施済みでないか確認する。決定事項は同じ作業ターン内に `STATE.md` と `docs/changes.md` へ反映する
