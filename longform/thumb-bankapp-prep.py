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


z = fit(ZUN, 1000)  # 顔だけ入るように大きく
layer("b1", [(fit(IP8, 600, -26, 1.35), 622, 0), (badge(250, False), 905, 330)], op=0.7)
layer("b2", [(fit(IP8, 440, -26, 1.4), 690, -60), (z, 1028 - z.width // 2, 304)], glow=(60, 40, 0), op=0.45)
layer("b3", [(fit(IP8, 270, -26, 1.35), 905, 160), (fit(XR, 300, 6, 1.1), 1010, 415)], glow=(0, 0, 0), op=0.6)
