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
# Failure alert (Allan, 10 Dec 2026, after a silent 7-hour stop): email after 2 failed runs in a row, again every 12
# (~1 h), and once when it works again. Sent by the VPS notifier (Gmail app password stays in the VPS secrets.env).
FAILS="$LOG_DIR/setups.fails"; ALERTED="$LOG_DIR/setups.alerted"
notify() {  # subject, body -> email via the VPS (stdin, so nothing is quoted on a command line)
  printf '%s\n%s\n' "$1" "$2" | ssh -o ConnectTimeout=10 -o BatchMode=yes root@45.80.181.37 \
    'IFS= read -r S; B=$(cat); cd /opt/daily-scalper && set -a && . ./secrets.env && set +a && python3 automation/notify.py "$S" "$B"' \
    >/dev/null 2>>"$LOG" || log "WARN alert email not sent"
}
fail() {
  log "FAIL $1"
  local n=$(( $(cat "$FAILS" 2>/dev/null || echo 0) + 1 )); echo "$n" >"$FAILS"
  if [ "$n" = 2 ] || { [ "$n" -gt 2 ] && [ $(( (n - 2) % 12 )) = 0 ]; }; then
    notify "dailyscalper.net setups update FAILING ($n runs)" "The site update job (scripts/setups-update.sh on the Mac) failed $n times in a row.
Last step: $1
Last log lines:
$(tail -6 "$LOG" | cut -c1-200)

New setups and results are NOT reaching www.dailyscalper.net until this is fixed."
    touch "$ALERTED"
  fi
  exit 1
}
ok() {  # a run that ended well: clear the streak, say so if an alert went out
  if [ -f "$ALERTED" ]; then notify "dailyscalper.net setups update working again" "The site update job works again after $(cat "$FAILS" 2>/dev/null || echo some) failed runs. $1"; rm -f "$ALERTED"; fi
  rm -f "$FAILS"; exit 0
}

# one run at a time, and never alongside the rankings or journal jobs (they also build and push)
if [ -f "$LOG_DIR/setups.pid" ] && kill -0 "$(cat "$LOG_DIR/setups.pid")" 2>/dev/null; then exit 0; fi
for f in update.pid journal.pid course.pid; do
  [ -f "$LOG_DIR/$f" ] && kill -0 "$(cat "$LOG_DIR/$f")" 2>/dev/null && { log "SKIP $f running"; exit 0; }
done
echo $$ >"$LOG_DIR/setups.pid"; trap 'rm -f "$LOG_DIR/setups.pid"' EXIT

OUT=$(node scripts/fetch-setups.mjs 2>>"$LOG") || { fail "fetch-setups"; }
if git diff --quiet -- data/setups.json && git ls-files --error-unmatch data/setups.json >/dev/null 2>&1; then ok "No change."; fi

NEW=$(printf '%s' "$OUT" | sed -n 's/.*"new_videos":\([0-9]*\).*/\1/p')
STAMP="$LOG_DIR/setups.last-push"
if [ "${NEW:-0}" = 0 ] && [ -f "$STAMP" ] && [ -z "$(find "$STAMP" -mmin +15)" ]; then ok "Result change queued (15-min limit)."; fi

if ! node scripts/build-site.mjs >/dev/null 2>>"$LOG"; then fail "build-site"; fi
if ! node --test test/unit/templates.test.mjs >/dev/null 2>>"$LOG"; then fail "template tests, nothing committed"; fi

PATHS=(data/setups.json index.html setups sitemap.xml course llms.txt)  # course/: 17 Dec 2026
git add -- "${PATHS[@]}"
if git diff --cached --quiet; then ok "Nothing to commit."; fi
git commit -q -m "Setups: $(printf '%s' "$OUT" | sed -n 's/.*"setups":\([0-9]*\).*"videos":\([0-9]*\).*/\1 setups, \2 videos/p')" -- "${PATHS[@]}" \
  || { fail "commit"; }
if ! git pull --rebase --autostash --quiet origin main 2>>"$LOG"; then git rebase --abort 2>/dev/null; fail "git pull"; fi
BASE="$(git rev-parse origin/main)"
if ! git push --quiet origin HEAD:main 2>>"$LOG"; then fail "git push"; fi
node scripts/indexnow.mjs "$BASE" HEAD >>"$LOG" 2>&1 || log "WARN IndexNow ping failed"
touch "$STAMP"
log "OK pushed $OUT"
ok "Pushed $OUT."
