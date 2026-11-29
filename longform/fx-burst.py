"""
集中線の PNG（1920x1080・透明）を作る。中心（cx, cy）のまわりを空けて、外へ太くなる線を放射状に描く。
字幕の帯などの四角（keep）には描かない。video.tsx が演出（fx の overlay）でその区間だけ重ねる。
  python longform/fx-burst.py <出力.png> <cx> <cy> [<空ける半径>] [keep=x0,y0,x1,y1 ...]
11/30 SE2 の回: ずんだもんの寄り（第一声）の顔から（ユーザー「顔から集中線」）
"""
import math, random, sys
from PIL import Image, ImageDraw

W, H = 1920, 1080
out, cx, cy = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
r0 = float(sys.argv[4]) if len(sys.argv) > 4 and "=" not in sys.argv[4] else 300
keeps = [tuple(int(v) for v in a.split("=", 1)[1].split(",")) for a in sys.argv[4:] if a.startswith("keep=")]

S = 2  # 2倍で描いて縮める（線の縁をなめらかに）
img = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
rnd = random.Random(11)
R = math.hypot(W, H) * 1.2
N = 90
for i in range(N):
    a = (i / N) * math.tau + rnd.uniform(-0.02, 0.02)
    inner = r0 * rnd.uniform(1.0, 1.35)
    da = rnd.uniform(0.006, 0.016)
    p0 = (cx + math.cos(a) * inner, cy + math.sin(a) * inner)
    p1 = (cx + math.cos(a - da) * R, cy + math.sin(a - da) * R)
    p2 = (cx + math.cos(a + da) * R, cy + math.sin(a + da) * R)
    d.polygon([(x * S, y * S) for x, y in (p0, p1, p2)], fill=(27, 29, 74, 190))
for x0, y0, x1, y1 in keeps:
    d.rectangle([x0 * S, y0 * S, x1 * S, y1 * S], fill=(0, 0, 0, 0))
img.resize((W, H), Image.LANCZOS).save(out)
print("ok", out)
