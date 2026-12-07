#!/usr/bin/env bash
#
# Autopost of the trade setups (Allan, 7 Dec 2026: "it needs an autopost to the website once the video was uploaded
# to YT"). Called by the Mac posting queue (~/Projects/trading-ideas/automation/run-tiktok.sh) after every pull and
# after every posting run, so a new Short is on the site within minutes, and tracked results follow too.
#
#   1. scripts/fetch-setups.mjs  joins the VPS feed with the Public Shorts → data/setups.json
#   2. nothing new vs the last commit → stop
#   3. build-site.mjs, the template tests, then commit ONLY the setup outputs and push (the push is the deploy)
#
# A new video publishes at once. Result-only changes publish at most every 15 minutes (GitHub Pages builds are
# limited to about 10 an hour). Never commits data/journal.json or journal/: the journal job owns those.
set -uo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"
LOG_DIR="$REPO/.logs"; mkdir -p "$LOG_DIR"; LOG="$LOG_DIR/setups.log"
log() { printf '%s  %s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" "$*" >>"$LOG"; }

# one run at a time, and never alongside the rankings or journal jobs (they also build and push)
if [ -f "$LOG_DIR/setups.pid" ] && kill -0 "$(cat "$LOG_DIR/setups.pid")" 2>/dev/null; then exit 0; fi
for f in update.pid journal.pid; do
  [ -f "$LOG_DIR/$f" ] && kill -0 "$(cat "$LOG_DIR/$f")" 2>/dev/null && { log "SKIP $f running"; exit 0; }
done
echo $$ >"$LOG_DIR/setups.pid"; trap 'rm -f "$LOG_DIR/setups.pid"' EXIT

OUT=$(node scripts/fetch-setups.mjs 2>>"$LOG") || { log "FAIL fetch-setups"; exit 1; }
if git diff --quiet -- data/setups.json && git ls-files --error-unmatch data/setups.json >/dev/null 2>&1; then exit 0; fi

NEW=$(printf '%s' "$OUT" | sed -n 's/.*"new_videos":\([0-9]*\).*/\1/p')
STAMP="$LOG_DIR/setups.last-push"
if [ "${NEW:-0}" = 0 ] && [ -f "$STAMP" ] && [ -z "$(find "$STAMP" -mmin +15)" ]; then exit 0; fi

if ! node scripts/build-site.mjs >/dev/null 2>>"$LOG"; then log "FAIL build-site"; exit 1; fi
if ! node --test test/unit/templates.test.mjs >/dev/null 2>>"$LOG"; then log "FAIL template tests, nothing committed"; exit 1; fi

PATHS=(data/setups.json index.html setups sitemap.xml)
git add -- "${PATHS[@]}"
if git diff --cached --quiet; then exit 0; fi
git commit -q -m "Setups: $(printf '%s' "$OUT" | sed -n 's/.*"setups":\([0-9]*\).*"videos":\([0-9]*\).*/\1 setups, \2 videos/p')" -- "${PATHS[@]}" \
  || { log "FAIL commit"; exit 1; }
if ! git pull --rebase --autostash --quiet origin main 2>>"$LOG"; then log "FAIL git pull"; git rebase --abort 2>/dev/null; exit 1; fi
if ! git push --quiet origin HEAD:main 2>>"$LOG"; then log "FAIL git push"; exit 1; fi
touch "$STAMP"
log "OK pushed $OUT"
