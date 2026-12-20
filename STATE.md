# STATE

## 変更・実行禁止事項

| 対象 | 理由 |
| --- | --- |
| `app/layout.tsx` の `verification.google` | GSC 所有権 |
| ゲオ公式 EC のスクレイピング | Akamai が拒否。**回避策は取らない**（楽天 API のみ） |
| 楽天 API 商品のリンク先 | 規約上、楽天アフィリエイトのみ |
| `rakuten-sync/config.php`（dispatch トークン） | 秘密情報 |
| 在庫の全件取得（`findMany`） | Neon 転送量対策。`export-build-cache.ts` の事前一括書き出しのみ許可 |
| ID・IP・メール | 公開禁止（`docs/private.local.md` のみ） |
| サーバー cron（2:40/8:40/14:40/20:40・10:00） | データ取り込みと監視（2:40 回は書き出し省略） |

## 決定事項

- **計測・基盤**: GA4（556047315）、Clarity、Neon（Launch）、IndexNow 毎日送信
- **デザイン・動画**: `docs/design.md`。サムネ毎回 A/B（テイスト3案。まだ使う？の札は「電池◯万円」）
- **相場**: 在庫最多容量の中央値（容量明記）。予算別冒頭も相場。機種冒頭は容量別・良品最安・主要店・OS対応、title に年月
- **ページ方針**: 全ページ静的（1日4回）。比較は冒頭に違いの表。budget/under-N は3機種未満・`/search` は noindex。横動画は関連ページに埋め込み（`lib/videos.ts`）
- **保証1年の1台**: 価格カード・在庫先頭 `PickPair`・`/search` の絞込
- **店・電池情報**: `lib/shops.ts` で一元管理。表示店数は在庫ありの店のみ
- **公式値**: スペック・保証・発売日・修理料金・Pencil・新品価格は公式確認値のみ（毎月1日見直し）
- **楽天ショップ**: 9店（`lib/shops.ts`）。同じ会社の別売り場は公式側に統合（イオシス⇔楽天、エムモバ⇔エムコム）
- **Yahoo! 7店・Amazon**: VC（2025875、もしも否認）。Amazon は 11/22 復活
- **収益枠**: 回線（機種 `ModelSimCalc`、他 `SimTile`・`/sim`）、買取（`/kaitori`）、直す？買い替える？（`RepairOrReplace.tsx`）
- **買取価格**: ネットオフ・にこスマ・モバステ 週1回（`/iphone/kaitori`）
- **特集**: 相場 `/iphone/report/<月>`（1日）、`/how-long`、選び方 `/<種>/guide`（6種）、`/resale-value`、電池 `/iphone/battery`
- **YouTube**: 予約は2日後まで
- **X**: 下書きのみAI・投稿返信は手動。URL は自分へのリプに（12/17〜）。12/17〜 表・回答7／隣の村向け2／日常1・18時以降（`ideas/2026-12-17-x-yebisu.md`）
- **公開**: 横動画 週3〜4・切り抜きは横動画の翌日だけ週3〜4（12/13〜）。切り抜きは3択か発見の数字。セールはショート
- **横動画**: 「まだ使う？」継続・月1 BEST5。登録お願い・サイト案内は各3回（1回目は3分まで・12/15〜）。構成の決まりは `longform/README.md`
- **掲載機種**（Watch・Galaxy表は広げない）: iPhone・iPad・Pixel・Galaxy・Mac（据置）・Xperia・AQUOS・OPPO・Xiaomi・Watch 3社・Surface・AirPods・Galaxy Tab
- **中古 PC**: `/pc`。PC WRAP・Qualit・PC next・Be-Stock は A8、他は楽天

## 確認台帳（計測・判定）

| 確認日 | 確認項目 | 判断基準 |
| --- | --- | --- |
| 12/21 | 冒頭の新ルール（12/7〜） | 30秒の維持率を前4本と |
| 12/24 | 検索向け表記（カタカナ・型落ち・12/10） | 該当クエリ（約40位）が上がったか |
| 12/20〜28 | サムネ A/B（XR・XS／12・13Pro／店の価格差／親に中古iPhone PA1〜3／iPad IJ1〜3） | 勝ち案を残す・型ごとの割合（`ideas/2026-12-12-thumb-ab.md`） |
| 1/4 | ゲオの年末セールの枠（`geo_sale`・12/13〜31） | クリック・A8 成果があれば A8 店のセールバッジへ（`ideas/2026-12-13-a8-sale-badge.md`） |
| 1/3 | Dead click対策・/search枠改善（12/20） | Clarity Dead click率・good/warranty_pick_search 人数 |
| 1/5 | 登録・サイト案内 各3回（12/17〜の回） | 登録率 0.12%・long_* 流入と比べる |
| 1/7 | X の型（12/18〜・`ideas/2026-12-17-x-yebisu.md`） | 表示・フォロワー（12/17 32人）→ 記事用に有料1か月か |
| 1/12 | /ipad title・where-to-buy 冒頭（12/15） | Bing の Share（ipad 中古 価格 15%・どこで買う 23%） |
| 1/10 | 全ハブ統一・`/pc`改修・PR整理（12/20） | 直帰率・`/pc`店クリック・AI引用（1/12と併用） |
| **毎月1日** | 出典確認・相場レポート | 変化なしでもログ |
| **毎週月** | AI 検索クエリ | 2週未回答→作成 |
| **毎朝** | GSC `gsc-queue` | 未登録のみ |

## 外部条件・期限

- 審査中: VC 3件（A8 JUNKWORLD は12/20時点で未提携＝否認または未申請）
- 有効期限: `docs/operations.md`（最短 2027/09/26 楽天アプリ）

## 次の優先タスク

```
1. 12/21 確認台帳: 冒頭の新ルール（12/7〜）判定
2. 12/21夕〜: サムネ A/B（XR・XS／12Pro・13Pro）結果確認
```
