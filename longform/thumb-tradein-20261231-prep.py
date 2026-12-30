"""iPhoneの下取り vs 買取（2026-12-31）のサムネ3案（T1〜T3）の層を作る。
  写真:
    iPhone 15 黒（背面・ThePhotoGraphIc・CC BY-SA 4.0・commons/iphone15-black-cut2.png）
    iPhone 16 ウルトラマリン（背面・Padgriffin・CC BY 4.0・commons/iphone16-ultramarine-cut2.png）
  立ち絵: 坂本アヒル様
  実行: python longform/thumb-tradein-20261231-prep.py
"""
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "tradein-20261231-layers"
OUT.mkdir(exist_ok=True)

I15 = Image.open(A / "commons" / "iphone15-black-cut2.png").convert("RGBA")
I16 = Image.open(A / "commons" / "iphone16-ultramarine-cut2.png").convert("RGBA")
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


z = fit(ZUN, 490)
# T1: 山吹背景＋右に黒15＋右下にずんだもん驚き顔
layer("t1", [(fit(I15, 680, -8, 1.45), 860, 12), (z, 1085 - z.width // 2, 438)], (60, 40, 0), 0.38)
# T2: オフ白方眼＋右にウルトラマリン16（大きくクリア）
layer("t2", [(fit(I16, 700, -7, 1.06), 860, 14)], (30, 27, 75), 0.3)
# T3: 深藍方眼＋右に15黒と16青の2台重ね
layer("t3", [(fit(I15, 540, 9, 1.75), 980, 26), (fit(I16, 470, -6, 1.1), 875, 210)], (246, 155, 85), 0.3)
print("saved t1.png, t2.png, t3.png in", OUT)
