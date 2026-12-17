"""サムネ（thumb-bf-finding.tsx）の一覧と検査。  python -I longform/thumb-bf-check.py [<文字だけの画像のフォルダ>]
一覧: longform/2026-11-26-blackfriday/thumb-contact.png（R1〜R3 を 640x360 で横に並べ、その下に 168x94 とその 2倍拡大）
検査: `npx tsx longform/thumb-bf-finding.tsx --check <dir>` の文字だけの画像（黒ふちは灰色）から、端からの余白・右下（x1030〜・y600〜）・
      行の範囲（高さ）・端末の層（assets/bf-layers/）との重なり（端末の透明度 > 200 の画素と文字の画素）を数える
--set=16e（11/19）: 2026-12-03-iphone16e-review・層は assets/16e-layers/
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
SETS = {
    "bf": ("2026-11-26-blackfriday", "bf-layers", {"R1": "bf-bottom", "R2": "bf-bottom2", "R3": "bf-small"}),
    "15": ("2026-11-24-iphone15", "15-layers", {"F1": "15-big", "F2": "15-big", "F3": "15-big"}),
    "13keep": ("2026-11-22-iphone13-keep", "13keep-layers", {"K1": "13k-big", "K2": "13k-mid", "K3": "13k-big"}),
    "13buy": ("2026-11-14-iphone13", "13buy-layers", {"I1": "13b-big", "I2": "13b-big"}),
    "12buy": ("2026-11-21-iphone12", "12buy-layers", {"I1": "12b-big", "I2": "12b-big"}),
    "16buy": ("2026-11-20-iphone16", "16buy-layers", {"I1": "16b-big", "I2": "16b-big"}),
    "14keep": ("2026-11-28-iphone14-keep", "14keep-layers", {"A1": "14k-big", "A2": "14k-big"}),
    "xrkeep": ("2026-12-02-xrxs-keep", "xrkeep-layers", {"X1": "xrk-big", "X2": "xrk-big"}),
    "xrkeep2": ("2026-12-02-xrxs-keep", "xrkeep-layers", {"X3": "xrk-big", "X4": "xrk-big"}),
    "pro1213keep2": ("2026-12-04-iphone12pro-13pro-keep", "pro1213keep-layers", {"P3": "p13k-big", "P4": "p13k-big"}),
    "se2keep": ("2026-12-05-se2-keep", "se2keep-layers", {"T1": "se2k-big", "T2": "se2k-big"}),
    "pro1213keep": ("2026-12-04-iphone12pro-13pro-keep", "pro1213keep-layers", {"P1": "p13k-big", "P2": "p13k-big"}),
    "mini1213keep": ("2026-12-05-iphone13mini-12mini-keep", "mini1213keep-layers", {"M1": "m13k-big", "M2": "m13k-big"}),
    "ipad9keep": ("2026-12-07-ipad9-keep", "ipad9keep-layers", {"I1": "i9k-big", "I2": "i9k-big"}),
    "pixel7a8akeep": ("2026-12-08-pixel7a-8a-keep", "pixel7a8akeep-layers", {"PX1": "pxk-big", "PX2": "pxk-big"}),
    "android": ("2026-12-10-android-how-long", "android-layers", {"AN1": "and-stack", "AN2": "and-stack"}),
    "parent": ("2026-12-19-parent-iphone", "parent-layers", {"PA1": "p-big", "PA2": "p-zun", "PA3": "p-card"}),
    "ipadjudge": ("2026-12-19-ipad-judge", "ipadjudge-layers", {"IJ1": "j-big", "IJ2": "j-zun", "IJ3": "j-card"}),
    "yearend": ("2026-12-14-yearend-buy-wait", "yearend-layers", {"Y1": "13k-big", "Y2": "zun-phone2", "Y3": "card-phone"}),
    "shopgap": ("2026-12-12-shop-price-gap", "15-layers", {"SG1": "15-big", "SG2": "15-big"}),
    "howlong": ("2026-12-06-how-long-summary", "howlong-layers", {"H1": "hl-stack", "H2": "hl-stack"}),
    "bfacc": ("2026-12-04-bf-accessories", "bfacc-layers", {"BF1": "magsafe", "BF2": "magsafe"}),
    "dec": ("2026-12-01-monthly", "dec-layers", {"D3": "17pm", "D4": "17pm"}),
    "bfa": ("2026-11-28-bf-amazon-iphone", "bfa-layers", {"B1": "air", "B2": "air"}),
    "16e": ("2026-12-03-iphone16e-review", "16e-layers", {"R1": "16e-big", "R2": "16e-mid", "R3": "16e-small", "R4": "16e-r4", "R5": "16e-r5"}),
}
SET = next((a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--set=")), "bf")
ARGS = [a for a in sys.argv[1:] if not a.startswith("--set=")]
DIR = HERE / SETS[SET][0]
LAYERS = SETS[SET][1]
NAMES = list(SETS[SET][2])
LAYER = SETS[SET][2]
# 一覧に並べる案（16e は 11/19 にユーザーが「iPhone 16e」を入れる案を求めたので R2 と比べる）
CONTACT = {"ipadjudge": ["IJ1", "IJ2", "IJ3"], "parent": ["PA1", "PA2", "PA3"], "yearend": ["Y1", "Y2", "Y3"], "shopgap": ["SG1", "SG2"], "android": ["AN1", "AN2"], "13buy": ["I1", "I2"], "12buy": ["I1", "I2"], "16buy": ["I1", "I2"], "15": ["F1", "F2", "F3"], "13keep": ["K1", "K2", "K3"], "bf": ["R1", "R2", "R3"], "16e": ["R2", "R4", "R5"], "bfa": ["B1", "B2"], "14keep": ["A1", "A2"], "xrkeep": ["X1", "X2"], "xrkeep2": ["X3", "X4"], "pro1213keep2": ["P3", "P4"], "se2keep": ["T1", "T2"], "pro1213keep": ["P1", "P2"], "mini1213keep": ["M1", "M2"], "howlong": ["H1", "H2"], "ipad9keep": ["I1", "I2"], "pixel7a8akeep": ["PX1", "PX2"], "bfacc": ["BF1", "BF2"], "dec": ["D3", "D4"]}[SET]


def contact():
    CW, CH, GAP, SW, SH, LH = 640, 360, 16, 168, 94, 32
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/meiryob.ttc", 22)
    except OSError:
        font = ImageFont.load_default()
    names = [n for n in CONTACT if (DIR / f"thumb-{n}.png").exists()]
    sheet = Image.new("RGB", (GAP + (CW + GAP) * len(names), GAP + LH + CH + GAP + SH * 2 + GAP), (40, 40, 44))
    d = ImageDraw.Draw(sheet)
    for c, n in enumerate(names):
        im = Image.open(DIR / f"thumb-{n}.png").convert("RGB"); x = GAP + c * (CW + GAP); y = GAP
        d.text((x, y), f"thumb-{n}.png", fill=(230, 230, 230), font=font)
        sheet.paste(im.resize((CW, CH), Image.LANCZOS), (x, y + LH))
        small = im.resize((SW, SH), Image.LANCZOS)
        sheet.paste(small, (x, y + LH + CH + GAP))
        sheet.paste(small.resize((SW * 2, SH * 2), Image.LANCZOS), (x + SW + GAP, y + LH + CH + GAP))
    sheet.save(DIR / "thumb-contact.png"); print(DIR / "thumb-contact.png")


def check(folder):
    for n in NAMES:
        p = Path(folder) / f"{n}.png"
        if not p.exists():
            continue
        ink = Image.open(p).convert("L").point(lambda v: 255 if v > 24 else 0)
        l, t, r, b = ink.getbbox()
        corner = ink.crop((1030, 600, 1280, 720)).getbbox()
        dev = Image.open(HERE / "assets" / LAYERS / f"{LAYER[n]}.png").getchannel("A").point(lambda v: 255 if v > 200 else 0)
        both = Image.new("L", ink.size, 0); both.paste(ink, mask=dev)
        over = sum(1 for v in both.getdata() if v)
        ok = min(l, t, 1280 - r, 720 - b) >= 60 and corner is None and over == 0
        print(f"{n}: 文字 x {l}-{r} y {t}-{b}  余白 左{l} 上{t} 右{1280 - r} 下{720 - b}  右下 {corner}  端末と重なる画素 {over}  {'OK' if ok else 'NG'}")
        start = None
        for y in range(721):
            row = ink.crop((0, y, 1280, y + 1)).getbbox() if y < 720 else None
            if row and start is None:
                start = y
            if not row and start is not None:
                bb = ink.crop((0, start, 1280, y)).getbbox(); print(f"   行 x {bb[0]}-{bb[2]} y {start}-{y}（高さ {y - start}）"); start = None


if __name__ == "__main__":
    if ARGS:
        check(ARGS[0])
    contact()
