#!/usr/bin/env bash
# Runs a command on a copy of this project inside the Linux filesystem.
#
# Blood's package cache needs real Unix file permissions, which a Windows drive mounted in
# WSL (/mnt/c/...) cannot give. This script copies the project to a folder under your Linux
# home, runs the command there, and copies back what belongs in the project: package.lock and the
# files that scripts/reference.sh writes.
#
# The next run replaces the copy, and removes what is not in the project. The built site (`out` in a
# folder of the project), the compiled live views and Blood's own files are kept.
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
    --exclude '.blood' --exclude '.git' --exclude '.bloodydocs' --exclude '/out' --exclude '/*/out' --exclude 'package.lock' \
    "$src/" "$dst/" || exit 1
# The lock file is Blood's to write, so it is only handed over when the copy has none.
if [ -f "$src/package.lock" ] && [ ! -f "$dst/package.lock" ]; then
    cp "$src/package.lock" "$dst/package.lock"
fi

# The files of every folder that has a plan for scripts/reference.sh.
captured() {
    find . -name plan.json -not -path '*/.blood/*' -not -path '*/.bloodydocs/*' | while read -r plan; do
        find "$(dirname "$plan")" -name '*.json'
    done
}

cd "$dst/${BLOODYDOCS_CD:-}" || exit 1
before="$(mktemp)"
trap 'rm -f "$before"' EXIT
(cd "$dst" && captured) > "$before"
"$@"
status=$?

cd "$dst" || exit "$status"
find . -name package.lock -not -path './.blood/*' -not -path './.bloodydocs/*' | while read -r lock; do
    cmp -s "$lock" "$src/$lock" || cp "$lock" "$src/$lock"
done
# Only what the command wrote, so that nothing edited in the project meanwhile is replaced.
captured | while read -r file; do
    [ "$file" -nt "$before" ] || continue
    mkdir -p "$src/$(dirname "$file")"
    cmp -s "$file" "$src/$file" || cp "$file" "$src/$file"
done
while read -r file; do
    [ -f "$file" ] || echo "wsl: ${file#./} is not needed any more; delete it" >&2
done < "$before"
exit "$status"
