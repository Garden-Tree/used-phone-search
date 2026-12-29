"""初売りの回（2026-12-30-apple-hatsuuri）のサムネ3案（N1〜N3・12/29）の層。
  写真: iPhone 17e ソフトピンク（assets/commons/iphone17e-pink-cut.png・元の撮影者は commons/SOURCES.md）・
        iPhone 16 ウルトラマリン — Padgriffin / CC BY 4.0
  立ち絵: 坂本アヒル様
  python longform/thumb-hatsuuri-prep.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "hatsuuri-layers"
OUT.mkdir(exist_ok=True)
P17E = Image.open(A / "commons" / "iphone17e-pink-cut.png").convert("RGBA")
# 下の辺に残った台の切れ端を消す
_a = P17E.getchannel("A")
ImageDraw.Draw(_a).polygon([(int(x * 1.1733), int(1725.7 + y * 1.1733)) for x, y in [(98, 84), (250, 119), (335, 138), (440, 162), (440, 220), (80, 220)]], fill=0)
P17E.putalpha(_a)
P16 = Image.open(A / "commons" / "iphone16-ultramarine-cut2.png").convert("RGBA")
ZUN_SHOCK = Image.open(A / "chara" / "zundamon-shock-talk.png").convert("RGBA")
ZUN_SURP = Image.open(A / "chara" / "zundamon-surprised-talk.png").convert("RGBA")


def fit(im, h, deg=0.0, bright=1.0, contrast=1.0):
    im = im.crop(im.getbbox())
    p = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    a = p.getchannel("A")
    rgb = p.convert("RGB")
    if bright != 1.0:
        rgb = ImageEnhance.Brightness(rgb).enhance(bright)
    if contrast != 1.0:
        rgb = ImageEnhance.Contrast(rgb).enhance(contrast)
    p = rgb.convert("RGBA")
    p.putalpha(a)
    return p.rotate(deg, Image.BICUBIC, expand=True) if deg else p


def layer(name, items, glow=(0, 0, 0), op=0.45):
    cv = Image.new("RGBA", (1280, 720))
    for p, x, y in items:
        a = Image.new("L", (1280, 720))
        a.paste(p.getchannel("A"), (x, y))
        g = Image.new("RGBA", (1280, 720), (*glow, 0))
        g.putalpha(a.filter(ImageFilter.GaussianBlur(24)).point(lambda v: int(v * op)))
        cv = Image.alpha_composite(cv, g)
        t = Image.new("RGBA", (1280, 720))
        t.paste(p, (x, y))
        cv = Image.alpha_composite(cv, t)
    cv.save(OUT / f"{name}.png")


# N1（1案目・黄）: 右に青の16と桃の17e、右下に驚くずんだもん
a1 = fit(P16, 560, deg=8)
b1 = fit(P17E, 520, deg=-6, bright=1.05)
z1 = fit(ZUN_SURP, 460)
layer("n1", [(a1, 960, 20), (b1, 760, 60), (z1, 1090 - z1.width // 2, 440)], glow=(60, 40, 0), op=0.4)

# N2（2案目・明るい2トーン）: 左に青ざめたずんだもん、中央に17e、右端に赤い縦書き
p2 = fit(P17E, 610, deg=-8, bright=1.05)
z2 = fit(ZUN_SHOCK, 910)
layer("n2", [(p2, 600, 70), (z2, 280 - z2.width // 2, 130)], op=0.35)

# N3（3案目・16 の値段を2段で比べる）: 右に青の16とずんだもん
p3 = fit(P16, 600, deg=6)
z3 = fit(ZUN_SURP, 440)
layer("n3", [(p3, 850, 40), (z3, 1130 - z3.width // 2, 450)], glow=(60, 0, 0), op=0.42)
print("saved", OUT)
