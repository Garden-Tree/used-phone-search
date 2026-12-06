import json
# ゲオの発表（PR TIMES 12/4）と中古の中央値（DB 12/5 21:58・ジャンク除く）
ch = []
ch.append({"title": "iPhone 15は相場より1.5万円安い", "scene": {"type": "bars", "heading": "iPhone 15 128GB", "unit": "円",
  "rows": [{"label": "ゲオのセール", "median": 76780, "sub": "12/12から", "cue": "7万6,780円なのだ", "say": "ゲオのセール", "pick": True, "pickLabel": "安い"},
           {"label": "中古の真ん中", "median": 91700, "sub": "1,948台", "cue": "真ん中は", "say": "中古の真ん中"},
           {"label": "保証1年の最安", "median": 81300, "sub": "732台", "cue": "保証1年の店で", "say": "保証1年の最安"}]}})
ch.append({"title": "iPhone 13も1万円安い", "scene": {"type": "bars", "heading": "iPhone 13 128GB", "unit": "円",
  "rows": [{"label": "ゲオのセール", "median": 40480, "sub": "12/12から", "cue": "4万480円で", "say": "ゲオのセール", "pick": True, "pickLabel": "安い"},
           {"label": "中古の真ん中", "median": 50800, "sub": "1,068台", "cue": "真ん中より", "say": "中古の真ん中"},
           {"label": "電池85%以上の最安", "median": 43980, "sub": "", "cue": "電池85%以上で", "say": "電池85%以上の最安"}]}})
S = "longform/assets/sound/"
data = {"date": "2026-12-06", "shops": 18, "source": "ゲオの発表 12/4・中古は DB 12/5 21:58",
  "thumbnail": {"lines": ["ゲオのセール", "iPhone 15"], "badge": [{"text": "相場より"}, {"text": "1.5万円安い", "red": True}], "footer": "13も1万円安い【12/12から】"},
  "bgm": [{"from": 1, "file": S + "pastel-house.mp3", "vol": 0.038, "credit": "BGM: パステルハウス by かずち（OpenTracks）"}],
  "chapters": ch}
json.dump(data, open("longform/2026-12-06-geo-xmas-sale/data.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(len(ch))
