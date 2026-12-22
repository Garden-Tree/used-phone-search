"""5万円6台回（12/25）のサムネの層。iPhone 13（ブルー）と Pixel 8（Rose）の背面を2台並べる。
  写真: iPhone 13 — Daniel Romero（@rmrdnl）/ Unsplash License ／ Pixel 8 — IXTA9839 / CC BY-SA 4.0（Wikimedia Commons）
  立ち絵: 坂本アヒル様
  python longform/thumb-under50k-prep.py
"""
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "under50k-layers"
OUT.mkdir(exist_ok=True)
IP = Image.open(A / "stock-photo" / "iphone13-blue-cut2.png").convert("RGBA")
PX = Image.open(A / "commons" / "pixel8-rose-cut.png").convert("RGBA")
ZUN = Image.open(A / "chara" / "zundamon-surprised-talk.png").convert("RGBA")


def fit(im, h, deg=0.0, bright=1.0):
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


# U1 紺: 2台を大きく重ねる
layer("u1", [(fit(IP, 560, 7, 1.35), 800, 14), (fit(PX, 540, -7, 1.12), 960, 130)])
# U2 黄: 2台＋右下にずんだもん
z = ZUN.crop(ZUN.getbbox())
z = z.resize((round(z.width * 560 / z.height), 560), Image.LANCZOS)
layer("u2", [(fit(IP, 500, 7, 1.25), 800, 20), (fit(PX, 500, -7, 1.08), 975, 24), (z, 1280 - z.width + 30, 350)], glow=(60, 40, 0), op=0.45)
# U3 赤: 帯の右に1台ずつ（帯の高さに合わせる）
layer("u3", [(fit(IP, 640, -8, 1.3), 935, 30), (fit(PX, 640, -8, 1.12), 950, 370)], glow=(0, 0, 0), op=0.6)
print("ずんだもん", z.size)
