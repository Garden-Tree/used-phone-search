"""横動画 2026-11-26-blackfriday のサムネ（thumb-bf-finding.tsx）の下ごしらえ。
  python longform/thumb-bf-prep.py [cut|layer|check] [層の名前...] [--set=bf|16e]（rembg・cv2 がユーザーの site-packages にあるので -I は付けない。読むのは assets/ の画像だけ）
写真: assets/stock-photo/pixel10a-berry-box-unsplash.jpg（3000x2000）
      Unsplash「Google pixel 10a box with a smartphone」Gavin Phillips・Unsplash License https://unsplash.com/photos/QihL97z4oZ8
      机に置いた Pixel 10a（Berry）の上半分を斜め上から。奥に「Google Pixel 10a」の箱
cut  : → assets/stock-photo/pixel10a-berry-cut.png（端末だけ・透過）と pixel10a-berry-cutline.png（写真の下の端＝切り口の印）
       rembg（isnet-general-use）のマスク → いちばん大きい輪郭 → 凸包 → 周方向にならす → 内側へ 2px → 4倍で描いて縮小 → 縁 3px の色を内側の色で置き換え。
       端末は写真の下の端で切れている（左・右・上は端末の本当の縁）ので、サムネでは切り口を画像の外（下か右）に出して見せない
layer: assets/bf-layers/<名前>.png（1280x720 の透過・落ち影つき）。切り口がキャンバスの中に残っていないかを数える
check: .claude/tmp/bf-cut-check.png（暗い地・黄の地に置いた切り抜きと角の拡大）
--set=16e（11/19 追加）: 横動画 2026-12-03-iphone16e-review。写真は運営者が撮った iPhone 16e（ブラック）の背面
      assets/blog-16e/2025_12_image.jpg（1260x945）= https://gadelog.com/wp-content/uploads/2025/12/image.jpg
      記事「【長期レビュー】iPhone 16eを半年使って分かったこと」（gadelog.com）。端末は写真の右と下の端で切れている
      → assets/blog-16e/iphone16e-cut.png・iphone16e-cutline.png・層は assets/16e-layers/・check は .claude/tmp/16e-cut-check.png
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
# 名前: (切り抜きの幅 px, 回す角度（度・反時計回りが正）, 回したあとの左上 x, y)
SETS = {
    "bf": dict(dir=HERE / "assets" / "stock-photo", src="pixel10a-berry-box-unsplash.jpg", cut="pixel10a-berry-cut.png",
               cutline="pixel10a-berry-cutline.png", edges=("bottom",), layers="bf-layers",
               place={"bf-bottom": (1000, 0, 300, 440), "bf-bottom2": (1000, 0, 360, 400), "bf-small": (700, 0, 680, 470)}),
    "16e": dict(dir=HERE / "assets" / "blog-16e", src="2025_12_image.jpg", cut="iphone16e-cut.png",
                cutline="iphone16e-cutline.png", edges=("bottom", "right"), layers="16e-layers", shrink=3, fill="blur",
                place={"16e-big": (900, -14, 600, 300), "16e-mid": (820, 0, 640, 330), "16e-small": (760, 0, 700, 360),
                       "16e-r4": (760, 0, 720, 360), "16e-r5": (1000, -24, 620, 220)}),
    # 13keep（11/20 追加）: 横動画 2026-11-22-iphone13-keep。写真は iPhone 13（スターライト）の背面を正面に引き伸ばした切り抜き
    #   assets/commons/iphone13-tora-flat.png（thumb-v7-prep.py で作成・端末全体で切り口なし）。Tatsuo Yamashita / CC BY 2.0
    #   cut はしない（layer だけ）。切り口の印は空の画像
    "13keep": dict(dir=HERE / "assets" / "commons", src="iphone13-tora.jpg", cut="iphone13-tora-flat.png",
                   cutline="iphone13-tora-flat-cutline.png", edges=(), layers="13keep-layers",
                   place={"13k-big": (360, -8, 870, 40), "13k-mid": (320, -8, 910, 70)}),
    # se3keep（11/23 追加）: 横動画 2026-12-01-iphonese3-keep（13keep と同じ形）。写真は iPhone SE 第3世代（赤）の前面・ホームボタン
    #   Toad40 / CC BY-SA 4.0（Commons「IPhone SE 3rd Gen.jpg」）。机の上の端末全体なので切り口なし
    "se3keep": dict(dir=HERE / "assets" / "commons", src="iphone-se3-front-red-toad40.jpg", cut="iphone-se3-front-red-cut.png",
                    cutline="iphone-se3-front-red-cutline.png", edges=(), layers="se3keep-layers",
                    place={"se3k-big": (620, -8, 670, -80)}),
    # se3keepB（11/24 追加）: SE3 まだ使う？のサムネの差し替え。明るい背面（スターライト・袋入り）・メイド理世 / CC BY-SA 4.0（Commons）
    "se3keepB": dict(dir=HERE / "assets" / "commons", src="iphone-se3-back-starlight-meidoriyo.jpg", cut="iphone-se3-starlight-back-cut.png",
                     cutline="iphone-se3-starlight-back-cutline.png", edges=(), layers="se3keepB-layers",
                     place={"se3kb-big": (420, -8, 800, 0)}),
    # 14keep（11/27 追加）: 横動画 2026-11-28-iphone14-keep（13・SE3 と同じ形）。iPhone 14（ブルー）の背面を手に持った実写
    #   KKPCW（Kyu3）/ CC BY-SA 4.0（Commons「IPhone 14 - 3.jpg」・Apple名古屋栄）。先に手・ケーブル・机を白で消し、
    #   縁にかかる指を上下の画素で補った iphone14-blue-crop.png を作ってある（.claude/tmp/crop14.py <assets/commons> <出力先>）。端末全体なので切り口なし
    "14keep": dict(dir=HERE / "assets" / "commons", src="iphone14-blue-crop.png", cut="iphone14-blue-cut.png",
                   cutline="iphone14-blue-cutline.png", edges=(), layers="14keep-layers", shrink=8, bright=(1.6, 1.1), sat=1.15, glow=(150, 190, 255, 0.55, 45),
                   place={"14k-big": (380, -8, 850, 30)}),
    # xrkeep（11/28 追加）: 横動画 2026-12-02-xrxs-keep（13・SE3・14 と同じ形）。iPhone XR（コーラル）の背面・机の上の端末全体
    #   茅野ふたば / CC BY-SA 4.0（Commons「IPhone XR Coral.jpg」）。EXIF の向きで横になるので、右へ90度回した iphonexr-coral-rot.jpg を使う
    "xrkeep": dict(dir=HERE / "assets" / "commons", src="iphonexr-coral-rot.jpg", cut="iphonexr-coral-cut.png",
                   cutline="iphonexr-coral-cutline.png", edges=(), layers="xrkeep-layers", shrink=8, bright=(1.15, 1.05), sat=1.05,
                   glow=(255, 190, 160, 0.45, 45), place={"xrk-big": (380, -8, 850, 30)}),
    # se2keep（12/2 追加）: 横動画 2026-12-05-se2-keep（13・SE3・14・XR と同じ形）。iPhone SE 第2世代（(PRODUCT)RED）の背面・机の上の端末全体
    #   Seth Whales / CC BY-SA 4.0（Commons「IPhone SE (2020) Product Red.jpg」）
    "se2keep": dict(dir=HERE / "assets" / "commons", src="iphone-se2-back-red-sethwhales.jpg", cut="iphone-se2-red-back-cut.png",
                    cutline="iphone-se2-red-back-cutline.png", edges=(), layers="se2keep-layers", shrink=8, bright=(1.1, 1.05), sat=1.0,
                    glow=(255, 170, 170, 0.4, 45), place={"se2k-big": (420, -8, 800, 0)}),
    # pro1213keep（12/3 追加）: 横動画 2026-12-04-iphone12pro-13pro-keep（13・SE3・14・XR・SE2 と同じ形）。iPhone 13 Pro（シエラブルー）の背面・ケースなし
    #   NutzerAusBerlin / CC0（Commons「IPhone 13 Pro 20260925 Sierrablau.jpg」）。12/3 にケース入り（茅野ふたば）から差し替え（ユーザー）
    "pro1213keep": dict(dir=HERE / "assets" / "commons", src="iphone13pro-sierra-nocase-nutzer.jpg", cut="iphone13pro-nocase-cut.png",
                        cutline="iphone13pro-nocase-cutline.png", edges=(), layers="pro1213keep-layers", shrink=8, bright=(1.15, 1.05), sat=1.15,
                        glow=(150, 190, 255, 0.55, 45), place={"p13k-big": (380, -8, 850, 30)}),
    # mini1213keep（12/4 追加）: 横動画 2026-12-05-iphone13mini-12mini-keep。iPhone 13 mini（グリーン）の背面・透過PNG
    #   DYVER / CC BY-SA 4.0（Commons「IPhone 13 Mini Grün Freigestellt.png」）。既存透過の余白・影を除去して使用
    "mini1213keep": dict(dir=HERE / "assets" / "commons", src="iphone13mini-green-dyver.png", cut="iphone13mini-green-cut.png",
                         cutline="iphone13mini-green-cutline.png", edges=(), layers="mini1213keep-layers", bright=(1.6, 1.12), sat=1.25,
                         glow=(150, 235, 180, 0.55, 45), place={"m13k-big": (340, -8, 875, 25)}),
    # ipad9keep（12/5 追加）: 横動画 2026-12-07-ipad9-keep（mini1213keep と同じ大文字型）。iPad（第9世代）の前面・ホームボタン・店頭
    #   Captainmorlypogi1959 / CC BY-SA 4.0（Commons「IPad 9th Generation 2024.jpg」）。横置き＋Smart Keyboard の店頭写真。
    #   rembg は画面の柄で端末の半分しか取れなかったので cut はしない（layer だけ）。切り抜きは縁の4直線＋角丸で手で作り、
    #   右へ90度回してある（ホームボタンが下・.claude/tmp/cut-ipad9.py <元画像> <cut.png> <cutline.png> で作成。角の座標は (1036,136)(4683,111)(4498,2522)(1253,2547)・角の半径 95px・内側へ 7px）
    "ipad9keep": dict(dir=HERE / "assets" / "commons", src="ipad9-cabanatuan-captainmorly.jpg", cut="ipad9-cabanatuan-cut.png",
                      cutline="ipad9-cabanatuan-cutline.png", edges=(), layers="ipad9keep-layers", shrink=6, bright=(1.1, 1.05), sat=1.05,
                      glow=(150, 190, 255, 0.5, 45), place={"i9k-big": (360, -6, 905, 70)}),
    "pixel7a8akeep": dict(dir=HERE / "assets" / "commons", src="pixel8-rose-rear.jpg", cut="pixel8-rose-cut.png",
                         cutline="pixel8-rose-cut.png", edges=(), layers="pixel7a8akeep-layers", bright=(1.04, 1.03), sat=1.08,
                         glow=(255, 190, 175, 0.45, 45), place={"pxk-big": (315, -8, 865, 25)}),
    # bfacc（12/4 追加）: 横動画 2026-12-04-bf-accessories。MagSafe＋USB-Cケーブル（James Tamim / CC BY-SA 4.0）を赤背景から切り抜き
    "bfacc": dict(dir=HERE / "assets" / "commons", src="magsafe-usbc-jamestamim.jpg", cut="magsafe-usbc-cut.png",
                  cutline="magsafe-usbc-cutline.png", edges=(), layers="bfacc-layers", bright=(1.05, 1.08), sat=0.85,
                  glow=(160, 210, 255, 0.45, 40), place={"magsafe": (560, 0, 785, 295)}),
    # 13buy（11/27 追加）: 13 の今買い？。13keep と同じ iPhone 13（スターライト）の切り抜き（Tatsuo Yamashita / CC BY 2.0）を明るくした層
    "13buy": dict(dir=HERE / "assets" / "commons", src="iphone13-tora.jpg", cut="iphone13-tora-flat.png",
                  cutline="iphone13-tora-flat-cutline.png", edges=(), layers="13buy-layers", bright=(1.3, 1.12), sat=1.1,
                  glow=(200, 215, 255, 0.55, 45), place={"13b-big": (360, -8, 870, 40)}),
    # 12buy（11/27 追加）: 12 の今買い？。写真は今のサムネ（thumb-B）と同じ Unsplash の iPhone 12 パープル（Thai Nguyen・Unsplash License）の切り抜き
    "12buy": dict(dir=HERE / "assets" / "stock-photo", src="unsplash-IegLpS8Eay8-iphone12-purple.jpg", cut="iphone12-purple-cut2.png",
                  cutline="iphone12-purple-cutline.png", edges=(), layers="12buy-layers", bright=(1.25, 1.08), sat=1.3,
                  glow=(170, 160, 255, 0.45, 45), place={"12b-big": (380, -8, 860, 40)}),
    # 16buy（11/27 追加）: 「今買い？」の16の回のサムネを 15 の F1 と同じ形に。写真は既存の iPhone 16 ウルトラマリンの切り抜き（v7 で作成・切り口なし）
    "16buy": dict(dir=HERE / "assets" / "commons", src="iphone16-ultramarine.png", cut="iphone16-ultramarine-cut.png",
                  cutline="iphone16-ultramarine-cutline.png", edges=(), layers="16buy-layers", bright=(1.2, 1.08), sat=1.15,
                  glow=(150, 190, 255, 0.5, 45), place={"16b-big": (380, -8, 860, 40)}),
    # 12keep・11keep（11/25 追加）: 横動画 2026-11-28-iphone12-keep（12・11 まだ使う？）。2台を2つの層に。写真は先に端末のまわりだけに切った *-crop.png
    #   12 Green 茅野ふたば / CC BY-SA 4.0（店の札より上だけ・下の端が切り口）・11 Rberchie / CC BY-SA 4.0（Commons）
    "12keep": dict(dir=HERE / "assets" / "commons", src="iphone12-green-crop.png", cut="iphone12-green-cut.png",
                   cutline="iphone12-green-cutline.png", edges=("bottom",), layers="12keep-layers", shrink=8, bright=(1.3, 1.08), sat=1.15,
                   place={"12k-front": (380, 0, 910, 362)}),
    "11keep": dict(dir=HERE / "assets" / "commons", src="iphone11-purple-crop.png", cut="iphone11-purple-cut.png",
                   cutline="iphone11-purple-cutline.png", edges=(), layers="12keep-layers", bright=(1.3, 1.08), sat=1.15,
                   place={"11k-back": (330, -8, 870, 24)}),
    # dec（11/26 追加）: 横動画 2026-12-01-monthly。17 Pro Max オレンジ（Ahmad Ali Karim / CC0・Commons）。台の上だけ（下の端が切り口）
    "dec": dict(dir=HERE / "assets" / "commons", src="iphone17promax-orange-crop.png", cut="iphone17promax-orange-cut.png",
                cutline="iphone17promax-orange-cutline.png", edges=("bottom",), layers="dec-layers",
                place={"17pm": (430, 5, 830, 48)}),
    # 15（11/21 追加）: 横動画 2026-11-24-iphone15。写真は iPhone 15 の前面（画面に「iPhone 15」）・Ka Kit Pang / Public domain（Commons）
    "15": dict(dir=HERE / "assets" / "commons", src="iphone15-pd-single.jpg", cut="iphone15-pd-single-cut.png",
               cutline="iphone15-pd-single-cutline.png", edges=(), layers="15-layers",
               place={"15-big": (340, -8, 880, 50)}),
    # BF・Amazon（11/26 追加）: 横動画 2026-11-28-bf-amazon-iphone。写真は iPhone Air スカイブルーの背面・Ahmad Ali Karim / CC0（Commons）
    "bfa": dict(dir=HERE / "assets" / "commons", src="iphoneair-skyblue-ahmadalikarim.jpg", cut="iphoneair-skyblue-cut.png",
                cutline="iphoneair-skyblue-cutline.png", edges=("bottom",), layers="bfa-layers", bright=(1.9, 1.15), sat=1.6, glow=(150, 200, 255, 0.5, 45),
                place={"air": (400, 6, 870, 185)}),
    # howlong（12/4 追加）: 横動画 2026-12-06-how-long-summary（全19機種まとめ）。既存の切り抜き3台を右に重ねて「全機種」を見せる。cut はしない（layer だけ）
    #   奥から XR（コーラル・茅野ふたば / CC BY-SA 4.0）→ 16（ウルトラマリン・Padgriffin / CC BY 4.0）→ 13（スターライト・Tatsuo Yamashita / CC BY 2.0）
    #   各台の層（hl-xr・hl-16・hl-13）を作ってから、奥から順に重ねた hl-stack を作る（手前の台の影が奥の台に落ちる）
    "hlxr": dict(dir=HERE / "assets" / "commons", src="iphonexr-coral-rot.jpg", cut="iphonexr-coral-cut.png",
                 cutline="iphonexr-coral-cutline.png", edges=(), layers="howlong-layers", bright=(1.15, 1.05), sat=1.05,
                 glow=(255, 190, 160, 0.4, 40), place={"hl-xr": (232, 8, 884, 80)}),
    "hl16": dict(dir=HERE / "assets" / "commons", src="iphone16-ultramarine.png", cut="iphone16-ultramarine-cut.png",
                 cutline="iphone16-ultramarine-cutline.png", edges=(), layers="howlong-layers", bright=(1.2, 1.08), sat=1.15,
                 glow=(150, 190, 255, 0.4, 40), place={"hl-16": (244, 0, 975, 44)}),
    "hl13": dict(dir=HERE / "assets" / "commons", src="iphone13-tora.jpg", cut="iphone13-tora-flat.png",
                 cutline="iphone13-tora-flat-cutline.png", edges=(), layers="howlong-layers", bright=(1.25, 1.1), sat=1.1,
                 glow=(200, 215, 255, 0.45, 40), place={"hl-13": (250, -8, 1048, 132)}),
    "howlong": dict(layers="howlong-layers", stack={"hl-stack": [("hlxr", "hl-xr"), ("hl16", "hl-16"), ("hl13", "hl-13")]}),
    # android（12/8）: Android あと何年。Galaxy Z Fold6 の画面（Miyako Fujimiya / CC BY 4.0・四隅を直線で切り抜き）と Pixel 8 背面（IXTA9839 / CC BY-SA 4.0）
    "andzf": dict(dir=HERE / "assets" / "commons", src="galaxy-zfold6-open.jpg", cut="galaxy-zfold6-cut.png",
                  cutline="galaxy-zfold6-cutline.png", edges=(), layers="android-layers", bright=(1.0, 1.02), sat=1.05,
                  glow=(150, 190, 255, 0.4, 40), place={"and-zf": (350, 0, 872, 24)}),
    "andp8": dict(dir=HERE / "assets" / "commons", src="pixel8-rose-rear.jpg", cut="pixel8-rose-cut.png",
                  cutline="pixel8-rose-cut.png", edges=(), layers="android-layers", bright=(1.04, 1.03), sat=1.08,
                  glow=(255, 190, 175, 0.45, 40), place={"and-p8": (215, -8, 988, 205)}),
    "android": dict(layers="android-layers", stack={"and-stack": [("andzf", "and-zf"), ("andp8", "and-p8")]}),
}
SET = next((a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--set=")), "bf")
ARGS = [a for a in sys.argv[1:] if not a.startswith("--set=")]
CFG = SETS[SET]
ONLY = ARGS[1:]
if "stack" not in CFG:
    SRC = CFG["dir"] / CFG["src"]
    CUT = CFG["dir"] / CFG["cut"]
    CUTLINE = CFG["dir"] / CFG["cutline"]
    PLACE = CFG["place"]


def smooth_closed(pts, sigma):
    import cv2
    n = len(pts); k = int(sigma * 4) | 1
    g = cv2.getGaussianKernel(k, sigma).ravel()
    out = np.empty_like(pts)
    for c in range(2):
        v = np.r_[pts[-k:, c], pts[:, c], pts[:k, c]]
        out[:, c] = np.convolve(v, g, mode="same")[k:k + n]
    return out


def resample(pts, n):
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[pts, pts[:1]], axis=0), axis=1))]
    t = np.linspace(0, d[-1], n, endpoint=False)
    return np.c_[np.interp(t, d, np.r_[pts[:, 0], pts[0, 0]]), np.interp(t, d, np.r_[pts[:, 1], pts[0, 1]])]


def cut():
    import cv2
    from rembg import new_session, remove
    im = Image.open(SRC).convert("RGB")
    rgb = np.asarray(im)
    H, W = rgb.shape[:2]
    m = np.asarray(remove(im, session=new_session("isnet-general-use"), only_mask=True))
    _, b = cv2.threshold(m, 127, 255, cv2.THRESH_BINARY)
    cs, _ = cv2.findContours(b, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    hull = cv2.convexHull(c).reshape(-1, 2).astype(np.float64)
    pts = smooth_closed(resample(hull, 2000), 4)
    print("輪郭", cv2.boundingRect(pts.astype(np.float32)))
    S = 4
    big = np.zeros((H * S, W * S), np.uint8)
    cv2.fillPoly(big, [np.round(pts * S).astype(np.int32)], 255, lineType=cv2.LINE_AA)
    e = CFG.get("shrink", 2)
    big = cv2.erode(big, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * e * S + 1, 2 * e * S + 1)))
    alpha = cv2.resize(big, (W, H), interpolation=cv2.INTER_AREA)
    # 写真の下の端（切り口）までは不透明に戻す（erode で下の端が 2px 透けるのを防ぐ）。右で切れている写真は右も
    if "bottom" in CFG["edges"]:
        col = alpha[H - 8] > 0
        alpha[H - 8:, col] = np.maximum(alpha[H - 8:, col], alpha[H - 8, col])
    if "right" in CFG["edges"]:
        row = alpha[:, W - 8] > 0
        alpha[row, W - 8:] = np.maximum(alpha[row, W - 8:], alpha[row, W - 8][:, None])
    core = (alpha > 250).astype(np.uint8)
    inner = cv2.erode(core, np.ones((7, 7), np.uint8))
    _, lab = cv2.distanceTransformWithLabels(1 - inner, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(inner)
    lut = np.zeros((lab.max() + 1, 3), np.uint8)
    lut[lab[ys, xs]] = rgb[ys, xs]
    fixed = rgb.copy()
    ring = (alpha > 0) & (inner == 0)
    fixed[ring] = lut[lab[ring]]
    if CFG.get("fill") == "blur":
        # 縁が斜めの直線だと、いちばん近い画素の色ではギザギザ（階段）が出る → 内側の色だけをぼかして割った色で埋める
        k = inner.astype(np.float32)
        num = cv2.GaussianBlur(rgb.astype(np.float32) * k[..., None], (0, 0), 4)
        den = cv2.GaussianBlur(k, (0, 0), 4)[..., None]
        fill = np.clip(num / np.maximum(den, 1e-3), 0, 255).astype(np.uint8)
        fixed[ring] = fill[ring]
    # 切り口の印: 写真の下の端から 6px 以内で端末にかかる画素
    line = np.zeros_like(alpha)
    if "bottom" in CFG["edges"]:
        line[H - 6:] = (alpha[H - 6:] > 0) * 255
    if "right" in CFG["edges"]:
        line[:, W - 6:] = (alpha[:, W - 6:] > 0) * 255
    box = Image.fromarray(alpha).point(lambda v: 255 if v > 8 else 0).getbbox()
    Image.fromarray(np.dstack([fixed, alpha]), "RGBA").crop(box).save(CUT)
    Image.fromarray(line).crop(box).save(CUTLINE)
    print(CUT.name, box)


def with_shadow(layer, im, x, y):
    a = Image.new("L", layer.size, 0); a.paste(im.getchannel("A"), (x, y))
    for dx, dy, blur, k in ((14, 20, 26, 0.55), (3, 5, 5, 0.40)):
        sh = Image.new("L", layer.size, 0); sh.paste(a, (dx, dy))
        sh = sh.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * k))
        layer.alpha_composite(Image.merge("RGBA", (Image.new("L", layer.size, 0),) * 3 + (sh,)))
    layer.alpha_composite(im, (x, y))


def place(img, w, rot, resample):
    im = img.resize((w * 2, round(img.height * w * 2 / img.width)), resample)
    im = im.rotate(rot, Image.BICUBIC, expand=True)
    return im.resize((round(im.width / 2), round(im.height / 2)), Image.LANCZOS)


def layer(CFG=CFG, ONLY=ONLY):
    if "stack" in CFG:  # 複数台（howlong・12/4〜）: 各台の層を作り、奥から順に重ねる
        out = HERE / "assets" / CFG["layers"]; out.mkdir(exist_ok=True)
        for name, parts in CFG["stack"].items():
            L = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
            for sub, lname in parts:
                layer(SETS[sub], [lname])
                L.alpha_composite(Image.open(out / f"{lname}.png").convert("RGBA"))
            L.save(out / f"{name}.png")
            a = L.getchannel("A").point(lambda v: 255 if v > 200 else 0).getbbox()
            print(name, "端末 x", a[0], "-", a[2], "y", a[1], "-", a[3])
        return
    CUT = CFG["dir"] / CFG["cut"]; CUTLINE = CFG["dir"] / CFG["cutline"]; PLACE = CFG["place"]
    out = HERE / "assets" / CFG["layers"]; out.mkdir(exist_ok=True)
    src = Image.open(CUT).convert("RGBA"); ln = Image.open(CUTLINE).convert("L")
    if CFG.get("bright"):  # 端末だけ明るく（11/27〜・地は変えない）。(明るさ, コントラスト)
        from PIL import ImageEnhance
        br, ct = CFG["bright"]
        rgb = ImageEnhance.Contrast(ImageEnhance.Brightness(src.convert("RGB")).enhance(br)).enhance(ct)
        if CFG.get("sat"):
            rgb = ImageEnhance.Color(rgb).enhance(CFG["sat"])
        rgb.putalpha(src.getchannel("A")); src = rgb
    for name, (w, rot, x, y) in PLACE.items():
        if ONLY and name not in ONLY:
            continue
        im = place(src, w, rot, Image.LANCZOS)
        lim = ln.resize((w * 2, round(ln.height * w * 2 / ln.width)), Image.NEAREST).rotate(rot, Image.NEAREST, expand=True)
        lim = lim.resize((round(lim.width / 2), round(lim.height / 2)), Image.NEAREST)
        L = Image.new("RGBA", (1280, 720), (0, 0, 0, 0)); with_shadow(L, im, x, y)
        if CFG.get("glow"):  # 端末の後ろにうすい光（暗い地から浮かせる・11/27〜）。(R, G, B, 濃さ, ぼかし px)
            from PIL import ImageFilter
            r, g, b_, k, rad = CFG["glow"]
            m = Image.new("L", (1280, 720), 0); m.paste(im.getchannel("A"), (x, y))
            m = m.filter(ImageFilter.GaussianBlur(rad)).point(lambda v: round(v * k))
            G = Image.new("RGBA", (1280, 720), (r, g, b_, 0)); G.putalpha(m); G.alpha_composite(L); L = G
        L.save(out / f"{name}.png")
        canvas = Image.new("L", (1280 + 4000, 720 + 4000), 0); canvas.paste(lim, (x + 2000, y + 2000))
        inside = canvas.crop((2000, 2000, 2000 + 1280, 2000 + 720)).point(lambda v: 255 if v > 0 else 0)
        n = sum(1 for v in inside.getdata() if v)
        a = L.getchannel("A").point(lambda v: 255 if v > 200 else 0).getbbox()
        print(name, "端末 x", a[0], "-", a[2], "y", a[1], "-", a[3], " 切り口の画素（キャンバス内）", n, "OK" if n == 0 else "見える!")


def check():
    im = Image.open(CUT).convert("RGBA"); im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
    sheet = Image.new("RGB", (im.width * 2 + 60 + 600, max(im.height, 600) + 60), (40, 40, 44))
    for i, c in enumerate([(10, 18, 36), (255, 225, 0)]):
        bg = Image.new("RGBA", im.size, c + (255,)); bg.alpha_composite(im)
        sheet.paste(bg.convert("RGB"), (20 + i * (im.width + 20), 30))
    big = Image.open(CUT).convert("RGBA")
    bg = Image.new("RGBA", big.size, (10, 18, 36, 255)); bg.alpha_composite(big)
    bb = big.getchannel("A").getbbox()
    z = bg.crop((bb[2] - 300, 0, bb[2], 300)).resize((600, 600), Image.NEAREST)
    sheet.paste(z.convert("RGB"), (im.width * 2 + 50, 30))
    p = HERE.parent / ".claude" / "tmp" / f"{SET}-cut-check.png"; p.parent.mkdir(exist_ok=True); sheet.save(p); print(p)


if __name__ == "__main__":
    what = ARGS[0] if ARGS else "all"
    if "stack" in CFG:  # 複数台のセットは層だけ（切り抜きは各台のセットで）
        what = "layer"
    if what in ("cut", "all"): cut()
    if what in ("layer", "all"): layer()
    if what in ("check", "all"): check()
