"""横動画 2026-12-19-ipad-judge のサムネの層（assets/ipadjudge-layers/）を作る。  python longform/thumb-parent-prep.py
材料: assets/ipad9keep-layers/i9k-big.png（iPad 第9世代の実写の切り抜き。Captainmorlypogi1959 / CC BY-SA 4.0 / Wikimedia Commons「IPad 9th Generation 2024.jpg」）
      assets/chara/zundamon-surprised.png（ずんだもん立ち絵：坂本アヒル様）
  j-big  … i9k-big をそのまま（右に大きく）
  j-zun  … iPad を少し小さくして右上へ寄せ、右下にずんだもんの驚き顔
  j-card … iPad を小さくして右端へ（左に2段の帯カードを置く案）
"""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE / "assets" / "ipadjudge-layers"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1280, 720
src = Image.open(HERE / "assets" / "ipad9keep-layers" / "i9k-big.png").convert("RGBA")
phone = src.crop(src.getbbox())
zun = Image.open(HERE / "assets" / "chara" / "zundamon-surprised.png").convert("RGBA")


def place(img, scale, x, y, canvas):
    im = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    canvas.alpha_composite(im, (x, y))


src.save(OUT / "j-big.png")

c = Image.new("RGBA", (W, H))
place(phone, 0.86, 878, -10, c)
place(zun, 0.50, 1000, 230, c)
c.save(OUT / "j-zun.png")

c = Image.new("RGBA", (W, H))
place(phone, 0.80, 906, 72, c)
c.save(OUT / "j-card.png")
for n in ("j-big", "j-zun", "j-card"):
    print(OUT / f"{n}.png", Image.open(OUT / f"{n}.png").getbbox())
