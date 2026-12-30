"""iPhone 11 2027年版（2027-01-07-iphone11-2027）のサムネ3案（L1〜L3・12/30）の層。
  写真: iPhone 11 紫（背面・Rberchie・CC BY-SA 4.0・commons/iphone11-purple-cut.png）
        iPhone 17e ピンク（前面・Kyu3a・CC BY-SA 4.0・commons/iphone17e-pink-cut.png。L2・L3）
  立ち絵: 坂本アヒル様
  python longform/thumb-iphone11-2027-prep.py
"""
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "iphone11-2027-layers"
OUT.mkdir(exist_ok=True)
I11 = Image.open(A / "commons" / "iphone11-purple-cut.png").convert("RGBA")
I17E = Image.open(A / "commons" / "iphone17e-pink-cut.png").convert("RGBA")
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
layer("l1", [(fit(I11, 700, -6, 1.1), 860, 10), (z, 1090 - z.width // 2, 432)], (60, 40, 0), 0.4)
layer("l2", [(fit(I11, 560, -6, 1.1), 800, 20), (fit(I17E, 560, 6, 1.0), 985, 200)], (30, 27, 75), 0.35)
layer("l3", [(fit(I17E, 720, 6, 1.0), 850, 30)], (246, 155, 85), 0.3)
