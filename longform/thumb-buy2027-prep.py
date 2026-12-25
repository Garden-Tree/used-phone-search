"""2027年に買う回のサムネの層（12/25）。17 Pro Max（下がった側）と 13（動かない側）。
  写真: Cosmic Orange iPhone 17 Pro Max — Ahmad Ali Karim / CC0（Wikimedia Commons）／ iPhone 13 — Daniel Romero（@rmrdnl）/ Unsplash License
  立ち絵: 坂本アヒル様
  python longform/thumb-buy2027-prep.py
"""
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "buy2027-layers"
OUT.mkdir(exist_ok=True)
PM = Image.open(A / "commons" / "iphone17promax-orange-cut.png").convert("RGBA")
IP13 = Image.open(A / "stock-photo" / "iphone13-blue-cut2.png").convert("RGBA")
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


z = fit(ZUN, 1000)  # 顔だけ入るように大きくして、首から下は画面の外へ
layer("w1", [(fit(PM, 780, -6, 1.1), 770, 36)], op=0.75)
layer("w2", [(fit(IP13, 640, 6, 1.35), 790, -40), (z, 1028 - z.width // 2, 304)], glow=(60, 40, 0), op=0.45)
layer("w3", [(fit(IP13, 500, 5, 1.35), 985, -20), (fit(PM, 480, -5, 1.1), 985, 270)], glow=(0, 0, 0), op=0.6)
