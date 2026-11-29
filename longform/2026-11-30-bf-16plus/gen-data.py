import json
# Amazon（11/30 0:04・商品ページ）と中古の中央値（DB 11/29 23:58）
ch = []
ch.append({"title": "16 Plus、Amazonの新品が中古より安い", "scene": {"type": "bars", "heading": "iPhone 16 Plus 128GB、新品と中古", "unit": "円",
  "rows": [{"label": "新品", "median": 121900, "sub": "Amazon BF・12/7まで", "cue": "128GBの新品が", "say": "新品", "pick": True, "pickLabel": "安い"},
           {"label": "中古", "median": 133980, "sub": "真ん中・305件", "cue": "中古の真ん中は", "say": "中古"}]}})
ch.append({"title": "17 Pro Maxは容量で分かれる", "scene": {"type": "pairs", "heading": "17 Pro Max、新品と中古", "unit": "円",
  "legend": ["Amazonの新品", "中古の真ん中"], "colors": ["brand600", "inkMute"],
  "rows": [{"label": "512GB", "a": 228900, "b": 238780, "diffLabel": "新品 −9,880円", "cue": "512GBは"},
           {"label": "1TB", "a": 261900, "b": 263780, "diffLabel": "新品 −1,880円", "cue": "1TBは"},
           {"label": "2TB", "a": 314900, "b": 304800, "diffLabel": "中古 −10,100円", "cue": "2TBだけは"}]}})
S = "longform/assets/sound/"
data = {"date": "2026-11-30", "shops": 18, "source": "Amazon 11/30 0:04・中古は DB 11/29 23:58",
  "thumbnail": {"lines": ["Amazon BF", "16 Plus"], "badge": [{"text": "新品が中古より"}, {"text": "1.2万円安い", "red": True}], "footer": "17 Pro Maxは容量で逆転【12/7まで】"},
  "bgm": [{"from": 1, "file": S + "pastel-house.mp3", "vol": 0.038, "credit": "BGM: パステルハウス by かずち（OpenTracks）"}],
  "chapters": ch}
json.dump(data, open("longform/2026-11-30-bf-16plus/data.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(len(ch))
