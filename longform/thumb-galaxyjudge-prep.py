"""横動画 2026-12-21-galaxy-judge のサムネ層（assets/galaxyjudge-layers/）を作る。
  python longform/thumb-galaxyjudge-prep.py
材料: longform/assets/commons/galaxy-s24-series-keen.jpg（可恩Ke En / CC BY 3.0 / Wikimedia Commons）
      longform/assets/chara/zundamon-surprised.png（ずんだもん立ち絵：坂本アヒル様）
rembg なしで、中央の Galaxy S24 Ultra（直線的な四角い本体・暗い背景）を輝度マスク＋4辺の直線フィット（4倍アンチエイリアス）で切り抜く。
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

HERE = Path(__file__).resolve().parent
SRC = HERE / "assets" / "commons" / "galaxy-s24-series-keen.jpg"
ZUN = HERE / "assets" / "chara" / "zundamon-surprised.png"
OUT = HERE / "assets" / "galaxyjudge-layers"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1280, 720


def line_intersect(l1, l2):
    # l = (a, b, c) where a*x + b*y = c
    a1, b1, c1 = l1
    a2, b2, c2 = l2
    det = a1 * b2 - a2 * b1
    return ((c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det)


def fit_line_x_of_y(ys, xs):
    m, b = np.polyfit(ys, xs, 1)  # x = m*y + b
    return (1.0, -m, b)


def fit_line_y_of_x(xs, ys):
    m, b = np.polyfit(xs, ys, 1)  # y = m*x + b
    return (-m, 1.0, b)


def cut_center_s24u() -> Image.Image:
    im = Image.open(SRC).convert("RGB")
    iw, ih = im.size
    # 中央の Galaxy S24 Ultra を少し余裕を持って切り出す
    x0, y0, x1, y1 = round(iw * 0.37), round(ih * 0.08), round(iw * 0.64), round(ih * 0.90)
    crop = im.crop((x0, y0, x1, y1))
    arr = np.asarray(crop, dtype=np.float32)
    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    # 明るい本体（背景の暗い展示ケースとの境界は輝度 115 付近でくっきり分かれる）
    mask = lum > 115
    ch, cw = mask.shape

    # 左辺・右辺: 縦の中央付近（25%〜75%）の最初/最後の True の x を直線フィット
    ys_lr, xs_l, xs_r = [], [], []
    for y in range(round(ch * 0.25), round(ch * 0.78)):
        idx = np.where(mask[y])[0]
        if len(idx) > 40:
            ys_lr.append(y)
            xs_l.append(idx[0])
            xs_r.append(idx[-1])
    # ロバストに外れ値（カメラ影やスタンド反射）を除外: 中央値±4px
    ys_lr = np.array(ys_lr, dtype=np.float64)
    xs_l = np.array(xs_l, dtype=np.float64)
    xs_r = np.array(xs_r, dtype=np.float64)
    def rob_x(ys, xs):
        m, b = np.polyfit(ys, xs, 1)
        res = np.abs(xs - (m * ys + b))
        keep = res < max(3.0, np.median(res) * 2.5)
        return fit_line_x_of_y(ys[keep], xs[keep])
    l_left = rob_x(ys_lr, xs_l)
    l_right = rob_x(ys_lr, xs_r)

    # 上辺・下辺: 横の中央付近（25%〜75% の本体内）で上端・下端の y をフィット
    xs_tb, ys_t, ys_b = [], [], []
    for x in range(round(cw * 0.22), round(cw * 0.76)):
        idx = np.where(mask[:, x])[0]
        if len(idx) > 100:
            xs_tb.append(x)
            ys_t.append(idx[0])
            ys_b.append(idx[-1])
    xs_tb = np.array(xs_tb, dtype=np.float64)
    ys_t = np.array(ys_t, dtype=np.float64)
    ys_b = np.array(ys_b, dtype=np.float64)
    def rob_y(xs, ys):
        m, b = np.polyfit(xs, ys, 1)
        res = np.abs(ys - (m * xs + b))
        keep = res < max(3.0, np.median(res) * 2.5)
        return fit_line_y_of_x(xs[keep], ys[keep])
    l_top = rob_y(xs_tb, ys_t)
    l_bot = rob_y(xs_tb, ys_b)

    tl = line_intersect(l_left, l_top)
    tr = line_intersect(l_right, l_top)
    br = line_intersect(l_right, l_bot)
    bl = line_intersect(l_left, l_bot)
    # わずかに内側（1.5px）に寄せて背景のにじみを消す
    cx = (tl[0] + tr[0] + br[0] + bl[0]) / 4
    cy = (tl[1] + tr[1] + br[1] + bl[1]) / 4
    poly = []
    for i, (px, py) in enumerate((tl, tr, br, bl)):
        # 下辺（i=2,3）は展示台の反射がわずかに乗るので 12px 内側へ
        if i in (2, 3):
            py -= 12.0
        vx, vy = px - cx, py - cy
        d = (vx * vx + vy * vy) ** 0.5
        s = (d - 2.0) / d
        poly.append((cx + vx * s, cy + vy * s))

    print(f"S24 Ultra corners (crop {cw}x{ch}):", [(round(x, 1), round(y, 1)) for x, y in poly])

    # 4倍スーパーサンプリングでなめらかなアンチエイリアス角マスクを生成
    SS = 4
    big = Image.new("L", (cw * SS, ch * SS), 0)
    ImageDraw.Draw(big).polygon([(x * SS, y * SS) for x, y in poly], fill=255)
    alpha = big.resize((cw, ch), Image.LANCZOS)

    rgb = ImageEnhance.Brightness(crop).enhance(1.10)
    rgb = ImageEnhance.Contrast(rgb).enhance(1.14)
    rgb = ImageEnhance.Color(rgb).enhance(1.06)
    cut = rgb.convert("RGBA")
    cut.putalpha(alpha)

    bbox = cut.getbbox()
    if bbox:
        cut = cut.crop(bbox)
    rot = cut.rotate(-8, resample=Image.BICUBIC, expand=True)
    rb = rot.getbbox()
    return rot.crop(rb) if rb else rot


def fit_place(img: Image.Image, target_h: int, cx: int, cy: int, canvas: Image.Image, glow: bool = False):
    scale = target_h / img.height
    im = img.resize((round(img.width * scale), target_h), Image.LANCZOS)
    x = cx - im.width // 2
    y = cy - im.height // 2
    if glow:
        a = im.split()[3].filter(ImageFilter.GaussianBlur(18))
        sh = Image.new("RGBA", im.size, (180, 200, 255, 0))
        sh.putalpha(a.point(lambda p: round(p * 0.28)))
        canvas.alpha_composite(sh, (x, y))
    canvas.alpha_composite(im, (x, y))


def place_tl(img: Image.Image, scale: float, x: int, y: int, canvas: Image.Image):
    im = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    canvas.alpha_composite(im, (x, y))


phone = cut_center_s24u()
zun = Image.open(ZUN).convert("RGBA")

# GJ1: 紺グラデ用（右に大きく）
c = Image.new("RGBA", (W, H))
fit_place(phone, 660, 1080, 360, c, glow=True)
c.save(OUT / "gj-big.png")

# GJ2: 黄背景用（端末 650px 維持・ずんだもんをやや大きく下に）
c = Image.new("RGBA", (W, H))
fit_place(phone, 650, 1060, 345, c, glow=False)
place_tl(zun, 0.68, 945, 405, c)
c.save(OUT / "gj-zun.png")

# GJ3: 赤グラデ＋2段帯カード用（端末を大きく右端へ配置）
c = Image.new("RGBA", (W, H))
fit_place(phone, 665, 1105, 360, c, glow=True)
c.save(OUT / "gj-card.png")

for n in ("gj-big", "gj-zun", "gj-card"):
    p = OUT / f"{n}.png"
    print(p, Image.open(p).getbbox())
