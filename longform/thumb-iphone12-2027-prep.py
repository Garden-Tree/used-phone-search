"""iPhone 12 2027年版（2027-01-07-iphone12-2027）のサムネ3案（P1〜P3・1/2）の層。
  写真: iPhone 12 青（背面・KKPCW・CC BY-SA 4.0・commons/iphone12-blue-camera-kkpcw.jpg → 下の cut12() で切り抜き）
        iPhone 13（背面・Tatsuo Yamashita・CC BY 2.0・commons/iphone13-tora.jpg。P2）
  立ち絵: 坂本アヒル様
  python longform/thumb-iphone12-2027-prep.py
"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "iphone12-2027-layers"
OUT.mkdir(exist_ok=True)


def cut12():
    """左の縁は直線、上の角と右の縁は rembg のマスク（反射で本体に穴が開くため）"""
    from rembg import new_session, remove
    im = Image.open(A / "commons" / "iphone12-blue-camera-kkpcw.jpg").convert("RGB").resize((2000, 2000), Image.LANCZOS)
    m = remove(im, session=new_session("isnet-general-use"), only_mask=True, post_process_mask=True)
    m = m.filter(ImageFilter.GaussianBlur(3)).point(lambda v: max(0, min(255, (v - 150) * 5)))
    poly = Image.new("L", im.size)
    ImageDraw.Draw(poly).polygon([(1016, 272), (926, 362), (482, 799), (262, 1027), (152, 1154), (0, 1318), (0, 2000), (2000, 2000), (2000, 850), (1480, 390), (1300, 260), (1150, 250)], fill=255)
    ImageDraw.Draw(m).rectangle((0, 0, 1010, 2000), fill=0)
    im = im.convert("RGBA")
    im.putalpha(ImageChops.lighter(poly, m).filter(ImageFilter.GaussianBlur(2)))
    return im.resize((890, 890), Image.LANCZOS).rotate(30, Image.BICUBIC, expand=True)


I12 = cut12()


def cut13():
    """白い13。rembg は箱まで残すため、輪郭（直線4本と角）を手で指定。座標は元写真 1920x1440"""
    import numpy as np
    from scipy.interpolate import splev, splprep
    im = Image.open(A / "commons" / "iphone13-tora.jpg").convert("RGB")
    corners = [
        [(1014, 81), (1034, 64), (1063, 51), (1110, 44), (1158, 50), (1196, 68), (1222, 83)],
        [(1508, 234), (1542, 256), (1563, 280), (1573, 310), (1573, 348), (1560, 385)],
        [(620, 1016), (580, 1042), (535, 1061), (485, 1070), (437, 1066), (398, 1050), (368, 1028)],
        [(74, 777), (51, 740), (37, 692), (38, 662), (49, 641), (74, 618), (108, 597), (136, 580)],
    ]
    pts = []
    for c in corners:
        k, _ = splprep(np.array(c, float).T, s=0, k=3)
        pts += [((x + 40) * 3, (y + 60) * 3) for x, y in zip(*splev(np.linspace(0, 1, 60), k))]
    m = Image.new("L", (im.width * 3, im.height * 3))
    ImageDraw.Draw(m).polygon(pts, fill=255)
    im = im.convert("RGBA")
    im.putalpha(m.resize(im.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8)))
    im = im.rotate(52, Image.BICUBIC, expand=True)
    return im.crop(im.getbbox())


I13 = cut13()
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


def lit(im, b):
    a = im.getchannel("A")
    p = ImageEnhance.Brightness(im.convert("RGB")).enhance(b).convert("RGBA")
    p.putalpha(a)
    return p


# I12 は 30度回して写真の切れ目が画面の外に出る位置に置く
layer("p1", [(lit(I12, 1.2), 540, -222), (z, 1090 - z.width // 2, 432)], (60, 40, 0), 0.4)
layer("p2", [(lit(I12, 1.2), 560, -222), (fit(I13, 620, 0, 1.12), 960, 290)], (30, 27, 75), 0.35)
layer("p3", [(lit(I12, 1.35), 540, -222)], (246, 155, 85), 0.35)
