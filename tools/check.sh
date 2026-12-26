#!/bin/bash
# Checks what you have COMMITTED on GitHub's machines, not on Derek's Mac: typecheck, lint, the Free game's digest, and the
# test files you name. Takes two to four minutes and nothing of the Mac. Prints each part's answer, and what failed.
#
#   tools/check.sh [test file or folder ...]
#
# It never asks GitHub's API (its hourly limit is shared by us all): the check writes its answer to the branch checked/<name>.
set -euo pipefail
repo=https://github.com/yaoderek/littlecity.io.git
name="$(basename "$(git rev-parse --show-toplevel)")"
git diff --quiet HEAD || echo "note: uncommitted changes are not in this check"
c="$(git commit-tree 'HEAD^{tree}' -p HEAD -m "Check $name $(date +%s)" -m "tests: $*")"
sent=""
for _ in 1 2 3; do git push -q -f "$repo" "$c:refs/heads/try/$name" && sent=1 && break; sleep 10; done
[ -n "$sent" ] || { echo "error: could not send the work to GitHub: not checked"; exit 2; }
seen=""; sleep 60
for _ in $(seq 100); do
  now="$(git ls-remote "$repo" "refs/heads/checked/$name" 2>/dev/null | cut -f1 || true)"
  if [ -n "$now" ] && [ "$now" != "$seen" ]; then
    seen="$now"; git fetch -q --no-tags "$repo" "$now" 2>/dev/null || { seen=""; sleep 10; continue; }
    said="$(git log -1 --format=%B "$now")"
    case "$said" in
      "success $c"*) printf '%s\n' "$said" | tail -n +3; ! printf '%s\n' "$said" | grep -qi 'cancel' || { echo "error: a job was cancelled: not checked"; exit 1; }; exit 0 ;;
      *" $c"*) printf '%s\n' "$said" | tail -n +3; exit 1 ;;
    esac
  fi
  sleep 10
done
echo "no answer from GitHub in 18 minutes: not checked"; exit 2
