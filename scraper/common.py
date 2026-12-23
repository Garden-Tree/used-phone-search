"""
スクレイパー共通の処理

- DB 接続情報の読み込み（環境変数 DATABASE_URL → なければプロジェクト直下の .env）
- ショップ単位の洗い替え（安全チェック → DELETE → 一括 INSERT を1トランザクションで）
- 各スクレイパーの main（引数の取得数 → 取得 → 洗い替え → 失敗時は exit 1）

新しいスクレイパーは、商品の dict のリストを返す関数を書き、`run_scraper(ショップ名, 関数, 既定の取得数)` を呼ぶだけでよい。
商品の dict のキーは INSERT_COLUMNS を参照（isSoldOut は省略可）。
"""
import os
import re
import sys
from urllib.parse import urlparse

import psycopg2
from psycopg2.extras import execute_values

# 既存件数に対する新規件数の下限比率。環境変数 MIN_REPLACE_RATIO で上書き可能
DEFAULT_MIN_RATIO = 0.5
# 既存件数がこれ未満なら比較しない（初回実行・小規模ショップ向け）
MIN_EXISTING_TO_CHECK = 20

INSERT_COLUMNS = [
    "manufacturer", "modelName", "storage", "color", "conditionRank", "batteryHealth",
    "networkStatus", "simUnlocked", "carrier", "shopName", "price", "url", "isSoldOut",
]

# iPad の Wi-Fi モデルの carrier の値（lib/rakutenIpad.ts の WIFI_MODEL と同じ）
WIFI_MODEL = "Wi-Fiモデル"


class ReplaceGuardError(Exception):
    pass


def clean_database_url(url: str) -> str:
    """Prisma 用の DATABASE_URL から psycopg2 が解釈できないクエリパラメータを除く"""
    if not url:
        return url
    url = url.strip('"').strip("'")
    parsed = urlparse(url)
    port = f":{parsed.port}" if parsed.port else ""
    return f"{parsed.scheme}://{parsed.username}:{parsed.password}@{parsed.hostname}{port}{parsed.path}"


def load_database_url() -> str:
    """環境変数 DATABASE_URL、なければプロジェクト直下の .env から読む"""
    url = os.environ.get("DATABASE_URL")
    if not url:
        env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")
        try:
            with open(env_path, "r", encoding="utf-8") as f:
                for line in f:
                    if line.startswith("DATABASE_URL="):
                        url = line.split("=", 1)[1].strip()
                        break
        except OSError as e:
            raise RuntimeError(f".env を読めませんでした: {e}") from e
    if not url:
        raise RuntimeError("DATABASE_URL が環境変数にも .env にもありません")
    return clean_database_url(url)


# Google Pixel（2026-09-30〜）。機種名は Google の表記（"Pixel 8a" "Pixel 9 Pro Fold"）にそろえる。
# 掲載するのはアップデート保証の対象の Pixel 6 以降（Google「Pixel のアップデート保証期間」）。一覧は lib/pixelCatalog.ts と同じ
PIXEL_MODELS = {
    "Pixel 6", "Pixel 6 Pro", "Pixel 6a", "Pixel 7", "Pixel 7 Pro", "Pixel 7a", "Pixel Fold",
    "Pixel 8", "Pixel 8 Pro", "Pixel 8a", "Pixel 9", "Pixel 9 Pro", "Pixel 9 Pro XL", "Pixel 9 Pro Fold", "Pixel 9a",
    "Pixel 10", "Pixel 10 Pro", "Pixel 10 Pro XL", "Pixel 10 Pro Fold", "Pixel 10a",
    "Pixel 11", "Pixel 11 Pro", "Pixel 11 Pro XL", "Pixel 11 Pro Fold",
}
# 容量が1種類しかなく、商品名に容量が書かれないことがある機種（Google の技術仕様: 6a・7a は 128GB のみ）
PIXEL_ONLY_STORAGE = {"Pixel 6a": 128, "Pixel 7a": 128}

_PIXEL_RE = re.compile(r"Pixel\s?(\d{1,2})\s?(a|Pro\s?Fold|Pro\s?XL|Pro)?(?![0-9A-Za-z])", re.IGNORECASE)


def canonical_pixel_model(raw_name: str):
    """商品名から Pixel の機種名を返す。Pixel 5a 以前・読み取れないものは None"""
    m = _PIXEL_RE.search(raw_name)
    if m:
        variant = (m.group(2) or "").lower().replace(" ", "")
        suffix = {"": "", "a": "a", "pro": " Pro", "proxl": " Pro XL", "profold": " Pro Fold"}[variant]
        name = f"Pixel {int(m.group(1))}{suffix}"
    elif re.search(r"Pixel\s?Fold", raw_name, re.IGNORECASE):
        name = "Pixel Fold"
    else:
        return None
    return name if name in PIXEL_MODELS else None


# Samsung Galaxy（2026-09-30〜）。機種名は Samsung の表記（"Galaxy S24 Ultra" "Galaxy Z Fold7" "Galaxy A55 5G"）にそろえる。
# 載せるのは 2022年以降の機種のうち、中古在庫が出ているもの。一覧は lib/galaxyCatalog.ts と同じ
GALAXY_MODELS = {
    "Galaxy S26 Ultra", "Galaxy S26+", "Galaxy S26", "Galaxy S25 Ultra", "Galaxy S25",
    "Galaxy S24 Ultra", "Galaxy S24", "Galaxy S24 FE", "Galaxy S23 Ultra", "Galaxy S23", "Galaxy S22 Ultra", "Galaxy S22",
    "Galaxy Z Fold8 Ultra", "Galaxy Z Fold8", "Galaxy Z Fold7", "Galaxy Z Fold6", "Galaxy Z Fold5", "Galaxy Z Fold4",
    "Galaxy Z Flip8", "Galaxy Z Flip7", "Galaxy Z Flip6", "Galaxy Z Flip5", "Galaxy Z Flip4",
    "Galaxy A57 5G", "Galaxy A55 5G", "Galaxy A54 5G", "Galaxy A53 5G", "Galaxy A25 5G", "Galaxy A23 5G",
}

_GALAXY_RE = re.compile(
    r"Galaxy\s?(?:"
    r"(?P<s>S)\s?(?P<sn>\d{2})\s?(?P<sv>Ultra|FE|\+|Plus)?"
    r"|Z\s?(?P<z>Fold|Flip)\s?(?P<zn>\d)\s?(?P<zv>Ultra)?"
    r"|(?P<a>A)\s?(?P<an>\d{2})\s?(?P<a5>5G)?"
    r")(?![0-9A-Za-z])",
    re.IGNORECASE,
)


# 容量が1種類しかない型番（キャリア版など）。商品名に容量が書かれないとき（イオシス・ダイワン）はこれで補う。
# 2026-09-30 に各社の公式ページで確認（docomo・au・SoftBank・Y!mobile・楽天モバイル・Samsung Japan の仕様ページ）。
# 型番が書かれていない・ここにない型番で容量もないものは入れない
GALAXY_CODE_STORAGE = {
    "SC-53F": 64, "SCG33": 64, "SM-A253C": 64, "SM-A253Z": 64,  # Galaxy A25 5G（docomo・au・楽天モバイル・Y!mobile/SoftBank）
    "SC-53E": 128,  # Galaxy A55 5G（docomo）
    "SC-54G": 128, "SM-A576Q": 128,  # Galaxy A57 5G（docomo・SIM フリー）
    "SC-53D": 128, "SCG21": 128,  # Galaxy A54 5G（docomo・au・2026-12-23 公式確認）
    "SC-53C": 128, "SCG15": 128,  # Galaxy A53 5G（docomo・au・2026-12-23 公式確認）
    "SCG18": 64,  # Galaxy A23 5G（au）
    "SCG30": 128,  # Galaxy S24 FE（au）
    "SM-S931Z": 256,  # Galaxy S25（SoftBank）
    "SC-51C": 256, "SCG13": 256,  # Galaxy S22（docomo・au・2026-12-23 公式確認）
    "SC-52C": 256, "SCG14": 256,  # Galaxy S22 Ultra（docomo・au・2026-12-23 公式確認）
    "SC-54C": 128,  # Galaxy Z Flip4（docomo）
    "SM-F766Z": 256,  # Galaxy Z Flip7（SoftBank）
    "SC-55C": 256, "SCG16": 256,  # Galaxy Z Fold4（docomo・au）
}


def galaxy_storage_from_code(raw_name: str) -> int:
    """商品名の型番（SC-53F・SCG33・SM-A253Z など）から容量を引く。わからなければ 0"""
    for code in re.findall(r"\b(SC-?\d{2}[A-Z]|SCG\d{2}|SM-[A-Z]\d{3}[A-Z])", raw_name):
        code = code if code.startswith(("SCG", "SM-")) or "-" in code else code[:2] + "-" + code[2:]
        if code in GALAXY_CODE_STORAGE:
            return GALAXY_CODE_STORAGE[code]
    return 0


def canonical_galaxy_model(raw_name: str):
    """商品名から Galaxy の機種名を返す。カタログにない機種（2021年以前など）・読み取れないものは None"""
    m = _GALAXY_RE.search(raw_name)
    if not m:
        return None
    if m.group("s"):
        variant = {"": "", "ultra": " Ultra", "fe": " FE", "+": "+", "plus": "+"}[(m.group("sv") or "").lower()]
        name = f"Galaxy S{m.group('sn')}{variant}"
    elif m.group("z"):
        name = f"Galaxy Z {m.group('z').capitalize()}{m.group('zn')}" + (" Ultra" if m.group("zv") else "")
    else:
        name = f"Galaxy A{m.group('an')} 5G"
    return name if name in GALAXY_MODELS else None


def is_iphone_13_or_later(model_name: str) -> bool:
    """iPhone 13 以降（SE 第3世代含む）か。2021年10月以降の発売モデルは原則 SIM ロックなしで売られている"""
    if re.search(r"iPhone\s?(1[3-9]|Air|Duo)", model_name, re.IGNORECASE):
        return True
    return "SE" in model_name and "第3世代" in model_name


def ensure_safe_to_replace(cur, shop_name: str, new_count: int) -> None:
    """新規取得件数が既存件数より大幅に少ない場合は ReplaceGuardError を送出する。
    スクレイピングが途中で打ち切られた（WAF・タイムアウト等）ときに、少数の結果で在庫を丸ごと消さないため。
    FORCE_REPLACE=1 でチェックを無効化できる。"""
    if os.environ.get("FORCE_REPLACE") == "1":
        return

    cur.execute('SELECT COUNT(*) FROM "DeviceInventory" WHERE "shopName" = %s', (shop_name,))
    existing_count = cur.fetchone()[0]
    if existing_count < MIN_EXISTING_TO_CHECK:
        return

    min_ratio = float(os.environ.get("MIN_REPLACE_RATIO", DEFAULT_MIN_RATIO))
    if new_count < existing_count * min_ratio:
        raise ReplaceGuardError(
            f"[{shop_name}] 取得件数 {new_count} 件が既存 {existing_count} 件の "
            f"{int(min_ratio * 100)}% 未満のため、洗い替えを中止しました（既存データは保持）。"
            f"強制的に置き換える場合は FORCE_REPLACE=1 を指定してください。"
        )


def replace_shop_inventory(shop_name: str, items: list[dict]) -> None:
    """ショップの在庫を洗い替える（1トランザクション。失敗時はロールバックして例外を投げる）"""
    conn = psycopg2.connect(load_database_url())
    try:
        with conn:  # 正常終了で commit、例外で rollback
            with conn.cursor() as cur:
                ensure_safe_to_replace(cur, shop_name, len(items))
                print(f"Deleting old '{shop_name}' data...")
                cur.execute('DELETE FROM "DeviceInventory" WHERE "shopName" = %s', (shop_name,))

                print(f"Inserting {len(items)} new items...")
                columns = ", ".join(f'"{c}"' for c in INSERT_COLUMNS)
                values = [
                    tuple(item.get("isSoldOut", False) if c == "isSoldOut" else item.get(c) for c in INSERT_COLUMNS)
                    for item in items
                ]
                placeholders = ", ".join(["%s"] * len(INSERT_COLUMNS))
                execute_values(
                    cur,
                    f'INSERT INTO "DeviceInventory" ("id", {columns}, "createdAt", "updatedAt") VALUES %s',
                    values,
                    template=f"(gen_random_uuid(), {placeholders}, NOW(), NOW())",
                )
        print("Database update complete! 洗い替え完了。")
    finally:
        conn.close()


def run_scraper(shop_name: str, scrape, default_limit: int) -> None:
    """スクレイパーの main。第1引数を取得数（ページ数など）として scrape(limit) を呼び、結果で洗い替える。
    0件・取得失敗・DB エラーはいずれも exit 1（run_all_scrapers.py 経由で GitHub Actions を失敗にする）"""
    print(f"--- {shop_name} スクレイピング開始 ---")
    limit = default_limit
    if len(sys.argv) > 1:
        try:
            limit = int(sys.argv[1])
        except ValueError:
            pass

    try:
        items = scrape(limit)
    except Exception as e:
        print(f"Scraping failed: {e}")
        sys.exit(1)

    if not items:
        print("No items found. Exiting.")
        sys.exit(1)

    try:
        replace_shop_inventory(shop_name, items)
    except Exception as e:
        print(f"Database error occurred. Rollback executed: {e}")
        sys.exit(1)

    print("--- スクレイピング処理完了 ---")


# 取得が止まった店の在庫を隠すまでの時間。スクレイパーは6時間ごとなので、2周期続けて取れなかったら隠す
# （公式サイトの休止・全体の障害で買えない商品を出し続けないため。2026-10-23 ダイワンテレコムの休止・イオシスの 503）
STALE_HIDE_HOURS = 12


def hide_stale_inventory(shop_names: list[str]) -> None:
    """最終更新が STALE_HIDE_HOURS より古い店の在庫を隠す（isSoldOut = true。行は消さない）。
    取得が戻れば replace_shop_inventory の洗い替えで自動的に表示に戻る。画面の店数は表示中の在庫がある店だけ数える（lib/activeShops.ts）"""
    conn = psycopg2.connect(load_database_url())
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute(
                    'SELECT "shopName" FROM "DeviceInventory" WHERE "shopName" = ANY(%s) '
                    "GROUP BY \"shopName\" HAVING MAX(\"updatedAt\") < (NOW() AT TIME ZONE 'UTC') - make_interval(hours => %s)",
                    (shop_names, STALE_HIDE_HOURS),
                )
                stale = [r[0] for r in cur.fetchall()]
                for shop in stale:
                    cur.execute(
                        'UPDATE "DeviceInventory" SET "isSoldOut" = true WHERE "shopName" = %s AND "isSoldOut" = false',
                        (shop,),
                    )
                    if cur.rowcount:
                        print(f"::warning::{shop}: {STALE_HIDE_HOURS}時間以上取得できていないので在庫 {cur.rowcount} 件を隠した（取得が戻れば自動で表示）")
    finally:
        conn.close()
