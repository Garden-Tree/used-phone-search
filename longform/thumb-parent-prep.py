"""横動画 2026-12-19-parent-iphone のサムネの層（assets/parent-layers/）を作る。  python longform/thumb-parent-prep.py
材料: assets/14keep-layers/14k-big.png（iPhone 14 ブルーの実写の切り抜き。KKPCW（Kyu3）/ CC BY-SA 4.0 / Wikimedia Commons「IPhone 14 - 3.jpg」）
      assets/chara/zundamon-surprised.png（ずんだもん立ち絵：坂本アヒル様）
  p-big  … 14k-big をそのまま（右に大きく）
  p-zun  … 14 を少し小さくして右上へ寄せ、右下にずんだもんの驚き顔
  p-card … 14 を小さくして右端へ（左に2段の帯カードを置く案）
"""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE / "assets" / "parent-layers"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1280, 720
src = Image.open(HERE / "assets" / "14keep-layers" / "14k-big.png").convert("RGBA")
phone = src.crop(src.getbbox())
zun = Image.open(HERE / "assets" / "chara" / "zundamon-surprised.png").convert("RGBA")


def place(img, scale, x, y, canvas):
    im = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    canvas.alpha_composite(im, (x, y))


src.save(OUT / "p-big.png")

c = Image.new("RGBA", (W, H))
place(phone, 0.86, 820, -10, c)
place(zun, 0.50, 1000, 230, c)
c.save(OUT / "p-zun.png")

c = Image.new("RGBA", (W, H))
place(phone, 0.80, 930, 40, c)
c.save(OUT / "p-card.png")
for n in ("p-big", "p-zun", "p-card"):
    print(OUT / f"{n}.png", Image.open(OUT / f"{n}.png").getbbox())
