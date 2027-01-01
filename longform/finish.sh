#!/bin/bash
# 書き出しの一括（12/22〜）: 時間割 → 書き出し → リミッター → 検査 → ちらつき → 確認用 720p。使い方: bash longform/finish.sh longform/<フォルダ>
# リミッター（真のピーク -1 dBTP 以下）は video.tsx に入っていないので、書き出しは必ずこれで行う（4倍の細かさで見て止める・1/1〜。48kHz のままだと山を見のがして +1.2 dBTP になった）
set -e
D="$1"; [ -f "$D/data.json" ] || { echo "使い方: bash longform/finish.sh longform/<フォルダ>"; exit 1; }
grep -q "〔仮〕" "$D/script.md" && { echo "script.md に〔仮〕の台詞が残っている。確定した数字に直して印を消してから書き出す"; exit 1; }
export NODE_PATH="$(pwd -W 2>/dev/null || pwd)/node_modules" PYTHONIOENCODING=utf-8
X="npx tsx --tsconfig .claude/tsconfig.longform.json"
$X longform/timeline.ts "$D" > /dev/null
$X longform/video.tsx "$D" > "$D/video.log" 2>&1 || { tail -20 "$D/video.log"; exit 1; }
ffmpeg -v error -y -i "$D/video.mp4" -c:v copy -af "aresample=192000,alimiter=limit=0.80:level=false:attack=2:release=60,aresample=48000" -c:a aac -b:a 256k -movflags +faststart "$D/video-lim.mp4"
mv -f "$D/video-lim.mp4" "$D/video.mp4"
# 検査・ちらつき・確認用 720p は同じ video.mp4 を読むだけなので同時に進める（1/1〜）
ffmpeg -v error -y -i "$D/video.mp4" -vf scale=1280:-2 -c:v libx264 -crf 30 -preset veryfast -c:a aac -b:a 96k "$D/review-720p.mp4" & P720=$!
python longform/flicker-check.py "$D/video.mp4" > "$D/flicker.log" 2>&1 & PF=$!
$X longform/video.tsx "$D" check 2>&1 | grep -v 見本 | tee "$D/check.log"
wait $PF || echo "ちらつきあり。直して書き出し直す" >> "$D/flicker.log"
cat "$D/flicker.log"
wait $P720
