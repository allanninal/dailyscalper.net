#!/usr/bin/env bash
#
# Hourly journal sync, run on this machine by launchd (net.dailyscalper.journal).
#
# Reads the live MT5 account from the VPS terminal, rebuilds the site and, when
# a trade opened or closed, the balance moved or an open trade's floating P&L
# changed, commits and pushes. The push is the deploy (legacy GitHub Pages
# builder). With nothing open, or with the market closed, nothing commits.
#
# Install with:  scripts/install-schedule.sh
# Run by hand:   scripts/journal-update.sh
#
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO"

LOG_DIR="$REPO/.logs"
mkdir -p "$LOG_DIR"
LOG="$LOG_DIR/journal.log"

log() { printf '%s  %s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" "$*" >>"$LOG"; }

alive() { [ -f "$1" ] && kill -0 "$(cat "$1")" 2>/dev/null; }

# The daily rankings run owns the tree while it works; this hour can wait for the next.
if alive "$LOG_DIR/update.pid"; then
  log "SKIP rankings update is running"
  exit 0
fi
if alive "$LOG_DIR/journal.pid"; then
  log "SKIP previous journal run still going (pid $(cat "$LOG_DIR/journal.pid"))"
  exit 0
fi
echo $$ >"$LOG_DIR/journal.pid"
trap 'rm -f "$LOG_DIR/journal.pid"' EXIT

export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"

# Same list as update.sh: build-site.mjs regenerates all of these.
GENERATED=(data index.html 404.html rankings methodology partners tools journal blog setups sitemap.xml llms.txt)
# The setups autopost (setups-update.sh, 7 Dec 2026) may hold these uncommitted for up to 15 min; they are rebuilt and
# committed here too, so they must not block this job.
SETUPS_OUT=(':!data/setups.json' ':!index.html' ':!setups' ':!sitemap.xml')
# A failed build or test puts the generated files back (7 Dec 2026): one bad sync left journal.json dirty on 25 Nov
# and every later run refused to start for 12 days.
restore() { git checkout -- data/journal.json journal 2>/dev/null; git checkout -- "${GENERATED[@]}" "${SETUPS_OUT[@]}" 2>/dev/null; }

if ! git diff --quiet -- "${GENERATED[@]}" "${SETUPS_OUT[@]}"; then
  log "FAIL uncommitted changes in generated paths — resolve by hand first"
  exit 1
fi

git pull --rebase --quiet origin main 2>>"$LOG" || { log "FAIL git pull"; exit 1; }

# A single dropped tunnel or VPS hiccup should not cost the whole hour: try three times.
fetched=0
for attempt in 1 2 3; do
  if node scripts/fetch-journal.mjs >>"$LOG" 2>&1; then
    fetched=1
    break
  fi
  [ "$attempt" -lt 3 ] && { log "RETRY fetch-journal in 60 s (attempt $attempt failed)"; sleep 60; }
done
if [ "$fetched" -ne 1 ]; then
  log "FAIL fetch-journal — VPS terminal unreachable after 3 tries, nothing overwritten"
  exit 1
fi

if ! node scripts/build-site.mjs >/dev/null 2>>"$LOG"; then
  log "FAIL build-site — generated files restored"
  restore
  exit 1
fi

# Unit tests check the stats and the generated pages; never publish a build that fails them.
if ! node --test test/unit/ >/dev/null 2>>"$LOG"; then
  log "FAIL unit tests — nothing committed, generated files restored; next hour fetches again"
  node --test test/unit/ 2>&1 | grep -m3 -A1 "^✖\|AssertionError" >>"$LOG" || true
  restore
  exit 1
fi

git add "${GENERATED[@]}"

if git diff --staged --quiet; then
  log "OK no change"
  exit 0
fi

git commit --quiet -m "Journal: $(date -u '+%Y-%m-%d %H:%M') UTC"
BASE="$(git rev-parse origin/main)"
if git push --quiet origin main 2>>"$LOG"; then
  log "OK pushed — Pages will rebuild"
  node scripts/indexnow.mjs "$BASE" HEAD >>"$LOG" 2>&1 || log "WARN IndexNow ping failed"
else
  log "FAIL git push"
  exit 1
fi
