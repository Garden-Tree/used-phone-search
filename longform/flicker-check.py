"""ちらつきの検査（12/22〜）: 写真などの大きな面が1〜3コマだけ消えて元に戻る所を探す。書き出しのあとに毎回かける
    python longform/flicker-check.py longform/<フォルダ>/video.mp4
- 大きい写真（縦 2,000px 以上など）を並列で描くと、まれに写真が空白のコマができる（SE の回・12/22 ユーザー指摘）。写真は使う大きさに切って 1000px 以下にして <フォルダ>/img/ に置く
- 見つかったら終了コード 1。茶番の揺れ・章の切り替え・はんこは面積が小さいので出ない
"""
import subprocess, sys
import numpy as np

W, H, FPS, CARD = 480, 270, 30, 222  # カードの高さまで（字幕は見ない）
MIN = 12000  # 変わって戻った点の数（480x270 のうち）
v = sys.argv[1]
p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", v, "-vf", f"scale={W}:{H},fps={FPS}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], stdout=subprocess.PIPE)
buf, i, bad, last = [], 0, 0, -99
while (b := p.stdout.read(W * H)) and len(b) == W * H:
    buf.append(np.frombuffer(b, np.uint8).reshape(H, W)[:CARD].astype(np.int16))
    if len(buf) > 5: buf.pop(0)
    if len(buf) == 5:
        for k in (1, 2, 3):
            n = int(((np.abs(buf[1] - buf[0]) > 14) & (np.abs(buf[1 + k] - buf[0]) < 6)).sum())
            t = (i - 3) / FPS
            if n > MIN and t - last > 0.2:
                print(f"ちらつき {int(t // 60)}:{t % 60:05.2f}（{k}コマ・{n}点）"); bad += 1; last = t
    i += 1
print(f"{i} コマ・ちらつき {bad} か所 [{'PASS' if not bad else 'FAIL'}]")
sys.exit(1 if bad else 0)
