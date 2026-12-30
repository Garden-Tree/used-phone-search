"""ショートの写真を、題の黒帯（y272〜524）にカメラやロゴ・文字が隠れない位置に置き直す。
  python shorts/frame.py <フォルダ>   … <フォルダ>/frames.json を読んで img/f-*.jpg（1620x2880）を作る
frames.json: {名前: {src, x, y, w, ty?, gap?, pad?}}
  x,y = 見せたい所（写真の 0〜1）、w = 画面に入れる横幅（写真の横幅に対する割合）、ty = 見せたい所を置く画面の高さ（0〜1・既定 0.36）、tx = 横（既定 0.5）
  写真の上が足りない分は、いちばん上の帯（高さ gap）を折り返してぼかして足す。pad に色（#fff）を書くとその色で足す
data.json では "photos": {"名前": "<フォルダ>/img/f-名前.jpg"} とし、shot は [名前, .5, .5, 1.0, 1.06] の前後で使う
"""
import json, sys, os
import numpy as np, cv2
from PIL import Image, ImageOps
W, H = 1620, 2880
d = sys.argv[1]
for name, f in json.load(open(os.path.join(d, "frames.json"), encoding="utf-8")).items():
    im = np.array(ImageOps.exif_transpose(Image.open(f["src"])).convert("RGB")); h, w = im.shape[:2]
    y0 = int(f.get("cut", 0) * h); im = im[y0:]
    s = W / (f["w"] * w)
    left = f["x"] * w - f.get("tx", .5) * W / s; top = f["y"] * h - y0 - f.get("ty", .36) * H / s
    vw, vh = W / s, H / s
    left = min(max(left, 0), w - vw)
    up = max(0, int(np.ceil(-top))); down = max(0, int(np.ceil(top + vh - im.shape[0])))
    if up or down:
        if "pad" in f:
            c = tuple(int(f["pad"][i:i+2], 16) for i in (1, 3, 5)); im = cv2.copyMakeBorder(im, up, down, 0, 0, cv2.BORDER_CONSTANT, value=c)
        else:
            def ext(a, n):  # a の上に n 行足す
                if n <= 0: return a
                g = max(4, int(f.get("gap", .03) * h)); st = a[:g]
                m = np.concatenate([st[::-1], st] * (n // (2 * g) + 1))[-n:] if False else np.concatenate([(st[::-1] if i % 2 == 0 else st) for i in range(n // g + 1)][::-1])[-n:]
                m = cv2.GaussianBlur(m, (0, 0), max(2, g / 5)); r = np.random.default_rng(1).normal(0, 3, m.shape)
                return np.concatenate([np.clip(m + r, 0, 255).astype(np.uint8), a])
            im = ext(im, up); im = ext(im[::-1], down)[::-1]
        top += up
    M = np.float32([[s, 0, -left * s], [0, s, -top * s]])
    out = cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    Image.fromarray(out).save(os.path.join(d, "img", f"f-{name}.jpg"), quality=93)
    print(name, "上に足した", up, "下", down, "倍率 %.2f" % s)
