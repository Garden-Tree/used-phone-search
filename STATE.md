# STATE

## 変更・実行禁止事項

| 対象 | 理由 |
| --- | --- |
| `app/layout.tsx` の `verification.google` | GSC 所有権確認 |
| ゲオ公式 EC へのスクレイピング | Akamai が拒否。**回避策は取らない**（楽天 API のみ） |
| 楽天 API 取得商品のリンク先 | 規約上、楽天アフィリエイトのみ（A8 等は不可） |
| `rakuten-sync/config.php`（dispatch トークン） | 秘密情報 |
| 在庫の全件取得（`findMany`） | Neon 転送量対策。`export-build-cache.ts` の事前一括書き出しのみ許可 |
| ID・IP・メール | 公開禁止（`docs/private.local.md` のみ） |
| サーバー cron（2:40/8:40/14:40/20:40・10:00） | データ取り込みと監視（2:40 回は書き出し省略） |

## 決定事項

- **計測・基盤**: GA4（556047315）、Clarity、Neon（Launch）、IndexNow 毎日送信
- **デザイン・動画**: `docs/design.md`。横動画はレイアウト d2（11/23〜）、サムネ毎回 A/B、表情・口パク、図解11型（12/1〜）
- **相場**: 在庫最多容量の中央値（容量明記）。予算別冒頭も相場。機種冒頭は容量別・良品最安・主要店・OS対応、title に年月
- **ページ方針**: 全ページ静的（1日4回）。比較は冒頭に違いの表。budget/under-N は3機種未満・`/search` は noindex。横動画は関連ページに埋め込み（`lib/videos.ts`）
- **保証1年の1台**: 価格カード3行、在庫先頭 `PickPair`（案B 継続 12/6）、`/search`（保証1年絞込・1行種別・機種頁導線 12/6）
- **店・電池情報**: `lib/shops.ts` で一元管理。表示店数は在庫ありの店のみ
- **公式値**: スペック・保証・発売日・修理料金・Pencil・新品価格は公式確認値のみ（毎月1日見直し）
- **楽天ショップ**: 9店（`lib/shops.ts`）。同じ会社の別売り場は公式側に統合（イオシス⇔楽天、エムモバ⇔エムコム）
- **Yahoo! 7店・Amazon**: VC（2025875、もしも否認）。Amazon は 11/22 復活
- **収益枠**: 回線（機種 `ModelSimCalc`、他 `SimTile`・`/sim`）、買取（`/kaitori`）、直す？買い替える？（`RepairOrReplace.tsx`）
- **買取価格**: ネットオフ・にこスマ・モバステ 週1回（`/iphone/kaitori`）
- **特集**: 相場 `/iphone/report/<月>`（1日）、`/how-long`、選び方 `/<種>/guide`（6種）、`/resale-value`、電池 `/iphone/battery`
- **YouTube**: 予約は2日後まで。横動画はつむぎ＋ずんだもん
- **X**: 12/2〜 下書きのみAI・投稿返信は手動。仮ラベル中は1日1本・URLなし・返信3件
- **公開**: 切り抜き毎日（12/5〜）・横動画 週3〜4。切り抜きは3択か発見の数字。セールはショート
- **横動画**: 「まだ使う？」継続、「今買い？」終了。月1回 BEST5。冒頭30秒茶番、BGM場面切替。12/7〜 逆転条件を後回し・上2桁・章番号なし
- **掲載機種**（Watch・Galaxy 表は広げない）: iPhone・iPad・Pixel・Galaxy・Mac（据え置き）・Xperia・AQUOS・OPPO・Xiaomi・Watch 3社・Surface・AirPods・Galaxy Tab
- **中古 PC**: `/pc`。PC WRAP・Qualit・PC next・Be-Stock は A8、他は楽天

## 確認台帳（計測・判定）

| 確認日 | 確認項目 | 判断基準 |
| --- | --- | --- |
| 12/12 | サムネ A/B 4本（今買い？3・BF Air） | 勝ち案を残す |
| 12/16 | `model_sim` | `side_sim` 未満なら戻す |
| 12/8 | X ラベル・返信表示 | 解除後に量を戻す |
| 11/27 | iPad Pro 11 第3世代 | 対照と比較 |
| 12/10 | iPad 流入 | ChatGPT・第10世代 |
| 12/11 | 横動画サムネ | 前後4週の CTR |
| 12/21 | 冒頭の新ルール（12/7〜） | 30秒時点の維持率を前4本と |
| 12/20 | 横動画 週3〜4（12/6〜）| 1本あたりの表示・CTR が毎日公開時より上がったか |
| 12/12 | ショート毎日 | 関連からの視聴・登録 |
| 12/17 | 15 Pro 容量別 title（12/3 反映） | CTR・ChatGPT 流入を対照 iPad M4 と |
| 12/13 | Neon（12/6 Phase1+2＋夜間停止） | 月5GB未満に収まるか（超えれば #3 等追加） |
| **毎月1日** | 出典確認・相場レポート | 変化なしでもログ |
| **毎週月** | AI 検索クエリ | 2週未回答→作成 |
| 12/9 | Clarity（12/2 修正後） | 16・iPad 第9世代・`/search` |
| **毎朝** | GSC `gsc-queue`（未登録のみ） | GA は日本のみ |

## 外部条件待ち

- **審査中**: A8（JUNKWORLD）／VC 3件

## 次の優先タスク

```
1. Surface・AirPods・Galaxy Tab の在庫反映確認（Pixel Tablet 調査済み・後回し）
2. 12/6 まとめ・12/7 iPad（Dm5DO_wCWpA）公開後: 固定コメント・videos.ts・A/B・ゲオ短と clip-summary3（ihz-jTi31tM）の関連動画
```

## 有効期限

`docs/operations.md`「有効期限」（最短 2027/09/26 楽天アプリ）
