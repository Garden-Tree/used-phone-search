"""iPhone 16e 1年半実体験回のサムネ3案（E1〜E3・12/28）の層。
  写真: 運営者撮影（gadelog.com の記事 https://gadelog.com/wp-content/uploads/2025/12/image.jpg の切り抜き）
  立ち絵: 坂本アヒル様
  python longform/thumb-16e-prep.py
"""
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "16e-layers"
OUT.mkdir(exist_ok=True)
PHONE = Image.open(A / "blog-16e" / "iphone16e-cut.png").convert("RGBA")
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


# E1（1案目・黄背景・勝ち型）: 右に実写16e（大きめ）＋右下にずんだもん驚き顔
p1 = fit(PHONE, 530, deg=10, bright=1.08, contrast=1.08)
z1 = fit(ZUN_SURP, 500)
layer("e1", [(p1, 690, 55), (z1, 1085 - z1.width // 2, 435)], glow=(60, 40, 0), op=0.4)

# E2（2案目・さいちょう式・4〜6文字数字抜き違和感テスト）: 左に大きい青ざめずんだもん＋中央に大きく実写16e
p2 = fit(PHONE, 550, deg=-8, bright=1.10, contrast=1.10)
z2 = fit(ZUN_SHOCK, 910)
layer("e2", [(p2, 455, 115), (z2, 248 - z2.width // 2, 130)], glow=(0, 0, 0), op=0.35)

# E3（3案目・査定ギャップ視覚対比）: 右側に実写16eを配置（りんごマーク見切れ防止・右下のタイムスタンプ領域は避けつつ上部〜中段に見せる）
p3 = fit(PHONE, 490, deg=6, bright=1.12, contrast=1.10)
z3 = fit(ZUN_SHOCK, 460)
layer("e3", [(p3, 735, 50), (z3, 1095 - z3.width // 2, 435)], glow=(0, 30, 80), op=0.42)

print("saved e1.png, e2.png, e3.png in", OUT)
