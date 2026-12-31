#!/bin/bash
# Takes a turn before running something heavy on Derek's Mac, which many agents share.
#
#   tools/turn.sh gpu   <command…>   a headless browser (shots, e2e, a dev-server check): 2 at a time
#   tools/turn.sh heavy <command…>   one small test file: 1 at a time, 2 workers. A typecheck or a whole lint is refused here: GitHub runs them
#                                (tools/check.sh). 2026-12-30: five typechecks at once took ten minutes each and froze Derek's Mac.
#   tools/turn.sh alone <command…>   (Platform 38) a timing: both gpu slots, so no other browser runs. It draws for the first as all
#                                do, then takes the second the moment it is free, not to hold the first idle. Keep it to a few minutes.
#   tools/turn.sh playing            (Platform 39) says whether someone plays in a browser of their own on this Mac now (exit 0: yes)
#
# Waits for a free slot (up to 30 minutes; a gpu one an hour), runs the command, frees the slot. A slot whose holder
# has died is taken over. Slots are shared by every worktree: /tmp/lc-turn/<pool>/<n>.
#
# (Platform 39) A headless browser slows the game Derek plays on the same card: while they play, gpu turns wait, 20 minutes
# at most, then go one at a time.
set -u
pool="${1:?pool: gpu, heavy or alone}"; shift
# The sign of play: in a browser of theirs (an app, never an agent's headless one) a page and the browser's graphics process are both
# busy, as only something drawn all the time makes them. Playing: 50 and 18 (macOS counts over the last minute); reading: under 5 each.
# And a hand on the mouse or the keys within five minutes: a game left open in a tab, with nobody there, held every turn back for two hours.
playing() {
  idle="$(ioreg -n IOHIDSystem 2>/dev/null | awk '/"HIDIdleTime"/ { printf "%d", $NF / 1e9; exit }')"
  [ "${idle:-0}" -lt 300 ] || return 1
  ps -axo pcpu=,args= | awk '
    /headless|awk/ { next }
    /\/Applications\/(Comet|Google Chrome|Brave Browser|Microsoft Edge|Arc)[^\/]*\.app\/.*--type=renderer/ { if ($1 > page) page = $1 }
    /\/Applications\/(Comet|Google Chrome|Brave Browser|Microsoft Edge|Arc)[^\/]*\.app\/.*--type=gpu-process/ { if ($1 > card) card = $1 }
    /com\.apple\.WebKit\.WebContent/ { if ($1 > page2) page2 = $1 }
    /com\.apple\.WebKit\.GPU/ { if ($1 > card2) card2 = $1 }
    END { exit !((page >= 20 && card >= 10) || (page2 >= 20 && card2 >= 10)) }'
}
if [ "$pool" = playing ]; then if playing; then echo yes; else echo no; exit 1; fi; exit 0; fi
# (Those who want to be alone stand in a line of their own first: two of them with one gpu slot each would wait for each other.)
if [ "$pool" = alone ]; then exec "$0" line "$0" gpu env LC_TURN_POLL=0.2 "$0" gpu "$@"; fi
# (`second`: the other half of an `alone`, which has waited for the player already.)
second="${LC_TURN_POLL:+1}"; poll="${LC_TURN_POLL:-3}"; unset LC_TURN_POLL
most=1800
case "$pool" in gpu) slots=2; most=3600 ;; line) slots=1; most=7200 ;; heavy) slots=1; export VITEST_MAX_WORKERS="${VITEST_MAX_WORKERS:-2}" ;; *) echo "turn.sh: unknown pool '$pool'" >&2; exit 2 ;; esac
case " $* " in *" tsc "*|*"tsc --noEmit"*) echo "turn.sh: no typecheck on this Mac: tools/check.sh runs it on GitHub" >&2; exit 2 ;; esac
dir="/tmp/lc-turn/$pool"; mkdir -p "$dir"
mine=""
release() { [ -n "$mine" ] && rm -rf "$mine"; }
trap release EXIT
trap 'release; exit 130' INT TERM
began=$SECONDS; told=""
while [ -z "$mine" ]; do
  free=$slots
  if [ "$pool" = gpu ] && [ -z "$second" ] && playing; then
    [ -z "$told" ] && { echo "turn.sh: Derek is playing on this Mac: waiting, 20 minutes at most" >&2; told=1; }
    if [ $((SECONDS - began)) -lt 1200 ]; then sleep 15; continue; fi
    free=1
  fi
  for n in $(seq 1 "$free"); do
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
    [ $((SECONDS - began)) -ge "$most" ] && { echo "turn.sh: no free $pool slot after $((most / 60)) minutes" >&2; exit 75; }
    sleep "$poll"
  fi
done
"$@"
