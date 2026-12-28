"""銀行アプリの回（12/27）のサムネの層。iPhone 8（使えなくなる側）と XR（更新で使える側）に ×／✓ の丸。
  写真: iPhone 8 — A13Bionic / CC BY-SA 4.0（SE 第2世代との比較写真から切り抜き・回転・明るさ）／ iPhone XR — 茅野ふたば / CC BY-SA 4.0（Wikimedia Commons）
  立ち絵: 坂本アヒル様
  python longform/thumb-bankapp-prep.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "bankapp-layers"
OUT.mkdir(exist_ok=True)
IP8 = Image.open(A / "commons" / "iphone8-gold-back-cut.png").convert("RGBA")
XR = Image.open(A / "commons" / "iphonexr-coral-cut.png").convert("RGBA")
ZUN = Image.open(A / "chara" / "zundamon-shock-talk.png").convert("RGBA")


def fit(im, h, deg=0.0, bright=1.0):
    im = im.crop(im.getbbox())
    p = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    a = p.getchannel("A")
    p = ImageEnhance.Brightness(p.convert("RGB")).enhance(bright).convert("RGBA")
    p.putalpha(a)
    return p.rotate(deg, Image.BICUBIC, expand=True)


def layer(name, items, glow=(170, 200, 255), op=0.6):
    cv = Image.new("RGBA", (1280, 720))
    for p, x, y in items:
        a = Image.new("L", (1280, 720))
        a.paste(p.getchannel("A"), (x, y))
        g = Image.new("RGBA", (1280, 720), (*glow, 0))
        g.putalpha(a.filter(ImageFilter.GaussianBlur(26)).point(lambda v: int(v * op)))
        cv = Image.alpha_composite(cv, g)
        t = Image.new("RGBA", (1280, 720))
        t.paste(p, (x, y))
        cv = Image.alpha_composite(cv, t)
    cv.save(OUT / f"{name}.png")


def badge(d, ok):
    """白フチの丸に × か ✓（4倍で描いて縮める）"""
    n = d * 4
    im = Image.new("RGBA", (n, n))
    g = ImageDraw.Draw(im)
    g.ellipse((0, 0, n - 1, n - 1), fill="#FFFFFF")
    e = n * 0.06
    g.ellipse((e, e, n - e, n - e), fill="#0F9D58" if ok else "#E11D1D")
    pts = [[(0.27, 0.52), (0.44, 0.68), (0.74, 0.35)]] if ok else [[(0.31, 0.31), (0.69, 0.69)], [(0.69, 0.31), (0.31, 0.69)]]
    w = int(n * 0.12)
    for line in pts:
        q = [(x * n, y * n) for x, y in line]
        g.line(q, fill="#FFFFFF", width=w, joint="curve")
        for x, y in q:
            g.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill="#FFFFFF")
    return im.resize((d, d), Image.LANCZOS)


def app(d, ok=None, deg=0):
    """架空の銀行アプリのアイコン（白い角丸に紺の建物）。実在の銀行のロゴは使わない。ok=False で全体に ×、ok=True で右下に ✓"""
    n = d * 4
    pad = int(n * 0.16)
    im = Image.new("RGBA", (n + pad, n + pad))
    g = ImageDraw.Draw(im)
    g.rounded_rectangle((0, 0, n - 1, n - 1), radius=int(n * 0.23), fill="#1B3FA8")
    e = int(n * 0.045)
    g.rounded_rectangle((e, e, n - e, n - e), radius=int(n * 0.19), fill="#FFFFFF")
    c = "#1B3FA8"
    f = lambda *v: tuple(int(x * n) for x in v)
    g.polygon([f(0.5, 0.1), f(0.91, 0.32), f(0.91, 0.4), f(0.09, 0.4), f(0.09, 0.32)], fill=c)
    for x in (0.13, 0.335, 0.545, 0.75):
        g.rectangle(f(x, 0.445, x + 0.12, 0.71), fill=c)
    g.rectangle(f(0.09, 0.755, 0.91, 0.86), fill=c)
    im = im.resize(((n + pad) // 4, (n + pad) // 4), Image.LANCZOS)
    if ok is False:  # アイコン全体に赤い × を重ねる（白フチ・建物が見えるよう線は細め）
        big = Image.new("RGBA", (n + pad, n + pad))
        g = ImageDraw.Draw(big)
        lo, hi = n * 0.07, n * 0.93
        for w, col in ((int(n * 0.125), "#FFFFFF"), (int(n * 0.085), "#E11D1D")):
            for q in ([(lo, lo), (hi, hi)], [(hi, lo), (lo, hi)]):
                g.line(q, fill=col, width=w)
                for x, y in q:
                    g.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=col)
        im.alpha_composite(big.resize(im.size, Image.LANCZOS))
    elif ok:
        b = badge(int(d * 0.56), ok)
        im.alpha_composite(b, (im.width - b.width, im.height - b.height))
    return im.rotate(deg, Image.BICUBIC, expand=True)


# 銀行マークはりんごマークに重ねない
z = fit(ZUN, 560)  # 顔だけ・画面の下端で切る（12/25 半分くらいの大きさに）
layer("b1", [(fit(IP8, 600, -26, 1.35), 622, 0), (app(330, False), 850, 262)], op=0.7)
layer("b2", [(fit(IP8, 600, -26, 1.4), 622, 0), (app(238, False), 740, 296), (z, 1132 - z.width // 2, 490)], glow=(60, 40, 0), op=0.45)
layer("b3", [(fit(IP8, 270, -26, 1.35), 905, 160), (fit(XR, 300, 6, 1.1), 1010, 415), (app(135, False), 1122, 235), (app(135, True), 1122, 455)], glow=(0, 0, 0), op=0.6)

# 12/28 競合の調査から: 赤の2択（B3）と入れ替える候補。B4＝機種を横に並べて ×／✓、B5＝明るい地・縦の大きい文字
IP11 = Image.open(A / "commons" / "iphone11-purple-cut.png").convert("RGBA")
SE2 = Image.open(A / "commons" / "iphone-se2-red-back-cut.png").convert("RGBA")
row = [(fit(IP8, 425, -37, 1.3), False), (fit(XR, 462, 0, 1.05), True), (fit(IP11, 462, 1.5, 1.05), True), (fit(SE2, 462, 0, 1.1), True)]
items = []
for i, (p, ok) in enumerate(row):
    cx = 60 + 145 + i * 290
    items += [(p, cx - p.width // 2, 212), (badge(132, ok), cx + 20, 196)]
layer("b4", items, glow=(255, 255, 255), op=0.5)
z5 = fit(ZUN, 900)
layer("b5", [(fit(IP8, 660, -26, 1.35), 65, 175), (app(268, False), 372, 436), (z5, 1010 - z5.width // 2, 170)], glow=(0, 40, 80), op=0.35)
