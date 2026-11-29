import json
# 12/5 SE2 まだ使う？（11/29 第1稿）。数字は data-query.log（11/29 21:06・18店）。12/4 に取り直して直す
D = "longform/assets/"
# SE2・13 mini の写真（Commons・ユーザーの OK のあとに置く）。無いあいだは None で、その画像を使わない
SE2_FRONT = None  # (src, credit, crop)
MINI = (D+"commons/iphone13mini-display-chinofutaba-up.jpg", "iPhone 13 mini display — 茅野ふたば / CC BY-SA 4.0 / Wikimedia Commons", {"x": 0.18, "y": 0.08, "w": 0.62, "h": 0.82})
ch = []
ZL = {"x": 0.06, "y": 0.88}   # ずんだもん（左下）
ZR = {"x": 0.94, "y": 0.88}   # つむぎ（右下）
ch.append({"title": "ずんだもんのSE2、朝から大ピンチ", "scene": {"type": "problems", "heading": "ずんだもんのiPhone SE、大ピンチ", "who": "iPhone SE 第2世代（7年目）", "img": D+"irasutoya/battery-low.png",
  "items": [{"text": "朝なのに電池が残り少ない", "cue": "電池がもう残り少ない"}, {"text": "充電したのに減るのが早い", "cue": "100%で家を出た"}, {"text": "寒い日に急に切れる", "cue": "いきなり電源が切れる"}],
  # 演出は文脈に必然があるところだけ（11/29 ユーザー「残りは過剰。文脈を踏まえて」）:
  #  ①第一声の「大変なのだ」＝驚き → ずんだもんに寄る・ドドン・揺れ ②「だいぶ弱ってるね」の直後＝しょげる（効果音ラボ「しょげる」cute-sad1.mp3・ユーザー 11/29）
  "fx": [{"cue": "電池が持たないのだ", "off": -0.5, "se": "dodon", "zoom": {**ZL, "s": 2.4}, "cut": True, "shake": 0.6, "overlay": "longform/assets/fx/burst-zunda.png"},  # 寄ったコマから始めて、台詞の終わりで引きに切り替え
         {"cue": "電池がだいぶ弱って", "after": True, "off": 0.05, "se": "sad"}]}})
ch.append({"title": "電池交換か、買い替えか", "scene": {"type": "flow", "heading": "SE2、どうする？", "q": "SE2、どうする？", "keepAll": True,
  "branches": [{"label": "直す", "answer": "電池交換", "sub": "Appleで1万2,000円", "cue": "Appleで電池を替える"},
               {"label": "替える", "answer": "中古のSE3", "sub": "あと約1万2,000円", "cue": "SE2を売って、あと", "pick": True}]}})
ch.append({"title": "SE2は7年目。iOS 27には対応", "scene": {"type": "years", "heading": "発売から今日まで", "start": 2019, "end": 2028, "today": 2026.9, "todayLabel": "2026年12月",
  "rows": [{"label": "iPhone 11", "from": 2019.7, "cue": "SEの第2世代は"}, {"label": "SE 第2世代", "from": 2020.3, "cue": "SEの第2世代は", "pick": True},
           {"label": "iPhone 12", "from": 2020.8, "cue": "SEの第2世代は"}, {"label": "SE 第3世代", "from": 2022.2, "cue": "SEの第2世代は"}], "sweep": "今年で7年目"}})
ch.append({"title": "電池交換は1万2,000円、売ると約7,000円", "scene": {"type": "bars", "heading": "電池交換と、売った値段", "unit": "円",
  "rows": [{"label": "電池交換", "median": 12000, "sub": "SE2・Appleで", "cue": "交換代のほうが", "say": "1万2,000円", "pick": True, "pickLabel": "1.7倍"},
           {"label": "SE2を売る", "median": 7000, "sub": "64GB・良品", "cue": "傷の少ない状態で売る", "say": "約7,000円"},
           {"label": "中古のSE2", "median": 21980, "sub": "64GB・相場", "cue": "64GBで、約2万2,000円", "say": "約2万2,000円"}]}})
ch.append({"title": "SE2を売るといくら？傷で変わる", "scene": {"type": "bars", "heading": "SE2を売ると、傷でいくら変わる？", "unit": "円",
  "rows": [{"label": "良品", "median": 7000, "sub": "64GB", "cue": "良品の値段だよ"},
           {"label": "本体割れ", "median": 2100, "sub": "64GB", "cue": "約2,000円まで"},
           {"label": "機能不良", "median": 700, "sub": "64GB", "cue": "1,000円もしない"}]}})
ch.append({"title": "電池の数字は、どこで見る？", "scene": {"type": "screen", "heading": "バッテリーの画面はこんなイメージ", "title": "バッテリーの状態と充電",
  "rows": [{"label": "最大容量", "value": "82%"}, {"label": "ピークパフォーマンス性能", "value": "通常"}],
  "points": [{"row": 0, "text": "最大容量の数字", "sub": "小さいほど電池が弱っている", "cue": "最大容量という数字"},
             {"row": 0, "text": "中古はお店の説明でも見る", "sub": "書いてあるか", "cue": "お店の説明に"}]}})
ch.append({"title": "中古のSE2、電池はどのくらい？", "scene": {"type": "bars", "heading": "中古のSE2 64GB、電池の数字は？", "unit": "件",
  "rows": [{"label": "90%以上", "median": 162, "cue": "85%以上は、10台に4台"},
           {"label": "85〜89%", "median": 192, "cue": "85%以上は、10台に4台"},
           {"label": "80〜84%", "median": 428, "cue": "いちばん多いのは80%台"},
           {"label": "80%未満", "median": 68, "cue": "いちばん多いのは80%台"}]}})
sell = 7000
def item(label, price, cue):
    return {"label": label, "parts": [{"label": "本体", "value": price}, {"label": "SE2を売る", "value": sell, "minus": True}], "cue": cue}
ch.append({"title": "替えるといくら？SE2を売って足すお金", "scene": {"type": "costs", "heading": "SE2を売って替えると、いくら？", "unit": "円",
  "items": [{"label": "電池交換", "parts": [{"label": "電池交換", "value": 12000}], "cue": "SE2を売ったお金を引いて", "pick": True},
            item("中古のSE3", 31141, "中古のSE3なら"), item("中古の12", 36080, "12なら約"), item("中古の13 mini", 48580, "13 miniなら約")],
  "diff": {"from": 0, "to": 1, "label": "差 12,141円", "cue": "約1万2,000円。それで"},
  "legend": [{"label": "払う", "color": "#3E3BB8"}, {"label": "SE2を売って戻る", "color": "#1E8A6E", "minus": True}]}})
CSE3F = "iPhone SE 3rd Gen — Toad40 / CC BY-SA 4.0 / Wikimedia Commons"
CSE3B = "iPhone SE 3 Starlight back — メイド理世 / CC BY-SA 4.0 / Wikimedia Commons"
ch.append({"title": "中古のSE3：見た目そのまま、5GとA15", "scene": {"type": "photo", "heading": "中古のSE3は見た目そのまま中身が新しい", "src": D+"commons/iphone-se3-front-red-toad40.jpg", "credit": CSE3F, "crop": {"x": 0.12, "y": 0.06, "w": 0.8, "h": 0.9},
  "points": [{"text": "見た目・大きさは同じ", "sub": "ホームボタンとTouch ID", "cue": "見た目も大きさも"},
             {"text": "5G", "sub": "SE2はLTEまで", "cue": "まず通信"},
             {"text": "A15 Bionic", "sub": "SE2はA13", "cue": "中のチップも"},
             {"text": "ビデオ再生 15時間", "sub": "SE2は13時間", "cue": "13時間から15時間"},
             {"text": "足すお金 +24,141円", "sub": "SE2を売って", "cue": "見た目そのままで"}],
  "images": [{"src": D+"commons/iphone-se2-white-back-a13bionic.jpg", "credit": "iPhone SE (第2世代) と iPhone 8 の比較 — A13Bionic / CC BY-SA 4.0 / Wikimedia Commons（左が SE 第2世代）", "crop": {"x": 0.06, "y": 0.18, "w": 0.3, "h": 0.6}, "cue": "本体の大きさも"},
             {"src": D+"commons/iphone-se3-back-starlight-meidoriyo.jpg", "credit": CSE3B, "crop": {"x": 0.2, "y": 0.08, "w": 0.6, "h": 0.5}, "cue": "まず通信"}]}})
C12 = "iPhone 12 Green — 茅野ふたば / CC BY-SA 4.0 / Wikimedia Commons"
ch.append({"title": "中古の12：大きい画面とFace ID、超広角", "scene": {"type": "photo", "heading": "中古の12は画面とカメラが変わる", "src": D+"commons/iphone12-green-back-chinofutaba.jpg", "credit": C12, "crop": {"x": 0.24, "y": 0.165, "w": 0.52, "h": 0.335},
  "points": [{"text": "6.1インチ 有機EL", "sub": "SE2は4.7インチ 液晶", "cue": "4.7インチから6.1インチ"},
             {"text": "Face ID", "sub": "ホームボタンはない", "cue": "ホームボタンがなくて"},
             {"text": "超広角・ナイトモード", "sub": "SE2にはない", "cue": "超広角とナイトモードがある"},
             {"text": "MagSafe", "sub": "磁石でくっつく充電", "cue": "MagSafeにも対応"},
             {"text": "足すお金 +29,080円", "sub": "162g・SE2は148g", "cue": "148グラムから"}],
  "images": [{"src": D+"commons/iphone12-blue-camera-kkpcw.jpg", "credit": "iPhone 12 — KKPCW / CC BY-SA 4.0 / Wikimedia Commons", "cue": "超広角とナイトモードがある"},
             {"src": D+"commons/magsafe-charger-hand-trendingreviews.png", "credit": "MagSafe (iPhone) — Trending Reviews / CC BY 3.0 / Wikimedia Commons", "cue": "MagSafeにも対応"}]}})
mini = {"type": "photo", "heading": "中古の13 miniは小さいまま画面が広い",
  "points": [{"text": "5.4インチ 有機EL", "sub": "本体はSE2より小さい", "cue": "本体は、SE2より少し小さい"},
             {"text": "140g", "sub": "SE2は148g", "cue": "重さも140グラム"},
             {"text": "超広角・ナイトモード", "sub": "チップはA15", "cue": "12と同じで"},
             {"text": "ビデオ再生 17時間", "sub": "SE2は13時間", "cue": "12と同じで"},
             {"text": "足すお金 +41,580円", "sub": "SE2を売って", "cue": "約4万2,000円"}]}
if MINI:
    mini.update({"src": MINI[0], "credit": MINI[1], **({"crop": MINI[2]} if MINI[2] else {})})
else:
    mini.update({"src": D+"irasutoya/two-phones.png", "credit": ""})
ch.append({"title": "中古の13 mini：小さいまま、もっと軽い", "scene": mini})
ch.append({"title": "4台の違いを表で", "scene": {"type": "table", "heading": "SE2から替えると、何が変わる？", "columns": ["", "SE2", "SE3", "12", "13 mini"], "emphasis": [],
  "rows": [{"cells": ["5G", "×", "○", "○", "○"], "cue": "5Gは、SE2だけ"},
           {"cells": ["画面", "4.7 液晶", "4.7 液晶", "6.1 有機EL", "5.4 有機EL"], "cue": "画面とカメラは"},
           {"cells": ["超広角", "×", "×", "○", "○"], "cue": "大きく変わるのは"},
           {"cells": ["MagSafe", "×", "×", "○", "○"], "cue": "MagSafeは、12と13 miniだけ"},
           {"cells": ["重さ", "148g", "144g", "162g", "140g"], "cue": "いちばん軽いのは"}]}})
ch.append({"title": "電池の長さで比べると", "scene": {"type": "gauges", "heading": "Appleの仕様のビデオ再生の時間", "unit": "時間", "max": 20,
  "items": [{"label": "SE2", "value": 13, "cue": "ビデオ再生で並べる"}, {"label": "SE3", "value": 15, "cue": "3台とも"},
            {"label": "12", "value": 17, "cue": "どちらも17時間"}, {"label": "13 mini", "value": 17, "cue": "どちらも17時間", "pick": True}]}})
C15 = "Back view of iPhone 15 Blue — メイド理世 / CC BY-SA 4.0 / Wikimedia Commons"
ch.append({"title": "もう少し出せるなら、中古の15", "scene": {"type": "photo", "heading": "もう少し出せるなら中古の15", "src": D+"commons/iphone15-back-blue-meidoriyo.jpg", "credit": C15, "crop": {"x": 0.18, "y": 0.1, "w": 0.6, "h": 0.42},
  "points": [{"text": "USB-C", "sub": "MacやiPadと同じケーブル", "cue": "まず充電がUSB-C"},
             {"text": "48MP・Dynamic Island", "sub": "タイマーや音楽が出る", "cue": "カメラは48MP"},
             {"text": "ビデオ再生 20時間", "sub": "SE2は13時間", "cue": "ビデオ再生は20時間"},
             {"text": "足すお金 +84,700円", "sub": "SE2を売って", "cue": "約8万5,000円"}],
  "images": [{"src": D+"commons/iphone15-usbc-port-kyu3.jpg", "credit": "USB-C port of iPhone 15 — Kyu3 / CC BY-SA 4.0 / Wikimedia Commons", "crop": {"x": 0.25, "y": 0.28, "w": 0.5, "h": 0.36}, "cue": "まず充電がUSB-C"},
             {"src": D+"commons/iphone15-back-blue-meidoriyo.jpg", "credit": C15, "crop": {"x": 0.18, "y": 0.1, "w": 0.6, "h": 0.42}, "cue": "カメラは48MP"}]}})
ch.append({"title": "答え：電池だけなら交換、5GがほしいならSE3", "scene": {"type": "flow", "heading": "iPhone SE 第2世代、まだ使う？", "q": "何に困ってる？", "keepAll": True,
  "branches": [{"label": "電池だけ", "answer": "電池交換", "sub": "12,000円", "cue": "電池交換で十分"},
               {"label": "そのまま", "answer": "中古のSE3", "sub": "+24,141円", "cue": "大きさも変えたくない", "pick": True},
               {"label": "画面とカメラ", "answer": "中古の12", "sub": "+29,080円", "cue": "画面とカメラをよくしたい"},
               {"label": "小さいまま", "answer": "中古の13 mini", "sub": "+41,580円", "cue": "小さいままがいいなら"}]}})
ch.append({"title": "次におすすめの動画", "scene": {"type": "endScreen", "heading": "次はこちらの動画がおすすめ",
  "videos": [{"id": "oKXwnypRDVs", "title": "iPhone SE（第3世代）、まだ使う？電池交換は1万2,000円"},
             {"id": "70oYNTqwgRU", "title": "iPhone 12・11、まだ使う？電池交換は同じ1万5,600円、答えは逆"}]}})
# 場面ごとの BGM（from＝章の番号 1〜）。曲は 11/29 にユーザーの OK を取って差し替える
S = "longform/assets/sound/"
# vol: Cyber Society（-14.2 LUFS）を 0.07 で鳴らしたときと同じ大きさにそろえた（11/29 に ebur128 で測った）
C_NAN = "BGM: なんでしょう？ by KK（OpenTracks https://opentracks.com/bgm/detail/710）"
C_PAS = "BGM: パステルハウス by かずち（OpenTracks）"
C_NIC = "BGM: 日曜の午後 by KK（OpenTracks）"
C_MOR = "BGM: Morning by しゃろう（OpenTracks）"
bgm = [{"from": 1, "file": S+"nandeshou.mp3", "vol": 0.094, "credit": C_NAN},      # 茶番
       {"from": 2, "file": S+"pastel-house.mp3", "vol": 0.038, "credit": C_PAS},   # 本編
       {"from": 8, "file": S+"nichiyou-no-gogo.mp3", "vol": 0.091, "credit": C_NIC},  # 足すお金を比べる
       {"from": 9, "file": S+"pastel-house.mp3", "vol": 0.038, "credit": C_PAS},
       {"from": 12, "file": S+"nichiyou-no-gogo.mp3", "vol": 0.091, "credit": C_NIC},  # 表・電池の比べ
       {"from": 14, "file": S+"pastel-house.mp3", "vol": 0.038, "credit": C_PAS},
       {"from": 15, "file": S+"morning-loop.mp3", "vol": 0.046, "credit": C_MOR}]   # まとめ
data = {"date": "2026-11-29", "shops": 18, "source": "script.md（data-query.log・集計 2026/11/29 21:06 JST・18店）。公開の前日に取り直す",
  "thumbnail": {"lines": ["iPhone SE 第2世代", "まだ使う？"], "badge": [{"text": "電池交換"}, {"text": "1.2万円", "red": True}], "footer": "替えるならSE3・12・13 mini【2026年12月】"},
  "bgm": bgm, "chapters": ch}
json.dump(data, open("longform/2026-12-05-se2-keep/data.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(len(ch))
