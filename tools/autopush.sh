#!/bin/bash
# Periodic checkpoint push (lane A). Usage: tools/autopush.sh [intervalSec]
cd "$(dirname "$0")/.." || exit 1
INT=${1:-1800}
while true; do
  sleep "$INT"
  sed -i "s/^LAST_PUSH_UTC:.*/LAST_PUSH_UTC: $(date -u +%Y-%m-%dT%H:%MZ)/" STATUS.md
  git add -A >/dev/null 2>&1
  if ! git diff --cached --quiet; then
    git commit -q -m "checkpoint: lane A auto-push $(date -u +%H:%MZ)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01QRF6J7Nj8dxZ9zBesppS9c"
  fi
  for i in 1 2 3 4; do
    git pull -q --rebase --autostash origin main && git push -q origin main && break
    sleep $((i*10))
  done
done
