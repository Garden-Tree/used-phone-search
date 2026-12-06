---
name: longform-video
description: >-
  used.gadelog.com の YouTube チャンネル（@used_gadelog「中古スマホ一括検索」）向けの横動画（8分以上）を制作して公開する。
  構成案作成 → データ集計 → 公式スペック確認 → 台本執筆 → data.json 作成 → 音声生成 → 動画書き出し → レビュー確認 →
  サムネイル制作 → YouTube Studio でのアップロード・終了画面設定・公開 → 固定コメント投稿 → lib/videos.ts 登録までを一貫して行う。
  ユーザーが「横動画作って」「◯◯の動画の台本」「書き出して」「公開して」などと依頼したときに使う。
---

# 横動画の制作・公開手順

制作ルールは `longform/README.md`「1.」、コマンド一覧は同「2.」を参照。企画出しはスキル `video-ideas`、サムネイルは `youtube-thumbnail` を使う。報告は日本語で簡潔に行う。

## 制作フロー

1. **構成案作成**（`longform/<公開予定日>-<名前>/outline.md`）: 企画の狙い・主要データ・機能比較表（公式出典付き）・タイトル案3本・チャプター案をまとめる。
2. **価格データの集計**: 前回の `data-query.ts` をベースに `MAIN`・`PEERS` を書き換え、`npx tsx <dir>/data-query.ts > <dir>/data-query.log` を実行する（`findMany` で全件取得しない）。
3. **公式スペックの確認**: Web 取得またはリサーチ用サブエージェントで Apple 公式技術仕様を確認する（`lib/iphoneSpecs.ts` の `specId` 参照）。
4. **台本執筆**（`script.md`）: `## m:ss 見出し`・`【画面】…`・台詞（春日部つむぎ＝解説役、ずんだもん＝聞き手「〜のだ」）で記述し、末尾に概要欄（下書き）と出典一覧を添える。
5. **`data.json` 作成**: 章ごとの `scene` を定義する。`cue` には台詞内の一致フレーズを指定する。
6. **音声生成と読みチェック**: VOICEVOX を起動 → `npx tsx longform/voice-draft.ts <dir>` → **毎回必ず `python longform/transcribe-check.py <dir>` を実行**（読み修正の方法は `longform/README.md`「音声と読み上げ調整」を参照）。
7. **静止画プレビュー確認**: `npx tsx longform/timeline.ts <dir>` → `npx tsx longform/render.ts <dir> stills`（`contact.png` で文字のはみ出し・重なりを目視確認）。
8. **動画書き出しとレビュー**: `npx tsx longform/video.tsx <dir>` → `npx tsx longform/video.tsx <dir> check` → レビュー画面 `longform/review` で確認（`longform/README.md`「4.」参照）。
9. **公開前日のデータ再取得**: 手順2を再実行し、価格が大きく変わっていれば台本・`data.json`・概要欄を修正して再書き出しする。
10. **サムネイル制作**: スキル `youtube-thumbnail` に従って作成する。
11. **YouTube Studio へのアップロード**: `video.mp4` を `upload-<日付>-<名前>.mp4` にコピー → ブラウザで YouTube Studio を開く（Claude Code は専用 Chrome プロファイル「used」＝`list_connected_browsers` の Browser 1 を `select_browser`、Antigravity は `browser` サブエージェントを使用）。チャンネルが「中古スマホ一括検索」であることを確認し、エクスプローラーで動画ファイルを開いて**ユーザーにドラッグ＆ドロップしてもらう**（10MB 超のファイルはブラウザのファイル送信機能でアップロードできないため）。アップロード完了後、動画尺が正しいか確認する。
12. **Studio 設定（ブラウザ操作用サブエージェント）**: タイトル・概要欄（`longform/README.md`「概要欄」の形式でキーボード入力）・サムネイル（A/B テスト）・「子ども向けではありません」・AI 利用開示・タグ・カテゴリ「科学と技術」・終了画面（`endscreen.txt` 準拠）・公開または予約公開（2日後まで）を設定する。
13. **公開後の後処理**: 固定コメントを投稿 → `lib/videos.ts` へ登録（push はユーザーの承認後）→ `npx tsx scripts/video-index.ts` で一覧を更新 → `STATE.md` と `docs/changes.md` を更新する。

## 台本執筆の注意点

- **冒頭（12/6〜）**: 1分以内に悩み別の答えを言い切るが、「答えがひっくり返る条件」を1つ予告して中盤〜終盤で明かす（オープンループ）。茶番の1枚目に答えの金額は出さない。詳細は `longform/README.md`「冒頭1分の構成」。
- **声の金額は上2桁に丸める**（「約7.5万円」「約1.4万円安い」）。1円単位は画面とサイトに任せる。
- **まとめの章に、10秒で書ける事実の質問を1つ**（「今の機種と電池の最大容量は何%？」など）。
- 画面左上の章の帯は出さない（12/6〜）。画面の文字は重要な情報だけ・カードの答えは単語・項目名の表記をそろえる・断り書きは重ねない（`longform/README.md`「レイアウト d2」）。

- 乗り換え時の手間にも触れる（eSIM はクイックスタートで移行可能など、公式条件付きで説明）。
- 1本に複数の論点を詰め込みすぎない（別の切り口は別動画に分ける）。
- 機能の例えは視聴者の生活シーンに落とす（「お子さんがいるなら運動会で離れた席から撮るとき」など）。
- 相づちの「そう」は、直前の相手の台詞に直接応じるときだけ使う。
- 抽象的な「効く」は使わず、何がどう良くなるかを具体的に書く。
- 読み間違い修正の例: 山や海→やまやうみ、少し上→すこしうえ、保険に入れる→はいれる。
- 別の画面レイアウト用スキル（`anything-frontend-art-direction` 等）は使用しない。
