"""iPhone 13 2027年版（2027-01-07-iphone13-2027）のサムネ3案（H1〜H3・12/30）の層。
  写真: iPhone 13 赤・青（背面・Daniel Romero・Unsplash License・stock-photo/iphone13-*-cut2.png）
        iPhone 15 黒（背面・ThePhotoGraphIc・CC BY-SA 4.0・commons/iphone15-black-cut2.png。H2・H3）
  立ち絵: 坂本アヒル様
  python longform/thumb-iphone13-2027-prep.py
"""
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "iphone13-2027-layers"
OUT.mkdir(exist_ok=True)
RED = Image.open(A / "stock-photo" / "iphone13-red-cut2.png").convert("RGBA")
BLUE = Image.open(A / "stock-photo" / "iphone13-blue-cut2.png").convert("RGBA")
I15 = Image.open(A / "commons" / "iphone15-black-cut2.png").convert("RGBA")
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
layer("h1", [(fit(RED, 700, -8, 1.5), 880, 8), (z, 1090 - z.width // 2, 432)], (60, 40, 0), 0.4)
layer("h2", [(fit(I15, 760, -8, 1.5), 880, 50)], (30, 27, 75), 0.35)
layer("h3", [(fit(I15, 560, 8, 1.9), 985, 20), (fit(BLUE, 430, -5, 1.7), 905, 290)], (246, 155, 85), 0.3)
