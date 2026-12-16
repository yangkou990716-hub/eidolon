#!/bin/bash
set -eu
export OUTPUT=${OUTPUT:-../qa/frames}
out="$OUTPUT"
mkdir -p "$out" results
node tests/replay.mjs 0 1 dry > results/replay.txt
pids=()
for i in 0 1 2 3;do
  node tests/replay.mjs "$i" 4 >"$out/render-$i.log" 2>&1 &
  pids+=($!)
done
for pid in "${pids[@]}"; do wait "$pid"; done
ffmpeg -hide_banner -loglevel error -y -framerate 20 -i "$out/%05d.jpg" -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -movflags +faststart "$out/EIDOLON-III.2.mp4"
