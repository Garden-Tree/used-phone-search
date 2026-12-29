"""SE2 2027年版（2027-01-03-se2-2027）のサムネ3案（G1〜G3・12/29）の層。
  写真: iPhone SE 第2世代 赤（背面・commons/iphone-se2-red-back-cut.png）・iPhone SE 第3世代 赤（前面・Toad40・CC BY-SA 4.0）
  元の撮影者は assets/commons/SOURCES.md。立ち絵: 坂本アヒル様
  python longform/thumb-se2-2027-prep.py
"""
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "se2-2027-layers"
OUT.mkdir(exist_ok=True)
SE2 = Image.open(A / "commons" / "iphone-se2-red-back-cut.png").convert("RGBA")
SE3 = Image.open(A / "commons" / "iphone-se3-front-red-cut.png").convert("RGBA")
ZUN = Image.open(A / "chara" / "zundamon-surprised-talk.png").convert("RGBA")


def fit(im, h, deg=0.0, bright=1.0):
    im = im.crop(im.getbbox())
    p = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    if bright != 1.0:
        a = p.getchannel("A")
        p = ImageEnhance.Brightness(p.convert("RGB")).enhance(bright).convert("RGBA")
        p.putalpha(a)
    return p.rotate(deg, Image.BICUBIC, expand=True) if deg else p


def layer(name, items, glow, op):
    cv = Image.new("RGBA", (1280, 720))
    for p, x, y in items:
        t = Image.new("RGBA", (1280, 720))
        t.paste(p, (x, y))
        g = Image.new("RGBA", (1280, 720), (*glow, 0))
        g.putalpha(t.getchannel("A").filter(ImageFilter.GaussianBlur(22)).point(lambda v: int(v * op)))
        cv = Image.alpha_composite(Image.alpha_composite(cv, g), t)
    cv.save(OUT / f"{name}.png")


z = fit(ZUN, 500)
layer("g1", [(fit(SE2, 700, -8, 1.12), 872, 8), (z, 1090 - z.width // 2, 432)], (60, 40, 0), 0.4)
layer("g2", [(fit(SE2, 800, -8, 1.12), 852, 40)], (30, 27, 75), 0.35)
layer("g3", [(fit(SE2, 560, 8, 1.2), 990, 20), (fit(SE3, 400, -5, 1.4), 912, 300)], (212, 255, 0), 0.22)
