import time
import re
import requests
from bs4 import BeautifulSoup
from common import run_scraper

# robots.txt は並べ替え（sort_by）と複数の絞り込み（filter…&…filter）が付いた一覧を禁止しているので、何も付けずに開く。
# 在庫切れと小物（2,000円未満）はこちらで外す（2026-12-24）
LIST_URL = "https://ec.emcom.site/collections/iphone?page={page}"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
}
# 1件ずつ、この秒数をあけて開く。10並列で開いていたときは毎回5ページ目で 429 になっていた
INTERVAL_SEC = 2.5
_last_request = 0.0


class Refused(Exception):
    """403・429。再試行せず、その回の取得をそこでやめる"""


def polite_get(url):
    global _last_request
    wait = _last_request + INTERVAL_SEC - time.monotonic()
    if wait > 0:
        time.sleep(wait)
    try:
        response = requests.get(url, headers=HEADERS, timeout=15)
    finally:
        _last_request = time.monotonic()
    if response.status_code in (403, 429):
        raise Refused(f"HTTP {response.status_code} {url}")
    return response


def get_detail_info(url):
    try:
        response = polite_get(url)
        if response.status_code == 200:
            soup = BeautifulSoup(response.text, "html.parser")
            description = soup.select_one(".product__description")
            if not description:
                description = soup.select_one(".product-single__description")
            
            desc_text = description.text if description else ""
            
            # Network Status Extraction
            network_status = "-"
            m_status = re.search(r'利用制限[：:\s]?([〇△▲×－\-])', desc_text)
            if m_status:
                status_char = m_status.group(1)
                if status_char == '▲': network_status = '△'
                elif status_char == '－': network_status = '-'
                else: network_status = status_char
            
            # Battery Health Extraction from Description (as fallback/verification)
            battery_health = None
            if "交換済" in desc_text or "バッテリー100" in desc_text or "新品バッテリー" in desc_text:
                battery_health = 100
            else:
                m_battery = re.search(r'(?:最大容量|残量)[：:\s]?(\d+)%', desc_text)
                if m_battery:
                    battery_health = int(m_battery.group(1))

            return {
                'networkStatus': network_status,
                'batteryHealthFromDesc': battery_health
            }
    except Refused:
        raise
    except Exception as e:
        print(f"    Error fetching detail {url}: {e}")
    return {'networkStatus': "-", 'batteryHealthFromDesc': None}

def parse_mmoba_html(html_content):
    soup = BeautifulSoup(html_content, "html.parser")
    raw_items = []
    
    li_items = soup.select("li.grid__item")
    if not li_items:
        return []
        
    for li in li_items:
        # Title and URL
        title_tag = li.select_one(".card__heading a.full-unstyled-link")
        if not title_tag:
            continue
            
        raw_name = title_tag.text.strip()
        url = "https://ec.emcom.site" + title_tag['href']
        
        # 在庫切れ（Shopify の標準テーマの印）
        badge = " ".join(b.get_text(strip=True) for b in li.select(".card__badge"))
        if li.select_one(".price--sold-out") or re.search(r"売り切れ|在庫切れ|sold\s*out", badge, re.IGNORECASE):
            continue

        # Price
        price_tag = li.select_one(".price-item--regular")
        price = 0
        if price_tag:
            p_text = re.sub(r'[^\d]', '', price_tag.text)
            try:
                price = int(p_text)
            except:
                pass
        
        if price < 2000: # Filter out accessories
            continue

        # Data parsing from title
        # Example: "iPhone 15 128GB ブルー ランクB"
        
        model_name = "iPhone"
        storage = 0
        color = "不明"
        rank = "不明"
        
        # Storage
        m_storage = re.search(r'(\d+)(GB|TB)', raw_name)
        if m_storage:
            val = int(m_storage.group(1))
            storage = val * 1024 if m_storage.group(2) == 'TB' else val
            
        # Model Name
        # Handle "iPhone14" -> "iPhone 14", "12mini" -> "12 mini"
        m_model = re.search(r'(iPhone\s?(\d+e?|X[SR]?|SE|Air|Duo|8|7)\s?(Pro\sMax|Pro|Plus|mini)?)', raw_name, re.IGNORECASE)
        if m_model:
            full_model = m_model.group(1).strip()
            # 正規化: iPhone[スペース]モデル番号[スペース]サフィックス
            # 1. iPhone[スペース]モデル番号
            full_model = re.sub(r'iPhone\s?(\d+e?|X[SR]?|SE|Air|Duo|8|7)', r'iPhone \1', full_model, flags=re.IGNORECASE)
            # 2. モデル番号[スペース]サフィックス
            full_model = re.sub(r'(\d+e?|X[SR]?|SE|Air|Duo|8|7)\s?(Pro\sMax|Pro|Plus|mini)', r'\1 \2', full_model, flags=re.IGNORECASE)
            # 「Pro MAX」のような大文字の表記ゆれをカタログの名前にそろえる
            full_model = re.sub(r'\bPro\s+Max\b', 'Pro Max', full_model, flags=re.IGNORECASE)
            model_name = full_model
            
            # SE generation normalization
            if "SE3" in raw_name or ("SE" in model_name and "第3世代" in raw_name):
                model_name = "iPhone SE (第3世代)"
            elif "SE2" in raw_name or ("SE" in model_name and "第2世代" in raw_name):
                model_name = "iPhone SE (第2世代)"
            elif "SE" in model_name and "(第" not in model_name:
                if "SE3" in raw_name: model_name = "iPhone SE (第3世代)"
        
        # Rank
        m_rank = re.search(r'(?:ランク|中古)([SABCDJ])', raw_name.upper())
        if not m_rank:
            m_rank = re.search(r'([SABCDJ])ランク', raw_name.upper())
            
        if m_rank:
            rank = m_rank.group(1)
        
        # Battery Health
        battery_health = None
        if "交換済" in raw_name or "バッテリー100" in raw_name:
            battery_health = 100
        else:
            m_battery = re.search(r'(\d+)%', raw_name)
            if m_battery:
                battery_health = int(m_battery.group(1))

        # Color and Network Status from title
        network_status_from_title = None
        if m_storage:
            parts = raw_name.split(m_storage.group(0))
            if len(parts) > 1:
                after_storage = parts[1].strip()
                # Split by space and look for color/network status
                words = after_storage.split()
                for word in words:
                    word = word.strip()
                    if not word: continue
                    
                    # Check for network restriction symbols
                    m_status = re.search(r'([〇△▲×－\-])', word)
                    if m_status:
                        status_char = m_status.group(1)
                        if status_char == '▲': network_status_from_title = '△'
                        elif status_char == '－': network_status_from_title = '-'
                        else: network_status_from_title = status_char
                        continue

                    if any(x in word for x in ["ランク", "中古", "SIMフリー", "バッテリー", "交換済", "限定", "保証"]):
                        continue
                    if color == "不明":
                        color = word
                    
        raw_items.append({
            'manufacturer': 'Apple',
            'modelName': model_name,
            'storage': storage,
            'color': color,
            'conditionRank': rank,
            'batteryHealth': battery_health,
            'networkStatusFromTitle': network_status_from_title,
            'simUnlocked': True, # Em-moba usually sells SIM-free/unlocked
            'carrier': None, # Set to None to display as "SIMフリー" in UI (like NicoSuma)
            'price': price,
            'url': url,
            'shopName': 'エムモバ'
        })
        
    return raw_items


def apply_details(item, details):
    # If details confirm 100% or replaced, use it
    if details.get('batteryHealthFromDesc') == 100:
        item['batteryHealth'] = 100
    elif item['batteryHealth'] is None and details.get('batteryHealthFromDesc'):
        item['batteryHealth'] = details.get('batteryHealthFromDesc')

    item['networkStatus'] = details['networkStatus']
    # If title had status and detail has "-", prefer title status
    if item.get('networkStatusFromTitle') and (item['networkStatus'] == "-" or not item['networkStatus']):
        item['networkStatus'] = item['networkStatusFromTitle']

    if item.get('conditionRank') == 'S':
        item['batteryHealth'] = 100


def needs_detail(item):
    """題名だけで電池と利用制限が分かる商品は、商品ページを開かない"""
    battery_known = item['batteryHealth'] is not None or item['conditionRank'] == 'S'
    return not (battery_known and item.get('networkStatusFromTitle'))


def scrape_mmoba(max_pages=20):
    print("Starting scraper for Em-moba...")

    all_items = []
    seen = set()
    refused = False
    for page in range(1, max_pages + 1):
        try:
            print(f"  Fetching Page {page}...")
            response = polite_get(LIST_URL.format(page=page))
            response.raise_for_status()
        except Refused as e:
            print(f"::warning::エムモバ: 一覧の {page} ページ目で断られたので、ここまでの分だけにする（{e}）")
            refused = True
            break
        except Exception as e:
            print(f"  Error on Page {page}: {e}")
            break
        items = [i for i in parse_mmoba_html(response.text) if i['url'] not in seen]
        seen.update(i['url'] for i in items)
        print(f"  Page {page}: Found {len(items)} items")
        all_items.extend(items)
        if not re.search(rf"[?&;]page={page + 1}(?!\d)", response.text):
            break

    targets = [i for i in all_items if needs_detail(i)]
    print(f"  Fetching details for {len(targets)} of {len(all_items)} items...")
    no_details = {'networkStatus': "-", 'batteryHealthFromDesc': None}
    for item in all_items:
        details = no_details
        if not refused and needs_detail(item):
            try:
                details = get_detail_info(item['url'])
            except Refused as e:
                print(f"::warning::エムモバ: 商品ページで断られたので、残りは題名の情報だけにする（{e}）")
                refused = True
        apply_details(item, details)

    print(f"Finished scraping. Total items found: {len(all_items)}")
    return all_items


if __name__ == "__main__":
    run_scraper("エムモバ", lambda limit: scrape_mmoba(max_pages=limit), 20)
