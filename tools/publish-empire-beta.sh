#!/bin/bash
# Publishes the Empire beta from this commit to https://littlecity.io/empire/, and nothing else: the live game's files are left
# exactly as they are (its own publish, tools/deploy-pages.sh, carries /empire/ along). Run from the repo root.
#   tools/publish-empire-beta.sh           build and publish
#   tools/publish-empire-beta.sh --dry     build, and say what would change
#   tools/publish-empire-beta.sh --remove  take the beta down
set -euo pipefail
repo=https://github.com/yaoderek/littlecity.io.git
sha="$(git rev-parse --short HEAD)"
git diff --quiet HEAD || { echo "commit first: what is published is a commit" >&2; exit 1; }
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
git fetch -q --no-tags "$repo" gh-pages
live="$(git rev-parse FETCH_HEAD)"
export GIT_INDEX_FILE="$tmp/index"
git read-tree "$live"
git rm -rq --cached --ignore-unmatch empire
if [ "${1:-}" != --remove ]; then
  node tools/build-empire-beta.mjs "$tmp/dist"
  mkdir "$tmp/site"; mv "$tmp/dist" "$tmp/site/empire"
  # The files of the build that is live now stay one publish longer: a page opened before this one still asks for them.
  git archive "$live" empire | tar -x -C "$tmp" 2>/dev/null || mkdir -p "$tmp/empire/assets"
  (cd "$tmp/empire" && { cat files.txt 2>/dev/null || ls assets; }) | while read -r f; do
    [ -e "$tmp/site/empire/assets/$f" ] || cp "$tmp/empire/assets/$f" "$tmp/site/empire/assets/$f"
  done
  git --work-tree="$tmp/site" add -f empire
fi
tree="$(git write-tree)"
changed="$(git diff --name-only "$live" "$tree" | grep -v '^empire/' || true)"
[ -z "$changed" ] || { echo "this would change the live game: not publishing"; echo "$changed"; exit 1; }
git diff --shortstat "$live" "$tree"
[ "${1:-}" != --dry ] || { echo "dry run: nothing published"; exit 0; }
# One commit with no history, as deploy-pages.sh leaves it; its message still names the live game's own commit first. Refused if
# anyone published in the meantime.
was="$(git log -1 --format=%s "$live" | sed 's/ + Empire beta .*//')"
what=" + Empire beta $sha"; [ "${1:-}" != --remove ] || what=""
c="$(git commit-tree "$tree" -m "$was$what")"
git -c http.postBuffer=524288000 push -q --force-with-lease="gh-pages:$live" "$repo" "$c:refs/heads/gh-pages"
gh api -X POST repos/yaoderek/littlecity.io/pages/builds >/dev/null 2>&1 || true
echo "published: $was$what"
