#!/bin/bash
# Takes a turn before running something heavy on Derek's Mac, which many agents share.
#
#   tools/turn.sh gpu   <command…>   a headless browser (shots, e2e, a dev-server check): 2 at a time
#   tools/turn.sh heavy <command…>   typecheck, lint, digest, vitest: 2 at a time, vitest with 3 workers (2026-12-22: at 3
#                                and with typechecks outside the queue, 16 GB swapped and every job ran twenty times slower)
#   tools/turn.sh alone <command…>   (Platform 38) a timing: both gpu slots, so no other browser runs. It draws for the first as all
#                                do, then takes the second the moment it is free, not to hold the first idle. Keep it to a few minutes.
#
# Waits for a free slot (up to 30 minutes), runs the command, frees the slot. A slot whose holder
# has died is taken over. Slots are shared by every worktree: /tmp/lc-turn/<pool>/<n>.
set -u
pool="${1:?pool: gpu or heavy}"; shift
# (Those who want to be alone stand in a line of their own first: two of them with one gpu slot each would wait for each other.)
if [ "$pool" = alone ]; then exec "$0" line "$0" gpu env LC_TURN_POLL=0.2 "$0" gpu "$@"; fi
poll="${LC_TURN_POLL:-3}"; unset LC_TURN_POLL
case "$pool" in gpu) slots=2 ;; line) slots=1 ;; heavy) slots=2; export VITEST_MAX_WORKERS="${VITEST_MAX_WORKERS:-3}" ;; *) echo "turn.sh: unknown pool '$pool'" >&2; exit 2 ;; esac
dir="/tmp/lc-turn/$pool"; mkdir -p "$dir"
mine=""
release() { [ -n "$mine" ] && rm -rf "$mine"; }
trap release EXIT
trap 'release; exit 130' INT TERM
began=$SECONDS
while [ -z "$mine" ]; do
  for n in $(seq 1 "$slots"); do
    slot="$dir/$n"
    if mkdir "$slot" 2>/dev/null; then echo $$ > "$slot/pid"; mine="$slot"; break; fi
    holder="$(cat "$slot/pid" 2>/dev/null || true)"
    if [ -z "$holder" ] || ! kill -0 "$holder" 2>/dev/null; then
      # The holder is gone (or never wrote its pid: give it a moment first).
      sleep 1
      holder="$(cat "$slot/pid" 2>/dev/null || true)"
      if [ -z "$holder" ] || ! kill -0 "$holder" 2>/dev/null; then rm -rf "$slot"; fi
    fi
  done
  if [ -z "$mine" ]; then
    [ $((SECONDS - began)) -ge 1800 ] && { echo "turn.sh: no free $pool slot after 30 minutes" >&2; exit 75; }
    sleep "$poll"
  fi
done
"$@"
