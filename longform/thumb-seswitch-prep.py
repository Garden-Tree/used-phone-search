"""SE から替える回（12/26）のサムネの層。ホームボタンの見える iPhone SE（第3世代・赤の前面）が主役、赤い丸でボタンを囲む。
  写真: iPhone SE 3rd Gen — Toad40 / CC BY-SA 4.0（Wikimedia Commons）／ iPhone 13 — Daniel Romero（@rmrdnl）/ Unsplash License
  立ち絵: 坂本アヒル様
  python longform/thumb-seswitch-prep.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

A = Path(__file__).resolve().parent / "assets"
OUT = A / "seswitch-layers"
OUT.mkdir(exist_ok=True)
SE_RAW = Image.open(A / "commons" / "iphone-se3-front-red-cut.png").convert("RGBA")
IP13 = Image.open(A / "stock-photo" / "iphone13-blue-cut2.png").convert("RGBA")
ZUN = Image.open(A / "chara" / "zundamon-surprised-talk.png").convert("RGBA")
# 下端に少し余白を足して、太いホームボタンの丸が切れないようにする
_pad_b = round(SE_RAW.height * 0.06)
SE = Image.new("RGBA", (SE_RAW.width, SE_RAW.height + _pad_b))
SE.paste(SE_RAW, (0, 0))
# ホームボタンの中心（元画像の幅・高さに対する割合）に太めの丸＋外側シャドー
_k = 3
_o = Image.new("RGBA", (SE.width * _k, SE.height * _k))
_cx, _cy, _rc = SE_RAW.width * 0.507 * _k, SE_RAW.height * 0.868 * _k, SE_RAW.width * 0.146 * _k
# 1. 外側の柔らかいシャドー（ジャギーを出さない）
_shadow = Image.new("RGBA", _o.size)
_sr = _rc + 34 * _k
ImageDraw.Draw(_shadow).ellipse((_cx - _sr, _cy - _sr, _cx + _sr, _cy + _sr), outline=(0, 0, 0, 175), width=78 * _k)
_o = Image.alpha_composite(_o, _shadow.filter(ImageFilter.GaussianBlur(12 * _k)))
# 2. 白フチ（外側）→ 3. 太めの赤リング（芯）
_draw = ImageDraw.Draw(_o)
for _pad, _w, _col in (
    (32 * _k, 64 * _k, (255, 255, 255, 255)),
    (23 * _k, 46 * _k, (255, 24, 24, 255)),
):
    _r = _rc + _pad
    _draw.ellipse((_cx - _r, _cy - _r, _cx + _r, _cy + _r), outline=_col, width=_w)


def fit(im, h, deg=0.0, bright=1.0):
    p = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    a = p.getchannel("A")
    p = ImageEnhance.Brightness(p.convert("RGB")).enhance(bright).convert("RGBA")
    p.putalpha(a)
    return p.rotate(deg, Image.BICUBIC, expand=True)


def se(h, deg, bright):
    p = fit(SE, h, 0, bright)
    p = Image.alpha_composite(p, _o.resize(p.size, Image.LANCZOS))
    return p.rotate(deg, Image.BICUBIC, expand=True)


def layer(name, items, glow=(170, 200, 255), op=0.6):
    cv = Image.new("RGBA", (1280, 720))
    for p, x, y in items:
        a = Image.new("L", (1280, 720))
        a.paste(p.getchannel("A"), (x, y))
        g = Image.new("RGBA", (1280, 720), (*glow, 0))
        g.putalpha(a.filter(ImageFilter.GaussianBlur(26)).point(lambda v: int(v * op)))
        cv = Image.alpha_composite(cv, g)
        t = Image.new("RGBA", (1280, 720))
        t.paste(p, (x, y))
        cv = Image.alpha_composite(cv, t)
    cv.save(OUT / f"{name}.png")


z = ZUN.crop(ZUN.getbbox())
z = z.resize((round(z.width * 350 / z.height), 350), Image.LANCZOS)
z_m = ZUN.crop(ZUN.getbbox())
z_m = z_m.resize((round(z_m.width * 540 / z_m.height), 540), Image.LANCZOS)
z_l = ZUN.crop(ZUN.getbbox())
z_l = z_l.resize((round(z_l.width * 570 / z_l.height), 570), Image.LANCZOS)
layer("s1", [(se(600, -5, 1.9), 770, 50)], op=0.9)
layer("s2", [(se(480, -5, 1.6), 820, -6), (z, 1280 - z.width + 24, 440)], glow=(60, 40, 0), op=0.45)
layer("s3", [(fit(IP13, 560, -8, 1.35), 985, 10), (se(430, -4, 1.7), 940, 270)], glow=(0, 0, 0), op=0.6)
# 12/22 競合調査反映の新3案（S4〜S6）— SE3を左に寄せて2機種を分離・ずんだもん顔アップ（右端見切れなし・丸を隠さない）
layer("s4", [(se(465, -3, 1.75), 716, 200), (fit(IP13, 520, 4, 1.35), 1022, 130)], op=0.85)
layer("s5", [(fit(IP13, 505, 5, 1.25), 1030, 6), (se(468, -5, 1.55), 818, 28), (z_m, 1280 - z_m.width - 6, 488)], glow=(120, 130, 150), op=0.25)
layer("s6", [(se(565, -5, 1.65), 782, -68), (z_l, 1280 - z_l.width - 8, 482)], glow=(60, 40, 0), op=0.45)
