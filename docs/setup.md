# ローカル開発セットアップ

前提環境: Node.js 20+（GitHub Actions は 24）・Python 3.9+・Docker・Git

```bash
# .env（ローカルの Docker DB 用。※リポジトリの既存 .env は本番 DB を指しているため注意）
DATABASE_URL="postgresql://user:password@localhost:5432/used_phone_db?schema=public"

docker compose up -d
npx prisma db push
npm install
npm run dev            # http://localhost:3000

cd scraper
python -m venv venv
.\venv\Scripts\activate          # Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
python run_all_scrapers.py       # 個別実行の例: python nicosuma_scraper.py
```

- 本番ビルド時はワークフローから `NEXT_PUBLIC_SITE_URL`（未設定時は `localhost:3000`）と `NEXT_PUBLIC_GA_ID`（未設定時は GA 無効）が渡される。
- 楽天の在庫データは IP 制限のためローカル環境からは取得できない。全体の仕組みは `docs/operations.md` を参照。

## よくあるつまずき

- **DB に接続できない**: `docker ps` でコンテナ稼働を確認し、`.env` の `DATABASE_URL` を見直す。
- **価格推移グラフが表示されない**: `PriceSnapshot` に2日分以上のデータが必要（`npm run snapshot:prices` を実行）。
- **定期実行が止まっている**: リポジトリに60日間コミットがないと GitHub Actions のスケジュール実行が自動無効化される。Actions タブから再度有効化する。
- **「洗い替えを中止しました」が出る**: 取得件数が既存の50%未満になると安全装置（`ensure_safe_to_replace`）が働く。意図的な実行なら `FORCE_REPLACE=1` を付けて実行する。
- **`npx eslint .` で大量のエラーが出る**: Python の `venv` ディレクトリまで検査してしまうため。`npx eslint app lib scripts` のように対象を絞って実行する。
