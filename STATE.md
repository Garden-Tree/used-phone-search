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

- **計測・基盤**: GA4（556047315）、Clarity、Neon、IndexNow毎日送信
- **デザイン・動画**: `docs/design.md`。サムネ毎回A/B（3案。まだ使う？札は「電池◯万円」）
- **相場**: 最多容量の中央値（容量明記）。機種冒頭は容量別・良品最安・主要店・OS対応、titleに年月
- **ページ方針**: 全ページ静的（1日3回）。比較冒頭に違いの表。under-N 3機種未満・`/search`はnoindex。横動画は`lib/videos.ts`で埋込
- **保証1年の1台**: 価格カード・`PickPair`・`/search`絞込
- **店・電池情報**: `lib/shops.ts`一元管理。表示店数は在庫ありのみ
- **公式値**: スペック・保証・発売日・修理代・Pencil・新品は公式確認値のみ（毎月1日見直し）
- **楽天ショップ**: 9店（`lib/shops.ts`）。同社の別売場は公式統合（イオシス・エムモバ）
- **Yahoo! 7店・Amazon**: VC（2025875）。Amazon 11/22復活
- **収益枠**: 回線（`ModelSimCalc`・`SimTile`・`/sim`）、買取（`/kaitori`）、`RepairOrReplace.tsx`
- **買取価格**: ネットオフ・にこスマ週1回（`/iphone/kaitori`）。14日更新なしの店は自動で外す（モバステ403）
- **特集**: `/iphone/report/<月>`（1日）、`/how-long`、`/<種>/guide`、`/resale-value`、`/iphone/battery`
- **YouTube**: 予約は2日後まで
- **X**: 下書きのみAI・投稿返信は手動。URLは自分リプに。表・回答7／隣村2／日常1・18時以降（`ideas/2026-12-17-x-yebisu.md`）
- **公開**: 横動画週3〜4・切り抜きは翌日のみ週3〜4（3択か発見の数字）。セールはショート
- **横動画**: 広いスマホ8割・ニッチ2割（iPad・店単体は月1以下）。「まだ使う？」継続・月1 BEST5。登録・案内各3回。12/21〜逆転フック後半回収・未登録9割本音・悩み名指し終了画面・複数機種10〜12分OK・17〜18時公開テスト（`longform/README.md`）
- **掲載機種**: iPhone・iPad・Pixel・Galaxy・Mac据置・Xperia・AQUOS・OPPO・Xiaomi・Watch3社・Surface・AirPods・Galaxy Tab
- **中古PC**: `/pc`。PC WRAP・Qualit・PC next・Be-StockはA8、他楽天

## 確認台帳（計測・判定）

| 確認日 | 確認項目 | 判断基準 |
| --- | --- | --- |
| 12/24 | 検索向け表記（カタカナ・型落ち・12/10） | 該当クエリ（約40位）が上がったか |
| 12/20〜28 | サムネ A/B（店の価格差／iPad IJ1〜3／Galaxy GJ1〜3／画面割れ SC4〜6／5万円 U1〜3／SE S4〜6） | 勝ち案を残す・型ごとの割合（`ideas/2026-12-12-thumb-ab.md`） |
| 1/4 | ゲオの年末セールの枠（`geo_sale`・12/13〜31） | クリック・A8 成果があれば A8 店のセールバッジへ（`ideas/2026-12-13-a8-sale-badge.md`） |
| 1/3 | Dead click対策・/search枠改善（12/20） | Clarity Dead click率・good/warranty_pick_search 人数 |
| 1/5 | 登録・サイト案内 各3回（12/17〜の回） | 登録率 0.12%・long_* 流入と比べる |
| 1/7 | X の型（12/18〜・`ideas/2026-12-17-x-yebisu.md`） | 表示・フォロワー（12/17 32人）→ 記事用に有料1か月か |
| 1/12 | /ipad title・where-to-buy（12/15）・/iphone説明文（12/23） | Bing の Share（ipad 中古 価格 15%・どこで買う 23%） |
| 12/28・1/10 | 全ハブ統一・`/pc`改修・PR整理（12/20） | ChatGPT 26/日以上・直帰率・`/pc`店クリック |
| 1/6 | 横動画17〜18時公開・逆転フック・終盤導線（12/21〜） | 初動インプ（12時回比）・登録率・コア視聴者>0% |
| **毎月1日** | 出典確認・相場レポート | 変化なしでもログ |
| **毎週月** | AI 検索クエリ | 2週未回答→作成 |
| **毎朝** | GSC `gsc-queue` | 未登録のみ |

## 外部条件・期限

- 審査中: VC 3件（A8 JUNKWORLD は12/20時点で未提携＝否認または未申請）
- 有効期限: `docs/operations.md`（最短 2027/09/26 楽天アプリ）

## 次の優先タスク

```
1. 5万円6台の回 n-JAkf_sLXQ: 12/23 18:00 → 固定コメント・lib/videos.ts
2. X の B3（`ideas/x-drafts-2026-12-22.md`）
3. 切り抜き rtwCsd-PsBo: 関連動画に1
4. SEの回: 12/25 18:00公開。12/24相場・再書出・予約
5. 13から替える回: 台本済。1/1判断
```
