#!/usr/bin/env bash
# Runs a command on a copy of this project inside the Linux filesystem.
#
# Blood's package cache needs real Unix file permissions, which a Windows drive mounted in
# WSL (/mnt/c/...) cannot give. This script copies the project to a folder under your Linux
# home, runs the command there, and copies package.lock back.
#
#   scripts/wsl.sh blood test
#   BLOODYDOCS_CD=site scripts/wsl.sh blood run site.main -- dev
#
# BLOODYDOCS_CD      a folder of the project to run the command in (default: its root)
# BLOODYDOCS_MIRROR  where the copy is kept (default: ~/.cache/bloodydocs/<project folder name>)
set -u
export PATH="$HOME/.blood/bin:$PATH"

src="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
dst="${BLOODYDOCS_MIRROR:-$HOME/.cache/bloodydocs/$(basename "$src")}"

mkdir -p "$dst" || exit 1
rsync -rt --delete \
    --exclude '.blood' --exclude '.git' --exclude '.bloodydocs' --exclude '/out' --exclude '/site/out' --exclude 'package.lock' \
    "$src/" "$dst/" || exit 1
# The lock file is Blood's to write, so it is only handed over when the copy has none.
if [ -f "$src/package.lock" ] && [ ! -f "$dst/package.lock" ]; then
    cp "$src/package.lock" "$dst/package.lock"
fi

cd "$dst/${BLOODYDOCS_CD:-}" || exit 1
"$@"
status=$?

cd "$dst" || exit "$status"
find . -name package.lock -not -path './.blood/*' -not -path './.bloodydocs/*' | while read -r lock; do
    cmp -s "$lock" "$src/$lock" || cp "$lock" "$src/$lock"
done
exit "$status"
