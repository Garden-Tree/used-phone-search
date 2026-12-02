# 横動画の確認画面（review）設計 12/1

書き出した横動画を、アップロードの前に **字幕・画面・音声** の3つで確かめ、直したいところを書き残す画面。直すのは Claude（台本・READING_FIXES・data.json）。この画面は台本を書き換えない。

## 使い方

```
npx tsx longform/review/server.ts   # → http://localhost:4300（フォルダを省くといちばん新しく書き出した回・画面の上で切り替え ?dir=）
```

- ローカル専用（127.0.0.1 だけで待つ）。Next.js のサイト（app/）とは別。依存を増やさない（node:http と素の HTML/JS）
- 入力（読むだけ）: `<dir>/timeline.json`（章・台詞・秒・字幕のページ・声の wav・画面の中身）・`video.mp4`・`transcribe-check.json`（下）・`voice-cache/*.json`（kana・spoken）・`data-query.log`
- 出力（書くのはこれだけ）: `<dir>/review.json`（行ごとの判定とメモ・読みの直し案・画面の直し案）

## 画面（1画面・PC）

```
┌─────────────────────────────┬──────────────────────────┐
│ 動画（video.mp4・Range で送る）│ 行の一覧（章の見出しつき）     │
│  下に「いまの字幕」を大きく      │ 0:05 ず 年末に…  ▶ ✓ ✗ [0.83]│
├─────────────────────────────┤  台詞 / 字幕 / 読み / 聞こえ   │
│ タイムライン: 章の帯・行の目盛り │  ……（再生に合わせて追う）     │
│  要確認=赤・NG=濃い赤・クリックで飛ぶ│                          │
├─────────────────────────────┤ 絞り込み: 全部/要確認/NG/未確認│
│ いまの章の画面: 種類・見出し・行の │                          │
│  ラベルと数字・札（data の値）    │                          │
└─────────────────────────────┴──────────────────────────┘
```

### 字幕
- 行ごとに **台詞**（timeline の text）と **字幕のページ**（pages）を並べる。1ページの字数が多すぎる（全角28字超）・ページの秒が1.2秒未満を黄色
- 動画の下に、いまの秒の字幕ページを大きく出す（焼き込んだ字幕と同じか目で見る）

### 音声
- 行ごとに **読み**（kana をそのまま・アクセント記号 ' / _ は薄く）と **聞こえ**（Whisper）と点数。0.85 未満を「要確認」
- ▶ で **その行の wav だけ**を鳴らす（動画を止める）。行をクリックで動画のその秒へ
- 「読みの直し」欄: 語 → 読み（例 何でも → なんでも）を書いて「試聴」→ サーバーが VOICEVOX（127.0.0.1:50021）でその行を直した文で合成して鳴らす。キャッシュ（shorts/out/voice-cache）には書かない（一時ファイル）。保存すると review.json の readingFixes に入る
- 上に全体の数字: 長さ・行数・要確認の数（video.tsx check の LUFS は出せれば）

### 画面
- いまの章の scene（type・heading・rows の label／median／sub／pickLabel・cues）を表で出す。数字は data-query.log にある値か軽く照合（同じ数字が log に無ければ黄色）
- 章の行に「画面の直し」メモ欄

### 判定と保存
- 各行に ✓（OK）／✗（NG）とメモ。キー操作: Space 再生/停止・J/K 前/次の行・1 OK・2 NG・P 行の声
- 変えるたびに review.json へ保存（POST /api/review）。開き直すと戻る
- review.json の形:
```json
{ "video": "video.mp4", "updated": "…", "lines": { "<章>-<行>": { "status": "ok|ng", "memo": "…" } },
  "readingFixes": [{ "from": "何でも", "to": "なんでも", "line": "1-1" }], "screenNotes": { "<章>": "…" } }
```

## 文字起こし（transcribe-check.py を少し直す）
- 今の txt に加えて `transcribe-check.json`（全行: 行の順番・wav・台詞・聞こえ・点数・kana）を書く。行は wav のパスで timeline の lines.audio と結ぶ

## API（server.ts）
- GET / → index.html・GET /video → video.mp4（Range 対応）・GET /audio?path= → voice-cache の wav（shorts/out/voice-cache の中だけ許す）
- GET /api/data → timeline・transcribe・kana をまとめた JSON
- POST /api/preview { text, who } → shorts/voice.ts の speakable＋渡された直し → VOICEVOX → wav を返す（キャッシュに書かない）
- POST /api/review → review.json

## 12/2 の使いやすさの直し
- 行は1行に詰め、いまの行だけ広げる（聞こえ・字幕・読み・読みの直し・メモ）。要確認の行は聞こえも出す
- 台詞と聞こえの違いを色で（赤＝台詞にあって聞こえに無い・黄＝聞こえだけ。記号を除いた文字の最長共通部分）
- 字幕の注意は「1秒に12字超」だけ（28字・1.2秒は書き出しが2行に切るので外した）
- 1＝OK で次の行へ・2＝NG でメモ欄へ・N＝次のまだ見ていない要確認・R＝この行を動画でもう一度・L＝くり返し・[ ]＝速さ（1〜2倍・ブラウザに覚える）
- 上に進み具合（見た数・NG・要確認の残り）。絞り込みに件数と「メモあり」

## やらないこと（v1）
- 台本・data.json・READING_FIXES の自動書き換え、書き出し直し（Claude が review.json を読んでやる）
- 波形の表示、スマホ対応、公開
