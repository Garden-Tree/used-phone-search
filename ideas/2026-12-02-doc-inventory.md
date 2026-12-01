# ドキュメント棚卸し 12/2

11/28 に約1/3まで削った後の2回目。古い記載を直すのが主で、削れたのは x-ops だけ（バイト数は改行 LF で数えた）。

| ファイル | 前 → 後 |
| --- | --- |
| .claude/skills/x-ops/SKILL.md | 7,490 → 3,682 |
| longform/README.md | 15,166 → 14,905 |
| docs/operations.md | 15,779 → 15,715 |
| STATE.md | 4,934 → 4,895 |
| .claude/skills/add-shop/SKILL.md | 2,690 → 2,649 |
| .claude/skills/longform-video/SKILL.md | 3,717 → 3,689 |
| docs/voicevox-terms.md | 1,714 → 1,705 |
| docs/retired.md | 1,959 → 2,138 |
| .claude/skills/youtube-thumbnail/SKILL.md | 3,528 → 3,654 |
| 変更なし（measurement・design・setup・video-competitors・shorts/README・README・AGENTS・metrics-report・video-ideas） | 計 22,263 |
| **合計** | **79,240 → 75,295** |

## 直した古い記載（旧 → 新）

- x-ops: Chrome で通知・いいね・フォロー・返信を押す手順・「12/1 まで停止」 → 案A（Claude は下書き `ideas/x-drafts-<日>.md` だけ・押すのはユーザー・ブラウザ操作と検知の回避はしない）。返信先の候補は `scripts/x-reply-candidates.ts`・`x-people-candidates.ts`。残した決まり: 最初の返信にリンクなし・数字は DB（x-price.ts）・新品価格は公式の表だけ・utm・返信しない相手・xlen.py・@used_gadelog の取り違え
- retired: 「X の新しい人への返信 11/14 やめた」 → 12/2 手で再開（1日3件）。「Claude のブラウザ操作」をやめたものに
- operations: Actions は「サーバーの起動＋定期」 → 定期は予備（gate）。IndexNow「毎日9時の定期の回だけ」 → UTC 0〜5時の回（サーバーからの起動も・site_only とやり直しは除く）。Neon「無料枠 月5GB」 → Launch（Free に戻すかは STATE）。手動実行の経緯（77MB・11月の 13GB）を削る
- voicevox-terms: 消したスキル youtube-shorts を参照 → 横動画はつむぎ＋ずんだもん・青山龍星は止めたショートだけ。クレジットは video.tsx が入れる
- STATE「次にやる」: 済んだ 11/29 切り抜き・12/1 月1 を外す
- longform/README: 「使わない: 集中線」と茶番の集中線が食い違う → 茶番の `fx` は除く。茶番・BGM・呼び方・文字起こしの経緯（日付・ユーザー発言）を短く
- longform-video: 文字起こしの説明を README へ寄せ、書き出しのあとに確認画面 `longform/review` を足す
- add-shop: ci-deploy.sh に「先に足して止めない形で」 ↔ operations「json.gz の確認後に足す（先だと失敗）」の食い違い → operations の順に
- youtube-thumbnail: 表の途中に箇条書きが入って崩れていた。月1 BEST5 型（set dec の d3・d4）を足す

## 迷って残したもの

- STATE の確認台帳で判定済みの行（12/1 の3行・ahamo・Neon）: 行を消さない指示なので残した。次の 5KB 超えで ideas へ
- operations の YouTube のサムネ差し替え手順: サムネのスキルへ移す案もあったが、削れないので残した
- shorts/README・shorts/make-short.tsx の参照: ショートは止めたがコードは横動画が使うので残した
- measurement・design・setup: 名前の出るファイル・関数・設定はすべてあった。変更なし
