#!/usr/bin/env bash
#
# Free course daily update (Allan, 17 Dec 2026: "make sure that the job is working in relation to updating daily the
# /course/"). A lesson goes public on YouTube at 14:00 UTC (10 PM PH). The lesson pages switch the player on by
# themselves, but the transcript, the VideoObject data, the sitemap entry, "N of 28 out now" and the home banner come
# from a build. launchd net.dailyscalper.course runs this at 22:05 and 22:35 PH (second run = retry), and the other two
# site jobs now also commit course/ whenever they build.
#
#   build-site.mjs → template tests → commit course/, sitemap.xml, llms.txt, index.html → push (the push is the deploy)
#
set -uo pipefail
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"
LOG_DIR="$REPO/.logs"; mkdir -p "$LOG_DIR"; LOG="$LOG_DIR/course.log"
log() { printf '%s  %s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" "$*" >>"$LOG"; }
notify() {  # subject, body -> email via the VPS notifier (same as setups-update.sh)
  printf '%s\n%s\n' "$1" "$2" | ssh -o ConnectTimeout=10 -o BatchMode=yes root@45.80.181.37 \
    'IFS= read -r S; B=$(cat); cd /opt/daily-scalper && set -a && . ./secrets.env && set +a && python3 automation/notify.py "$S" "$B"' \
    >/dev/null 2>>"$LOG" || log "WARN alert email not sent"
}
fail() { log "FAIL $1"; [ "${RETRY_RUN:-0}" = 1 ] || [ "$(date +%H)" -ge 22 -a "$(date +%M)" -ge 30 ] && notify "dailyscalper.net course update FAILED" "scripts/course-update.sh on the Mac failed: $1
$(tail -6 "$LOG" | cut -c1-200)

Today's lesson page has no transcript/sitemap entry until a build is pushed."; exit 1; }

# wait for the other site jobs (they build and push too), up to 10 minutes
for i in $(seq 1 60); do
  busy=0
  for f in setups.pid update.pid journal.pid; do
    [ -f "$LOG_DIR/$f" ] && kill -0 "$(cat "$LOG_DIR/$f")" 2>/dev/null && busy=1
  done
  [ $busy = 0 ] && break; sleep 10
done
[ $busy = 1 ] && fail "other site job still running after 10 min"
echo $$ >"$LOG_DIR/course.pid"; trap 'rm -f "$LOG_DIR/course.pid"' EXIT

git pull --quiet --rebase --autostash origin main 2>>"$LOG" || log "WARN git pull failed, building on local main"
node scripts/build-site.mjs >/dev/null 2>>"$LOG" || fail "build-site"
node --test test/unit/templates.test.mjs >/dev/null 2>>"$LOG" || fail "template tests, nothing committed"

PATHS=(course sitemap.xml llms.txt index.html)
git add -- "${PATHS[@]}"
if git diff --staged --quiet -- "${PATHS[@]}"; then log "OK no change"; exit 0; fi
OUT=$(ls course | grep -c '^lesson-'); LIVE=$(grep -c 'course/lesson-' sitemap.xml)
git commit -q -m "Course: $LIVE of 28 lessons out" -- "${PATHS[@]}" || fail "git commit"
BASE="$(git rev-parse origin/main)"
git push --quiet origin HEAD:main 2>>"$LOG" || fail "git push"
node scripts/indexnow.mjs "$BASE" HEAD >>"$LOG" 2>&1 || log "WARN IndexNow ping failed"
log "OK pushed: $LIVE of 28 lessons in the sitemap ($OUT pages)"
