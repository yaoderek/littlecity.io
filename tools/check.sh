#!/bin/bash
# Checks what you have COMMITTED on GitHub's machines, not on Derek's Mac: typecheck, lint, the Free game's digest, and the
# test files you name. Takes one to three minutes and nothing of the Mac. Prints only what failed.
#
#   tools/check.sh [test file or folder ...]
set -euo pipefail
repo=yaoderek/littlecity.io
name="$(basename "$(git rev-parse --show-toplevel)")"
git diff --quiet HEAD || echo "note: uncommitted changes are not in this check"
c="$(git commit-tree 'HEAD^{tree}' -p HEAD -m "Check $name $(date +%s)" -m "tests: $*")"
git push -q -f "https://github.com/$repo.git" "$c:refs/heads/try/$name" 2>/dev/null
# (GitHub allows 5,000 questions an hour to all of us together: so this asks seldom, and waits when they are used up.)
ask() { # the answer of one gh call; at the hour's limit it waits for the next hour, a minute at a time
  local out; for _ in $(seq 60); do
    if out="$(gh "$@" 2>&1)"; then printf '%s\n' "$out"; return 0; fi
    case "$out" in *"rate limit"*) echo "GitHub's hourly limit is used up: waiting" >&2; sleep 60 ;; *) return 1 ;; esac
  done; return 1
}
id=""; sleep 15
for _ in $(seq 8); do
  id="$(ask api "repos/$repo/actions/workflows/check.yml/runs?head_sha=$c&per_page=1" -q '.workflow_runs[0].id // empty' || true)"
  [ -n "$id" ] && break; sleep 10
done
[ -n "$id" ] || { echo "GitHub did not start the check"; exit 2; }
sleep 60
for _ in $(seq 40); do
  [ "$(ask api "repos/$repo/actions/runs/$id" -q .status || true)" = completed ] && break; sleep 20
done
ask run view "$id" -R $repo --json jobs -q '.jobs[] | "\(.name): \(.conclusion)"'
[ "$(ask run view "$id" -R $repo --json conclusion -q .conclusion)" = success ] && exit 0
ask run view "$id" -R $repo --json jobs -q '.jobs[] | select(.conclusion=="failure") | .databaseId' | while read -r j; do
  ask api "repos/$repo/actions/jobs/$j/logs" | sed $'s/\x1b\\[[0-9;]*m//g; s/^[0-9TZ:.-]* //' | grep -E "##\[error\]|error |FAIL|AssertionError|✖|^ +[0-9]+:[0-9]+ |Tests |digest" | cut -c1-600 | head -60
done
exit 1
