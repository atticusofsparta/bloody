#!/usr/bin/env bash
# Tests the program that starts a site, as someone meets it who has nothing but Blood.
#
# A Git repository made of this folder, tagged as the release, stands in for the one on GitHub, and
# Blood starts with empty caches. The site that `blood new.blood` writes is checked and built. It has
# to be the same as the one `blood run bloody.cli.main -- new --blood` writes, and a site with a copy of the
# packages has to compile too. Also checks that the days pages changed come from Git.
#
#   scripts/new-test.sh
#
# Blood's own packages come from GitHub, so this needs the network.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
fail() { echo "new-test: $*" >&2; exit 1; }
as_test() { git -c user.name=test -c user.email=test@example.invalid -c commit.gpgsign=false "$@"; }

export BLOOD_CACHE_DIR="$work/cache" BLOOD_PKG_CACHE="$work/cache/pkgs" BLOOD_PKG_ALLOW_LOCAL=1
release="$(sed -n 's/^priv const RELEASE: str = "\(.*\)"$/\1/p' "$root/new.blood")"
[[ -n "$release" ]] || fail "new.blood names no release"
cmp -s "$root/new.blood" "$root/packages/cli/new.blood" || fail "new.blood and packages/cli/new.blood differ; copy the second over the first"

mkdir "$work/bloody"
tar -C "$root" --exclude=./.git --exclude=.blood --exclude=.bloody --exclude=./out --exclude=./site/out -cf - . | tar -C "$work/bloody" -xf -
git -C "$work/bloody" init -q -b main
git -C "$work/bloody" add -A
as_test -C "$work/bloody" commit -qm "$release"
as_test -C "$work/bloody" tag -a "$release" -m "$release"
git clone -q --bare "$work/bloody" "$work/bloody.git"
repository="file://$work/bloody.git"

echo "new-test: a site from Git"
mkdir "$work/empty"
cd "$work/empty"
cp "$root/new.blood" .
started=$SECONDS
blood new.blood my-docs --title "My project" --repository "$repository"
echo "new-test: written and fetched in $((SECONDS - started)) s"
[[ "$(ls)" == $'my-docs\nnew.blood' ]] || fail "wrote outside the new folder: $(ls)"
if blood new.blood my-docs --repository "$repository" 2>"$work/again.txt"; then fail "wrote over a site"; fi
grep -q "not empty" "$work/again.txt" || fail "did not say that the folder is not empty"
if blood new.blood lost --repository "file://$work/nothing.git" 2>"$work/lost.txt"; then fail "took packages from nowhere"; fi
grep -q "blood pkg lock" "$work/lost.txt" || fail "did not say how to go on"

echo "new-test: the same site from a checkout"
(cd "$work/bloody" && blood run bloody.cli.main -- new --blood "$work/empty/again" --title "My project" --repository "$repository")
diff -r my-docs again || fail "new.blood and bloody.cli.main write different sites"

echo "new-test: a site with a copy of the packages"
blood new.blood copy --from "$work/bloody"
# The scripts are often copied beside a site, and Blood compiles every .blood file under it.
cp -r "$root/scripts" copy/scripts
(cd copy && blood check && blood run -- check)

cd my-docs
sed -i 's|// origin: "https://example.com"|origin: "https://example.com"|' main.blood
blood check

git init -q .
git add -A
export GIT_AUTHOR_DATE=2024-02-03T12:00:00Z GIT_COMMITTER_DATE=2024-02-03T12:00:00Z
as_test commit -qm one
echo "More." >> content/docs/writing.md
export GIT_AUTHOR_DATE=2025-06-07T12:00:00Z GIT_COMMITTER_DATE=2025-06-07T12:00:00Z
as_test commit -qam two

blood run -- check
blood run -- build
for file in index.html docs/index.html docs/writing/index.html docs/guides/first/index.html docs/writing.md 404.html assets/search.json sitemap.xml llms.txt; do
    [[ -s "out/$file" ]] || fail "no $file"
done
grep -q "My project" out/docs/index.html || fail "the title is missing"
tr -d '\n' < out/sitemap.xml | grep -qE '/docs/writing</loc>[^/]*<lastmod>2025-06-07' || fail "a changed page has the wrong day: $(cat out/sitemap.xml)"
tr -d '\n' < out/sitemap.xml | grep -qE '/docs/guides/first</loc>[^/]*<lastmod>2024-02-03' || fail "an unchanged page has the wrong day"
git add -A
[[ -z "$(git status --porcelain)" ]] || fail "a file that is made is not ignored: $(git status --porcelain)"

# The pages it starts with do not depend on where the site is served.
sed -i -e 's|origin: "https://example.com"|root: "/my"|' main.blood
blood run -- check
sed -i -e 's|root: "/my"|base_url: ""|' -e '/text: "Docs"/d' main.blood
blood run -- check
echo "new-test: a new site compiles and builds"
