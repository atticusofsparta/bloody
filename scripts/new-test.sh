#!/usr/bin/env bash
# Tests `bloodydocs new`: writes a site to a temporary folder, compiles it and builds its pages.
# Also checks that the days pages changed come from Git, when Git is installed.
#
#   scripts/new-test.sh
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
blood="${BLOOD:-blood}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
fail() { echo "new-test: $*" >&2; exit 1; }

(cd "$root" && "$blood" build bloodydocs.cli.main -o "$work/bloodydocs")
"$work/bloodydocs" new "$work/my-docs" --title "My project" --from "$root"
if "$work/bloodydocs" new "$work/my-docs" --from "$root" 2>"$work/again.txt"; then fail "wrote over a site"; fi
grep -q "not empty" "$work/again.txt" || fail "did not say that the folder is not empty"

cd "$work/my-docs"
sed -i 's|// origin: "https://example.com"|origin: "https://example.com"|' docs/main.blood
"$blood" check
"$blood" build docs.main -o docs/docs

lastmod=""
if command -v git >/dev/null; then
    git init -q .
    git add -A
    export GIT_AUTHOR_DATE=2024-02-03T12:00:00Z GIT_COMMITTER_DATE=2024-02-03T12:00:00Z
    git -c user.name=test -c user.email=test@example.invalid commit -qm one
    echo "More." >> docs/content/docs/writing.md
    export GIT_AUTHOR_DATE=2025-06-07T12:00:00Z GIT_COMMITTER_DATE=2025-06-07T12:00:00Z
    git -c user.name=test -c user.email=test@example.invalid commit -qam two
    lastmod=yes
fi

cd docs
./docs check
./docs build
for file in index.html docs/index.html docs/writing/index.html docs/guides/first/index.html docs/writing.md 404.html assets/search.json sitemap.xml llms.txt; do
    [[ -s "out/$file" ]] || fail "no $file"
done
grep -q "My project" out/docs/index.html || fail "the title is missing"
if [[ -n "$lastmod" ]]; then
    tr -d '\n' < out/sitemap.xml | grep -qE '/docs/writing</loc>[^/]*<lastmod>2025-06-07' || fail "a changed page has the wrong day: $(cat out/sitemap.xml)"
    tr -d '\n' < out/sitemap.xml | grep -qE '/docs/guides/first</loc>[^/]*<lastmod>2024-02-03' || fail "an unchanged page has the wrong day"
fi
# The pages it starts with do not depend on where the site is served.
sed -i -e 's|origin: "https://example.com"|root: "/my"|' -e 's|url: "/docs"|url: "/my/docs"|' main.blood
(cd .. && "$blood" build docs.main -o docs/docs)
./docs check
sed -i -e 's|root: "/my"|base_url: ""|' -e '/text: "Docs"/d' main.blood
(cd .. && "$blood" build docs.main -o docs/docs)
./docs check
echo "new-test: a new site compiles and builds"
