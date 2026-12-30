# STATE

## 変更・実行禁止事項

| 対象 | 理由 |
| --- | --- |
| `app/layout.tsx` の `verification.google` | GSC 所有権 |
| ゲオ公式 EC のスクレイピング | Akamai 拒否。**回避策は取らない**（楽天 API のみ） |
| 楽天 API 商品のリンク先 | 楽天アフィリのみ。例外はゲオの Yahoo!店（安い方優先・12/23） |
| `rakuten-sync/config.php`（dispatch トークン） | 秘密情報 |
| 在庫の全件取得（`findMany`） | Neon 対策。`export-build-cache.ts` の事前書き出しのみ |
| ID・IP・メール | 公開禁止（`docs/private.local.md` のみ） |
| サーバー cron（2:40/8:40/14:40/20:40・10:00） | 取込・監視（2:40 回は書き出し省略） |

## 決定事項

- **計測・基盤**: GA4（556047315）、Clarity、Neon、IndexNow毎日送信
- **デザイン・動画**: `docs/design.md`。サムネA/B（3案・1案目黄・札「電池◯万円」）。**12/29〜ロゴv3固定・N1〜N3・C1/C2/C4/C7・アクセント3種を継続A/B（`longform/thumb-brand.ts`）**
- **相場**: 最多容量の中央値（容量明記）。機種冒頭は容量別・良品最安・主要店・OS対応、titleに年月
- **ページ**: 全静的（1日3回）。比較冒頭に違いの表。under-N 3機種未満・`/search`はnoindex。横動画は`lib/videos.ts`で埋込
- **保証1年**: 価格カード・`PickPair`・`/search`絞込
- **店・電池**: `lib/shops.ts`一元管理。表示店数は在庫ありのみ
- **公式値**: スペック・保証・発売日・修理代・Pencil・新品は公式確認値のみ（毎月1日見直し）
- **楽天**: 9店（`lib/shops.ts`）。別売場は公式統合（イオシス・エムモバ）
- **Yahoo! 7店・Amazon**: VC（2025875）
- **収益枠**: 回線（`ModelSimCalc`・`SimTile`・`/sim`）、買取（`/kaitori`）、`RepairOrReplace.tsx`
- **買取**: ネットオフ・にこスマ週1回（`/iphone/kaitori`）。14日停止で自動除外（モバステはPHP）
- **特集**: `/iphone/report/<月>`（1日）、`/how-long`、`/<種>/guide`、`/resale-value`、`/iphone/battery`・`bank-app`
- **YouTube**: 予約は3日後まで
- **X**: 下書きのみAI・投稿返信は手動。URLは自分リプ。表・回答7／隣村2／日常1・18時以降（`ideas/2026-12-17-x-yebisu.md`）
- **公開**: 横動画週3〜4。**ショート100本目標（1機種ずつ）**`ideas/2026-12-28-shorts.md`
- **横動画**: 広いスマホ8割・ニッチ2割。「まだ使う？」・月1 BEST5。登録・案内各3回。12/21〜逆転フック・悩み名指し終了画面・17〜18時。12/28〜次章HUD・次回アンケート・長尺テスト。12/29〜話速1.22/行間0.20・VOICEVOX継続（生声検討）`longform/README.md`
- **掲載**: iPhone・iPad・Pixel・Galaxy・Mac据置・Xperia・AQUOS・OPPO・Xiaomi・Watch3社・Surface・AirPods・Galaxy Tab
- **中古PC**: `/pc`。PC WRAP・Qualit・PC next・Be-StockはA8、他楽天

## 確認台帳（計測・判定）

| 確認日 | 確認項目 | 判断基準 |
| --- | --- | --- |
| 12/28〜1/8 | サムネ A/B（iPad・Galaxy・画面割れ・5万・2027年・銀行） | 勝者残す・5万と2027は黄先行・SE3は1/13（`ideas/2026-12-12-thumb-ab.md`） |
| 1/4 | ゲオ年末セール枠（`geo_sale`・12/13〜31） | クリック・A8成果（`ideas/2026-12-13-a8-sale-badge.md`） |
| 1/3 | Dead click・/search枠・色・直接絞り込み修正 | Clarity Dead click・pick 人数 |
| 1/5 | 登録・案内各3回（12/17〜） | 登録率0.12%・long_*流入比 |
| 1/7 | X の型（12/18〜） | 表示・フォロワー（32人基準） |
| 1/12 | /ipad・where-to-buy・/iphone・比較3本・bank-app | Bing Share（15%・23%） |
| 1/12 | 新サムネ（ロゴv3・C1/C2/C4/C7）A/B | 3〜4本分の型別勝率で確定（`ideas/2026-12-29-brand-voice-format-report.md`） |
| 1/10 | ハブ統一・`/pc`改修（12/20） | 直帰率・`/pc`クリック |
| 1/2 | 銀行の回の題変更（12/29 16時） | CTR 2.5%→4% |
| 1/6 | 17〜18時・逆転フック・終盤導線（12/21〜） | 初動・登録率・コア>0% |
| **毎月1日** | 出典確認・相場レポート | 毎回ログ |
| **毎週月** | AI 検索クエリ | 2週未回答→作成 |
| **毎朝** | GSC `gsc-queue` | 未登録のみ |

## 外部条件・期限

- 審査中: VC 3件・A8 イオシス（12/23再申請）
- 有効期限: `docs/operations.md`（最短 2027/09/26 楽天アプリ）

## 次の優先タスク

```
1. X: 投稿1本は18時以降（`ideas/x-drafts-2026-12-30.md`）
2. ショート(1日2本・1/3まで試行→1/4判定): 12/30 20時2XTUnzy0Drw→12/31 8時aIUZnLPX1ps（**16e公開後に関連動画**）→19時YaqDMbpIHhY→1/1 8時OaNhDKi8jUY・19時X8q2iMHTtgw→1/2 8時DNh8omC5jt4・19時djLTfuaDcCs→**1/3 8時hitokoto・20時se2-wareta（承認済・12/31に予約）**
3. 初売り: 公開済bIXZawy1cWI（〜1/5）
4. 16e: 12/30 18時2NEIomXBDeI（E1〜E3）／次: SE2 2027 fVGbmOALHII（非公開・設定済→1/2数字確認→1/3 18時予約）
```
