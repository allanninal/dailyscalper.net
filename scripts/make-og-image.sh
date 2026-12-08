#!/bin/bash
# Renders scripts/og-image.html to /og-image.png (1200x630 link preview) with headless Google Chrome.
# After changing the image, bump OG_VERSION in scripts/templates.mjs so Facebook/X fetch the new one.
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1200,630 --screenshot="$PWD/og-image.png" "file://$PWD/scripts/og-image.html" 2>/dev/null
command -v oxipng >/dev/null && oxipng -q -o 4 --strip safe og-image.png || true
file og-image.png
