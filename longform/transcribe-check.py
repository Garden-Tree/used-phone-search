"""声を書き出したあとの読みの確認（12/1〜）。voice-draft.ts が作った行ごとの wav を Whisper で文字起こしし、台詞と比べる

    python longform/transcribe-check.py longform/<フォルダ> [--model small] [--all]

- 行の wav は <フォルダ>/voice-draft/list.txt の順（無音 sil-*.wav は飛ばす）。台詞は同じ名前の .json の text
- 台詞と文字起こしをひらがなにそろえずに比べる（漢字とかなの違いでも下がる）。似ている度合いの低い行から出すので、上から耳で聞く・kana を見る
- 出力: 画面と <フォルダ>/transcribe-check.txt・transcribe-check.json（全行。確認画面 longform/review が読む）。CPU で small は 9分の動画で約4分
- 一度聞いた wav の結果は longform/assets/transcribe-cache.json に残し、次からは音声が変わった行だけ聞き直す（1/1〜。中身のハッシュで見分ける）。全部聞き直すときは --fresh
"""
import difflib, hashlib, json, os, pathlib, re, sys, unicodedata

args = sys.argv[1:]
d = pathlib.Path(args[0])
model_name = args[args.index("--model") + 1] if "--model" in args else "small"
show_all = "--all" in args

lst = (d / "voice-draft" / "list.txt").read_text(encoding="utf-8").splitlines()
wavs = [pathlib.Path(re.match(r"file '(.*)'", l).group(1)) for l in lst if l.startswith("file ")]
wavs = [w for w in wavs if not w.name.startswith("sil-")]

def norm(s):
    s = unicodedata.normalize("NFKC", s)
    s = "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s)  # カタカナ→ひらがな
    return re.sub(r"[\s、。，．,.！？!?「」『』（）()・…ー〜~:：]", "", s).lower()

CACHE = pathlib.Path(__file__).parent / "assets" / "transcribe-cache.json"
try:
    cache = json.loads(CACHE.read_text(encoding="utf-8"))
except (FileNotFoundError, json.JSONDecodeError):
    cache = {}

def save():
    tmp = CACHE.with_suffix(f".{os.getpid()}.tmp")
    tmp.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, CACHE)

m = None  # 聞き直す行があるときだけ読み込む
rows, new = [], []
for i, w in enumerate(wavs, 1):
    meta = json.loads(w.with_suffix(".json").read_text(encoding="utf-8"))
    text = meta["text"]
    key = f"{model_name}:{hashlib.sha1(w.read_bytes()).hexdigest()}"
    if "--fresh" in args or key not in cache:
        if m is None:
            import whisper
            m = whisper.load_model(model_name, device="cpu")
        cache[key] = m.transcribe(str(w), language="ja", fp16=False, temperature=0, condition_on_previous_text=False)["text"].strip()
        new.append(i)
        if len(new) % 25 == 0:
            save()
    heard = cache[key]
    ratio = difflib.SequenceMatcher(None, norm(text), norm(heard)).ratio()
    rows.append((ratio, i, text, heard, meta.get("kana", ""), str(w)))
    if i % 25 == 0:
        print(f"{i}/{len(wavs)}", file=sys.stderr)

if new:
    save()
rows.sort()
out = []
for ratio, i, text, heard, kana, _ in rows:
    if not show_all and ratio >= 0.85:
        continue
    out.append(f"[{ratio:.2f}] #{i}\n  台詞: {text}\n  聞こえ: {heard}\n  kana: {kana}")
out.append(f"\n{len(rows)} 行中 {sum(1 for r in rows if r[0] < 0.85)} 行が 0.85 未満・今回聞き直した行 {len(new)}: {' '.join(f'#{i}' for i in new[:60])}")
txt = "\n".join(out)
(d / "transcribe-check.json").write_text(json.dumps([dict(index=i, wav=wp, text=t, heard=h, score=round(r, 3), kana=k) for r, i, t, h, k, wp in sorted(rows, key=lambda x: x[1])], ensure_ascii=False, indent=1), encoding="utf-8")
(d / "transcribe-check.txt").write_text(txt + "\n", encoding="utf-8")
sys.stdout.buffer.write((txt + "\n").encode("utf-8"))
