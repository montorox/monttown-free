#!/bin/bash
# Builds your MontTown studio (the folder where videos are made), installs everything it needs and renders one test picture.
# usage: bash setup.sh [folder]   (default: $MONTTOWN_HOME, else ~/MontTownStudio)
set -e
SKILL="$(cd "$(dirname "$0")" && pwd)"; T="${1:-${MONTTOWN_HOME:-$HOME/MontTownStudio}}"
for c in node npm ffmpeg; do command -v "$c" >/dev/null || { echo "Missing $c. On a Mac: brew install $c   Then run setup again."; exit 1; }; done
PY=""; for v in 3.12 3.11; do command -v python$v >/dev/null && { PY=python$v; break; }; done
if [ -z "$PY" ]; then echo "Missing Python 3.12. On a Mac: brew install python@3.12   Then run setup again."; exit 1; fi
if [ -e "$T/package.json" ]; then
  # existing studio (e.g. Free -> Pro, or an update): replace the engine, tools and examples; your own videos, audio and renders stay
  echo "Updating the studio in $T (your own videos stay)."
  rm -rf "$T/src/engine" "$T/scripts" "$T/scaffold"
  cp -R "$SKILL/templates/studio/src/engine" "$SKILL/templates/studio/scripts" "$SKILL/templates/studio/scaffold" "$T/" 2>/dev/null; mv "$T/engine" "$T/src/engine"
  for f in package.json package-lock.json tsconfig.json remotion.config.ts .env.sh .gitignore src/index.ts src/videos/lookdev.ts src/videos/kitdev.ts; do cp "$SKILL/templates/studio/$f" "$T/$f"; done
  cp -R "$SKILL/templates/studio/public/." "$T/public/"
  for v in "$SKILL"/templates/studio/src/videos/*/; do v="${v%/}"; rm -rf "$T/src/videos/$(basename "$v")"; cp -R "$v" "$T/src/videos/"; done
  grep -q "videos/aldi" "$T/src/Root.tsx" 2>/dev/null || { [ -d "$SKILL/templates/studio/src/videos/aldi" ] && echo "Note: add the Aldi example to src/Root.tsx (see the skill's templates/studio/src/Root.tsx)."; }
else
  mkdir -p "$T"; cp -R "$SKILL/templates/studio/." "$T/"
fi
cd "$T"
npm install --no-audit --no-fund
[ -x .venv/bin/python ] || $PY -m venv .venv; .venv/bin/pip install --quiet --upgrade pip
.venv/bin/pip install --quiet numpy scipy soundfile pyloudnorm pillow faster-whisper
. ./.env.sh; COMP=KitV node scripts/stills.mjs out/setup_ 60 0.3 && rm -f out/setup_60.jpg && echo "render ok: $T"
