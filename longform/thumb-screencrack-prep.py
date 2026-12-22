"""画面割れ回（12/22）: 割れた画面の写真を切り抜いて、サムネの層と茶番の絵を作る。
  写真: Fotografia Lui Vlad（@fotografialuivlad）/ Unsplash License https://unsplash.com/photos/pKw0NaV8Ubk （機種のタグなし）
  python longform/thumb-screencrack-prep.py
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageFilter

A = Path(__file__).resolve().parent / "assets"
im = cv2.imread(str(A / "stock-photo" / "unsplash-pKw0NaV8Ubk-cracked-screen.jpg"))
b, r = im[..., 0].astype(int), im[..., 2].astype(int)
bg = ((b - r > 18) & (im.max(axis=2) > 95)).astype("uint8") * 255
fg = cv2.morphologyEx(cv2.bitwise_not(bg), cv2.MORPH_OPEN, np.ones((21, 21), "uint8"))
n, lab, st, _ = cv2.connectedComponentsWithStats(fg)
m = (lab == 1 + int(np.argmax(st[1:, 4]))).astype("uint8") * 255
c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
c = cv2.convexHull(c)
x, y, w, h = cv2.boundingRect(c)
print("端末", x, y, w, h)
m = np.zeros_like(m)
cv2.drawContours(m, [c], -1, 255, -1)
m = cv2.GaussianBlur(cv2.erode(m, np.ones((15, 15), "uint8")), (9, 9), 0)
# 暗い背景に沈まないように、ヒビの白を少し持ち上げる
lab_ = cv2.cvtColor(im, cv2.COLOR_BGR2LAB)
lab_[..., 0] = cv2.createCLAHE(1.6, (8, 8)).apply(lab_[..., 0])
rgb = cv2.cvtColor(cv2.cvtColor(lab_, cv2.COLOR_LAB2BGR), cv2.COLOR_BGR2RGB)
rgb = np.clip(rgb.astype(float) * 1.35, 0, 255).astype("uint8")
cut = Image.fromarray(np.dstack([rgb, m])[y:y + h, x:x + w])
cut.save(A / "stock-photo" / "cracked-screen-cut.png")


def layer(name, width, deg, px, py):
    p = cut.resize((width, round(cut.height * width / cut.width)), Image.LANCZOS).rotate(deg, Image.BICUBIC, expand=True)
    cv = Image.new("RGBA", (1280, 720))
    glow = Image.new("RGBA", (1280, 720), (150, 190, 255, 0))
    a = Image.new("L", (1280, 720))
    a.paste(p.getchannel("A"), (px, py))
    for rad, op in ((46, 0.75), (7, 0.95)):
        g = a.filter(ImageFilter.GaussianBlur(rad)).point(lambda v, op=op: int(min(255, v * 1.3) * op))
        glow.putalpha(g)
        cv = Image.alpha_composite(cv, glow)
    cv.paste(p, (px, py), p)
    (A / "screencrack-layers").mkdir(exist_ok=True)
    cv.save(A / "screencrack-layers" / f"{name}.png")


layer("sc-big", 350, -9, 830, -8)
# 茶番の絵（余白つき）
p = cut.resize((420, round(cut.height * 420 / cut.width)), Image.LANCZOS).rotate(-10, Image.BICUBIC, expand=True)
p.save(A / "stock-photo" / "cracked-screen-scene.png")
