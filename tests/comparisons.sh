#!/bin/bash
set -euo pipefail
old=$(mktemp -d)
trap 'rm -rf "$old"' EXIT
if [ -n "${1:-}" ]; then
  cp -R "$1/src" "$old/src"
else
  git archive fdc8cfe43581d7d49c19a80a84339067b28d26b4 src | tar -xf - -C "$old"
fi
printf '%s\n' '{"type":"module"}' > "$old/package.json"
printf '\nexport const ui={g,start,say,refresh,pins,paint}\n' >> "$old/src/interface.js"
SRC="$old/src" node tests/gallery.mjs
node tests/gallery.mjs
