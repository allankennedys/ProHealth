#!/bin/bash
# Converte cada SVG em PNG (2x) usando o Chrome headless.
set -e
DIR=/home/kennedy/prohealth/docs/diagramas
TMP=$(mktemp -d)
for f in "$DIR"/*.svg; do
  b=$(basename "$f" .svg)
  w=$(grep -o '<svg[^>]* width="[0-9]*"' "$f" | head -1 | grep -o 'width="[0-9]*"' | grep -o '[0-9]*')
  h=$(grep -o '<svg[^>]* height="[0-9]*"' "$f" | head -1 | grep -o 'height="[0-9]*"' | grep -o '[0-9]*')
  printf '<!doctype html><html><body style="margin:0;background:#fff"><img src="file://%s" width="%s" height="%s" style="display:block"></body></html>' "$f" "$w" "$h" > "$TMP/$b.html"
  timeout 120 google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --force-device-scale-factor=2 --user-data-dir="$TMP/perfil" \
    --window-size=${w},$((h+300)) --screenshot="$TMP/$b-full.png" "file://$TMP/$b.html" >/dev/null 2>&1
  convert "$TMP/$b-full.png" -crop $((w*2))x$((h*2))+0+0 +repage "$DIR/$b.png"
done
ls -la "$DIR"
