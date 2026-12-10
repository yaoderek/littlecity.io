#!/bin/bash
# Derek's preview on port 5198 is a BUILT copy of the trunk, served by `vite preview` from the worktree
# wt-lights-preview: it loads at once and never reloads under him when the trunk changes. Run this to put
# the trunk's current state into it (he reloads the page when told to). The dev server is not used for him.
set -eu
here="$(cd "$(dirname "$0")/.." && pwd)"
prev="$here/../wt-lights-preview"
git -C "$prev" checkout -q --detach "$(git -C "$here" rev-parse lights/main)"
(cd "$prev" && npx vite build >/dev/null)
git -C "$prev" log -1 --format='preview now at %h %s' | cut -c1-100
