#!/bin/bash
# Converte cada SVG em PNG (2x) usando o Chrome headless.
set -e
DIR=/home/kennedy/prohealth/docs/diagramas
TMP=/tmp/claude-1000/-home-kennedy-prohealth/22e26444-4a2d-4516-9ae6-224d257a1c0a/scratchpad/render
mkdir -p "$TMP"
for f in "$DIR"/*.svg; do
  b=$(basename "$f" .svg)
  w=$(grep -o '<svg[^>]* width="[0-9]*"' "$f" | head -1 | grep -o 'width="[0-9]*"' | grep -o '[0-9]*')
  h=$(grep -o '<svg[^>]* height="[0-9]*"' "$f" | head -1 | grep -o 'height="[0-9]*"' | grep -o '[0-9]*')
  printf '<!doctype html><html><body style="margin:0;background:#fff"><img src="file://%s" width="%s" height="%s" style="display:block"></body></html>' "$f" "$w" "$h" > "$TMP/$b.html"
  google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
    --window-size=${w},${h} --screenshot="$DIR/$b.png" "file://$TMP/$b.html" >/dev/null 2>&1
done
ls -la "$DIR"
