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
id=""
for _ in $(seq 20); do
  id="$(gh run list -R $repo --workflow check.yml --commit "$c" -L 1 --json databaseId -q '.[0].databaseId' 2>/dev/null || true)"
  [ -n "$id" ] && break; sleep 3
done
[ -n "$id" ] || { echo "GitHub did not start the check"; exit 2; }
gh run watch "$id" -R $repo --interval 10 >/dev/null 2>&1 || true
gh run view "$id" -R $repo --json jobs -q '.jobs[] | "\(.name): \(.conclusion)"'
[ "$(gh run view "$id" -R $repo --json conclusion -q .conclusion)" = success ] && exit 0
gh run view "$id" -R $repo --json jobs -q '.jobs[] | select(.conclusion=="failure") | .databaseId' | while read -r j; do
  gh api "repos/$repo/actions/jobs/$j/logs" | sed $'s/\x1b\\[[0-9;]*m//g; s/^[0-9TZ:.-]* //' | grep -E "##\[error\]|error |FAIL|AssertionError|✖|^ +[0-9]+:[0-9]+ |Tests |digest" | cut -c1-600 | head -60
done
exit 1
