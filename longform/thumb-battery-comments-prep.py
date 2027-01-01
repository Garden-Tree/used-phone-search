"""コメントのiPhone 54台の電池診断（2027-01-04-battery-comments）のサムネ3案（V1〜V3・1/1）の層。
  写真: iPhone 14 青（背面・KKPCW・CC BY-SA 4.0・commons/iphone14-blue-cut.png）
        iPhone SE2 赤（背面・Seth Whales・CC BY-SA 4.0・commons/iphone-se2-red-back-cut.png）
        iPhone SE3 赤（前面・Toad40・CC BY-SA 4.0・commons/iphone-se3-front-red-cut.png）
        iPhone XR コーラル（背面・茅野ふたば・CC BY-SA 4.0・commons/iphonexr-coral-cut.png）
  立ち絵: 坂本アヒル様
  python longform/thumb-battery-comments-prep.py
"""
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "battery-comments-layers"
OUT.mkdir(exist_ok=True)
op = lambda *p: Image.open(A.joinpath(*p)).convert("RGBA")
I14 = op("commons", "iphone14-blue-cut.png")
SE2 = op("commons", "iphone-se2-red-back-cut.png")
SE3 = op("commons", "iphone-se3-front-red-cut.png")
XR = op("commons", "iphonexr-coral-cut.png")
ZUN = op("chara", "zundamon-surprised-talk.png")
SHOCK = op("chara", "zundamon-shock-talk.png")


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


z = fit(ZUN, 480)
layer("v1", [(fit(I14, 610, 8, 1.15), 940, 20), (z, 1090 - z.width // 2, 440)], (60, 40, 0), 0.4)
k = fit(SHOCK, 520)
layer("v2", [(fit(SE3, 470, 8, 1.5), 1010, 24), (fit(SE2, 470, -6, 1.3), 830, 60), (k, 1130 - k.width // 2, 400)], (212, 255, 0), 1.0)
layer("v3", [(fit(XR, 560, 8, 1.1), 980, 14), (fit(SE2, 480, -6, 1.3), 880, 220)], (30, 27, 75), 0.35)
