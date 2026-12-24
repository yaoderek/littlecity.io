#!/bin/bash
# Publishes a DEV PREVIEW of the trunk (Empire included) to https://yaoderek.github.io/littlecity-dev/
# (repo yaoderek/littlecity-dev, branch gh-pages, built files only). Not the live site, never littlecity.io.
#
# That address shares its browser storage with the old forwarding page (yaoderek.github.io/littlecity/),
# where players' towns may still be waiting to be carried over. So the preview is given storage of its
# own: a small script at the top of every page prefixes every localStorage key and IndexedDB name with
# "dev:", and it can never read or write a live town. The front page opens Empire itself, the saved empire or a
# new one from landfall (?empire=1); ?restart=1 forgets the saved empire and starts again; ?free=1 opens Free build. It also: has no CNAME, posts to no forum, sends no
# analytics, and tells search engines to stay out.
set -eu
here="$(cd "$(dirname "$0")/.." && pwd)"
src="$here/../wt-lights-publish" # a folder only this script uses: a merge half done elsewhere cannot stop it
[ -d "$src" ] || { git -C "$here" worktree add -q --detach "$src" lights/main; ln -s "$(cd "$here/node_modules" && pwd -P)" "$src/node_modules"; }
out="${TMPDIR:-/tmp}/littlecity-dev-dist"
repo="yaoderek/littlecity-dev"
git -C "$src" checkout -q --detach "$(git -C "$here" rev-parse lights/main)"
sha="$(git -C "$src" rev-parse --short HEAD)"
rm -rf "$out"
(cd "$src" && VITE_FORUM_URL= VITE_POSTHOG_KEY= npx vite build --base=/littlecity-dev/ --outDir "$out" --emptyOutDir >/dev/null)
rm -f "$out/CNAME" "$out/sitemap.xml"
printf 'User-agent: *\nDisallow: /\n' > "$out/robots.txt"
touch "$out/.nojekyll"
shim='<meta name="robots" content="noindex,nofollow"><script>(function(){var P="dev:",S=Storage.prototype,g=S.getItem,s=S.setItem,r=S.removeItem;S.getItem=function(k){return g.call(this,P+k)};S.setItem=function(k,v){return s.call(this,P+k,v)};S.removeItem=function(k){return r.call(this,P+k)};var F=IDBFactory.prototype,o=F.open,d=F.deleteDatabase;F.open=function(n,v){return v===undefined?o.call(this,P+n):o.call(this,P+n,v)};F.deleteDatabase=function(n){return d.call(this,P+n)};if(/\/littlecity-dev\/(index\.html)?$/.test(location.pathname)){var q=new URLSearchParams(location.search),go=function(){location.replace(location.pathname+"?empire=1")};if(q.has("restart")){var x=indexedDB.deleteDatabase("little-city-lights");x.onsuccess=x.onerror=x.onblocked=go;}else if(!q.has("empire")&&!q.has("free")){go();}}})();</script>'
find "$out" -name '*.html' -print0 | while IFS= read -r -d '' f; do
  SHIM="$shim" perl -0pi -e 's/<head([^>]*)>/"<head$1>".$ENV{SHIM}/e' "$f"
done
grep -q 'dev:' "$out/index.html" || { echo "the storage shim is not in index.html: not publishing" >&2; exit 1; }
[ ! -e "$out/CNAME" ] || { echo "a CNAME is in the build: not publishing" >&2; exit 1; }
cd "$out"
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C "$here" config user.name)" -c user.email="$(git -C "$here" config user.email)" commit -qm "Dev preview of lights/main at $sha"
git push -q -f "https://github.com/$repo.git" gh-pages
echo "published $sha to https://yaoderek.github.io/littlecity-dev/"
