"""まだ買い替えなくていいiPhone（2027-01-04-keep-iphone）のサムネ3案（M1〜M3・12/31）の層。
  写真: iPhone 13 赤・青（背面・Daniel Romero・Unsplash License・stock-photo/iphone13-*-cut2.png）
        iPhone SE 第3世代 赤（前面・Toad40・CC BY-SA 4.0・commons/iphone-se3-front-red-cut.png）
        iPhone 14 青（背面・KKPCW・CC BY-SA 4.0・commons/iphone14-blue-cut.png）
        iPhone 12 緑（背面・茅野ふたば・CC BY-SA 4.0・commons/iphone12-green-cut.png。M1）
  立ち絵: 坂本アヒル様
  python longform/thumb-keep-iphone-prep.py
"""
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "keep-iphone-layers"
OUT.mkdir(exist_ok=True)
op = lambda *p: Image.open(A.joinpath(*p)).convert("RGBA")
RED = op("stock-photo", "iphone13-red-cut2.png")
G12 = op("commons", "iphone12-green-cut.png")
# 切り抜きのふちのギザギザを内側に削ってならす
G12.putalpha(G12.getchannel("A").filter(ImageFilter.MinFilter(13)).filter(ImageFilter.GaussianBlur(5)).point(lambda v: max(0, min(255, (v - 110) * 8))))
SE3 = op("commons", "iphone-se3-front-red-cut.png")
I14 = op("commons", "iphone14-blue-cut.png")
ZUN = op("chara", "zundamon-surprised-talk.png")


def fit(im, h, deg=0.0, bright=1.0):
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox())
    p = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    if bright != 1.0:
        a = p.getchannel("A")
        p = ImageEnhance.Brightness(p.convert("RGB")).enhance(bright).convert("RGBA")
        p.putalpha(a)
    return p.rotate(deg, Image.BICUBIC, expand=True) if deg else p


def layer(name, items, glow, o):
    cv = Image.new("RGBA", (1280, 720))
    for p, x, y in items:
        t = Image.new("RGBA", (1280, 720))
        t.paste(p, (x, y))
        g = Image.new("RGBA", (1280, 720), (*glow, 0))
        g.putalpha(t.getchannel("A").filter(ImageFilter.GaussianBlur(22)).point(lambda v: int(v * o)))
        cv = Image.alpha_composite(Image.alpha_composite(cv, g), t)
    cv.save(OUT / f"{name}.png")


z = fit(ZUN, 500)
layer("m1", [(fit(G12, 760, 0, 1.05), 790, 40), (z, 1090 - z.width // 2, 432)], (60, 40, 0), 0.4)
layer("m2", [(fit(I14, 640, 8, 1.15), 990, 16), (fit(RED, 540, -6, 1.5), 880, 170)], (30, 27, 75), 0.35)
layer("m3", [(fit(I14, 520, 8, 1.2), 1010, 12), (fit(SE3, 450, -5, 1.7), 890, 262)], (246, 155, 85), 0.3)
