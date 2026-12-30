#!/usr/bin/env bash
# Says whether every file names the same release of Bloody and the same version of Blood, or changes
# the release in all of them.
#
#   scripts/version.sh          look, and fail when they differ
#   scripts/version.sh 0.2.0    set the release, before it is tagged v0.2.0
#
# The release is `RELEASE` in packages/cli/new.blood, and the version of Blood is the one that
# workspace.blood pins. The packages, the starter, its copy at the root and the pages follow them, and
# what is unreleased in CHANGELOG.md gets the number.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
starter=packages/cli/new.blood
telemetry=packages/otel/settings.blood
server=packages/bloody/serve_mcp.blood
installer=site/public/install.sh
# An address or a dependency that names a release, up to its number.
named='(madster456/bloody(\.git", tag: "|/|/blob/|/releases/download/|@)|git clone --branch )v'
# The page that includes CHANGELOG.md. Git does not say when that changed what the page shows.
history='site/content/docs/(guide)/changelog.md'
# A sentence that says which release this is.
stated='(Bloody is at version |^bloody )'
# The files of a release have its number in their names.
files='(bloody-)'
number='[0-9]+\.[0-9]+\.[0-9]+'
pages() { grep -rlE "$named$number|$stated$number" README.md site --include='*.md' --include='*.blood' || true; }

if [[ $# -gt 0 ]]; then
    [[ "$1" =~ ^$number$ ]] || { echo "version: a release is three numbers, such as 0.2.0" >&2; exit 2; }
    # First, because it stops when nobody has written down what the release changes.
    grep -q "^## $1 - " CHANGELOG.md || bash scripts/changelog.sh --close "$1"
    sed -i -E "s/^(priv const RELEASE: str = \"v)$number\"/\1$1\"/" "$starter"
    sed -i -E "s/^(    version: \")$number\"/\1$1\"/" packages/*/package.blood
    sed -i -E "s/^(priv const VERSION: str = \")$number\"/\1$1\"/" "$telemetry" "$server"
    sed -i -E "s/^version=$number\$/version=$1/; s/(--version )$number( --to)/\1$1\2/" "$installer" "site/content/docs/(guide)/quick-start.md"
    sed -i -E "s/^updated: .*/updated: $(sed -nE "s/^## $1 - (.*)/\1/p" CHANGELOG.md)/" "$history"
    pages | while IFS= read -r page; do sed -i -E "s#($named)$number#\1$1#g; s#$files$number(-[a-z]+-(x64|arm64))#\1$1\2#g; s#$stated$number#\1$1#g" "$page"; done
fi

release="$(sed -nE "s/^priv const RELEASE: str = \"v($number)\"/\1/p" "$starter")"
blood="$(sed -nE "s/^    toolchain: \"($number)\"/\1/p" workspace.blood)"
[[ -n "$release" && -n "$blood" ]] || { echo "version: found no release in $starter, or no toolchain in workspace.blood" >&2; exit 1; }
if [[ $# -gt 0 ]]; then
    sed -i -E "s/^(priv const TOOLCHAIN: str = \")$number\"/\1$blood\"/" "$starter"
    cp "$starter" new.blood
fi

wrong=0
say() { echo "version: $*" >&2; wrong=1; }
grep -q "^priv const TOOLCHAIN: str = \"$blood\"" "$starter" || say "$starter: names another Blood than $blood, the one in workspace.blood"
cmp -s "$starter" new.blood || say "new.blood: differs from $starter; copy that over it"
grep -q "^priv const VERSION: str = \"$release\"" "$telemetry" || say "$telemetry: tells collectors another version than $release"
grep -q "^priv const VERSION: str = \"$release\"" "$server" || say "$server: tells clients another version than $release"
grep -q "^version=$release\$" "$installer" || say "$installer: installs another release than $release"
for package in packages/*/package.blood; do
    grep -q "^    version: \"$release\"" "$package" || say "$package: is not version $release"
done
while IFS= read -r line; do
    [[ -z "$line" ]] || say "$line: names another release than v$release"
done < <(pages | xargs -r -d '\n' grep -HnoE "$named$number|$files$number-|$stated$number" | grep -vE "[v -]${release//./\\.}-?\$" || true)
newest="$(sed -nE "s/^## ($number) - .*/\1/p" CHANGELOG.md | head -1)"
[[ "$newest" == "$release" ]] || say "CHANGELOG.md: the newest release in it is ${newest:-missing}, not $release"
day="$(sed -nE "s/^## $release - (.*)/\1/p" CHANGELOG.md)"
grep -q "^updated: $day\$" "$history" || say "$history: \`updated\` is not $day, the day of $release"
[[ $wrong -eq 0 ]] || exit 1
echo "version: Bloody $release, for Blood $blood"
