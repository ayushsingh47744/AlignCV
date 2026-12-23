#!/usr/bin/env bash
set -euo pipefail
export GIT_TERMINAL_PROMPT=0
cd "$HOME/AlignCV"
web=/var/www/aligncv
state="$HOME/.local/state/aligncv"
mkdir -p "$state"
exec 9>"$state/lock"
flock -n 9 || exit 0
git fetch --quiet origin refs/heads/main:refs/remotes/origin/main refs/heads/aligncv-ready:refs/remotes/origin/aligncv-ready
sha=$(git rev-parse origin/aligncv-ready)
if [[ ${1:-} != --force && $(cat "$state/live" 2>/dev/null || :) == "$sha" ]]; then exit 0; fi
git merge-base --is-ancestor "$sha" origin/main || { echo "Release outside main"; exit 1; }
[[ $(git branch --show-current) == main ]] || { echo "Expected main"; exit 1; }
git merge-base --is-ancestor HEAD "$sha" || { echo "Waiting for release to catch up"; exit 1; }
git diff --quiet -- backend && git diff --cached --quiet || { echo "Review EC2 backend or staged edits first"; exit 1; }
test -f backend/.env
if git cat-file -e "$sha:backend/.env" 2>/dev/null; then echo "Refusing tracked .env"; exit 1; fi
test -w "$web"
pm2 describe aligncv-backend >/dev/null
stage=$(mktemp -d "$state/build.XXXXXX")
trap 'rm -rf -- "$stage"' EXIT
echo "Preparing $sha"
git archive "$sha" backend frontend | tar -x -C "$stage"
(cd "$stage/backend" && npm ci --no-audit --no-fund && node --check server.js && node --input-type=module -e "import 'unpdf'" && npm test)
(cd "$stage/frontend" && npm ci --no-audit --no-fund && npm run build && test -s dist/index.html)
# Keep the current app running until both builds have passed.
git merge --ff-only "$sha"
test "$(git rev-parse HEAD)" = "$sha"
if [[ -d backend/node_modules ]]; then mv backend/node_modules "$stage/previous_modules"; fi
mv "$stage/backend/node_modules" backend/node_modules
pm2 restart aligncv-backend
ok=0
for attempt in {1..20}; do
  if curl -fsS --max-time 3 http://127.0.0.1:5000/api/config | grep -q '"history":'; then ok=1; break; fi
  sleep 1
done
[[ $ok == 1 ]] || { echo "Backend failed. Check pm2 logs aligncv-backend"; exit 1; }
# Publish assets before switching the HTML entry point.
cp -R "$stage/frontend/dist/." "$stage/site"
mv "$stage/site/index.html" "$stage/index.html"
chmod -R a+rX "$stage/site"
cp -R "$stage/site/." "$web/"
install -m 644 "$stage/index.html" "$web/.index.new"
mv "$web/.index.new" "$web/index.html"
echo "$sha" > "$state/live"
echo "Deployed $sha"
