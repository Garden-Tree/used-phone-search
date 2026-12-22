"""SE から替える回（12/26）のサムネの層。ホームボタンの見える iPhone SE（第3世代・赤の前面）が主役、赤い丸でボタンを囲む。
  写真: iPhone SE 3rd Gen — Toad40 / CC BY-SA 4.0（Wikimedia Commons）／ iPhone 13 — Daniel Romero（@rmrdnl）/ Unsplash License
  立ち絵: 坂本アヒル様
  python longform/thumb-seswitch-prep.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "seswitch-layers"
OUT.mkdir(exist_ok=True)
SE = Image.open(A / "commons" / "iphone-se3-front-red-cut.png").convert("RGBA")
IP13 = Image.open(A / "stock-photo" / "iphone13-blue-cut2.png").convert("RGBA")
ZUN = Image.open(A / "chara" / "zundamon-surprised-talk.png").convert("RGBA")
# ホームボタンの中心（切り抜きの幅・高さに対する割合）に赤い丸
_k = 3
_o = Image.new("RGBA", (SE.width * _k, SE.height * _k))
_cx, _cy, _r = SE.width * 0.507 * _k, SE.height * 0.868 * _k, SE.width * 0.142 * _k
ImageDraw.Draw(_o).ellipse((_cx - _r, _cy - _r, _cx + _r, _cy + _r), outline=(255, 30, 30, 255), width=34 * _k)


def fit(im, h, deg=0.0, bright=1.0):
    p = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    a = p.getchannel("A")
    p = ImageEnhance.Brightness(p.convert("RGB")).enhance(bright).convert("RGBA")
    p.putalpha(a)
    return p.rotate(deg, Image.BICUBIC, expand=True)


def se(h, deg, bright):
    p = fit(SE, h, 0, bright)
    p = Image.alpha_composite(p, _o.resize(p.size, Image.LANCZOS))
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


z = ZUN.crop(ZUN.getbbox())
z = z.resize((round(z.width * 350 / z.height), 350), Image.LANCZOS)
layer("s1", [(se(600, -5, 1.9), 770, 50)], op=0.9)
layer("s2", [(se(480, -5, 1.6), 820, -6), (z, 1280 - z.width + 24, 440)], glow=(60, 40, 0), op=0.45)
layer("s3", [(fit(IP13, 560, -8, 1.35), 985, 10), (se(430, -4, 1.7), 940, 270)], glow=(0, 0, 0), op=0.6)
