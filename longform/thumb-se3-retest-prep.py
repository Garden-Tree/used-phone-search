"""SE3「まだ使う？」（oKXwnypRDVs）の再テスト用サムネ（K1・K2・12/30）の層。
  写真: iPhone SE 第3世代 赤の前面（Toad40）・スターライトの背面（メイド理世）。どちらも CC BY-SA 4.0
  python longform/thumb-se3-retest-prep.py
"""
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "se3-retest-layers"
OUT.mkdir(exist_ok=True)
FRONT = Image.open(A / "commons" / "iphone-se3-front-red-cut.png").convert("RGBA")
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


z = fit(ZUN, 440)
layer("k1", [(fit(FRONT, 640, -9, 1.5), 716, -10), (z, 1172 - z.width // 2, 452)], (60, 40, 0), 0.4)
layer("k2", [(fit(FRONT, 700, 6, 1.5), 760, 40)], (30, 27, 75), 0.35)
