# shorts/（横動画と共有するモジュール）

12/28 からオリジナルショートを再開（毎日1本・100本目標）。新しい回は **`shorts/talk-short.tsx`**（掛け合い・約30秒。`shorts/out/<回>/data.json` に台詞と画面を書く。秒割りは `ideas/2026-12-28-shorts.md` 16、見本は `2026-12-28-kawanai3`）で作る。**AI っぽく見せない決まりは同 18 を必ず守る**（カード・グラデーション・札は使わない、毎回同じひな型にしない）。手順: `stills` で画面 → `python longform/transcribe-check.py <フォルダ>` で読み → 書き出し。横動画の切り抜きは `longform/clip-short.tsx`。

11/23 以前の `make-short.tsx` の回は終了。ショート専用テーマやレイアウトの旧仕様は Git 履歴を参照（コード自体は残っており動作する）。

## 横動画（`longform/`）から参照するモジュール

| ファイル | 役割 |
| --- | --- |
| `voice.ts` | `synthesize`（音声合成＋キャッシュ）、`engineAvailable`、`visemesOf`（リップシンク用母音判定）。`longform/voice-draft.ts`・`timeline.ts`・`video.tsx`・各回の `kana.ts` から import |
| `voice.ts` の `READING_FIXES` | VOICEVOX が読み違える語をかな表記へ置換（`speakable` の先頭で適用）。横動画の読み修正はここか `longform/script.ts` の `forVoice` に追加する |
| `voiceTuning.ts` | 調声処理（ユーザー辞書登録・分断された数字の結合・型番後の数字区切り・長音を 0.12秒以上に調整）。ルール変更時は `TUNING_VERSION` を上げる |
| `voice-dict.json` | VOICEVOX のユーザー辞書。**辞書内容がキャッシュキーに含まれるため、語を追加すると横動画の音声は再合成が必要**（`voice-draft.ts` を再実行） |
| `out/voice-cache/` | 合成済み WAV と JSON（`spoken`・`kana` で読みを確認）。同一テキストなら VOICEVOX 未起動でもキャッシュを再利用する |
| `assets/se/` | 効果音素材（効果音ラボ・クレジット不要） |
| `assets/bgm.mp3`・`bgm.json` | 横動画側で BGM 指定がない場合のフォールバック（Git 管理外） |
| `scenes.tsx` の `SAFE` | 縦動画セーフゾーン定義（上 280・下 480・右 190）。`clip-short.tsx` でも共通利用 |
| `themes/budget.ts`・`watchgen.ts`・`foldbudget.ts` | 一部の横動画の `data-query.ts` が関数や機種リストを流用・import |

## VOICEVOX 連携

- VOICEVOX アプリを起動するとローカルエンジンが `http://127.0.0.1:50021` で待ち受ける（別ホストの場合は `VOICEVOX_URL` で指定）。動作確認: `curl.exe -s http://127.0.0.1:50021/version`（Mac/Linux や Git Bash なら `curl -s` も可）。
- 話者は名前または ID で指定する（`"春日部つむぎ/ノーマル"`・`"ずんだもん/ノーマル"`）。デフォルトの読点ポーズ `DEFAULT_PAUSE` は `0.5`（エンジン標準の半分。横動画も共通）。
- 読み仮名に長音記号「ー」を含めるとエンジンが HTTP 400 を返すため使わない。括弧書きも間が空くため外して読ませる。
- 音声を使った動画には概要欄に「VOICEVOX:<キャラクター名>」を必ず記載する（規約詳細は `docs/voicevox-terms.md`）。
- 読み上げ確認コマンド: `npx tsx shorts/make-short.tsx --voice-dump "テキスト"`（エンジン標準の読みと修正後の読みを比較。`--speaker` で話者切替）、`--voice-test "テキスト"`（`shorts/out/voice-test.wav` へ試聴出力）。
