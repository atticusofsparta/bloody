#!/usr/bin/env bash
# Installs the packed program with site/public/install.sh, from a server on this machine in the place of
# GitHub, and tries what must not be installed. Needs what scripts/release.sh wrote, Python 3 and curl.
#
#   scripts/install-test.sh [FOLDER]    the folder that release.sh wrote to (default: out/release)
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
script="$root/site/public/install.sh"
release="$(sed -nE 's/^priv const RELEASE: str = "v([0-9.]+)"/\1/p' "$root/packages/cli/new.blood")"
packed="$(cd "${1:-$root/out/release}" && pwd)/bloody-$release-linux-x64.tar.gz"
[[ -f "$packed" && -f "$packed.sha256" ]] || { echo "install-test: there is no $packed; run scripts/release.sh first" >&2; exit 1; }

work="$(mktemp -d)"
server=""
trap '[[ -z "$server" ]] || kill "$server" 2>/dev/null; rm -rf "$work"' EXIT
fail() { echo "install-test: $*" >&2; [[ ! -f "$work/said" ]] || sed 's/^/  /' "$work/said" >&2; exit 1; }

mkdir -p "$work/www/v$release" "$work/www/v9.9.9" "$work/home" "$work/bin"
cp "$packed" "$packed.sha256" "$work/www/v$release/"
python3 -u -m http.server 0 --bind 127.0.0.1 --directory "$work/www" > "$work/server" 2>&1 &
server=$!
for _ in $(seq 100); do port="$(sed -nE 's/.*port ([0-9]+).*/\1/p' "$work/server" | head -1)"; [[ -n "$port" ]] && break; sleep 0.05; done
[[ -n "${port:-}" ]] || fail "the server did not start"

# Runs the script as `curl | sh` does, in a home of its own. Answers its exit status.
install() { HOME="$work/home" BLOODY_RELEASES="http://127.0.0.1:$port" "${SHELL_TO_TRY:-sh}" -s -- "$@" < "$script" > "$work/said" 2>&1; }
refuses() { # WORDS OPTIONS... : it fails, says WORDS, and leaves nothing behind
    local words="$1"; shift
    if install "$@"; then fail "installed, where it should say: $words"; fi
    grep -qF -- "$words" "$work/said" || fail "did not say: $words"
    [[ -z "$(ls -A "$work/bin")" ]] || fail "left $(ls -A "$work/bin") behind"
}

for shell in sh bash busybox; do
    command -v "$shell" >/dev/null || continue
    if [[ "$shell" == busybox ]]; then printf '#!/bin/sh\nexec busybox sh "$@"\n' > "$work/busy"; chmod +x "$work/busy"; shell="$work/busy"; fi
    rm -rf "$work/home/.local"
    SHELL_TO_TRY="$shell" install || fail "did not install with $shell"
    [[ "$("$work/home/.local/bin/bloody" --version)" == "bloody $release" ]] || fail "what it installed with $shell is not bloody $release"
done
grep -q "is not on your PATH" "$work/said" || fail "does not say that the folder is not on the PATH"
[[ "$(ls -A "$work/home/.local/bin")" == bloody ]] || fail "left more than the program"

# Over one that is running, as after an update.
"$work/home/.local/bin/bloody" new "$work/site" 2>/dev/null
(cd "$work/site" && exec "$work/home/.local/bin/bloody" dev --port 3397 >/dev/null 2>&1) &
running=$!
sleep 0.3
PATH="$work/home/.local/bin:$PATH" install || { kill "$running"; fail "did not install over a program that is running"; }
kill "$running"
! grep -q "PATH" "$work/said" || fail "speaks of the PATH, which has the folder"

install --to "$work/bin" --version "v$release" || fail "did not install to another folder"
rm "$work/bin/bloody"

refuses "Is there a release 8.8.8" --to "$work/bin" --version 8.8.8
refuses "a version is a number" --to "$work/bin" --version ../../x
refuses "unknown option" --to "$work/bin" --force
refuses "--to needs a folder" --to
refuses "cannot write to /proc/bloody" --to /proc/bloody

# A download that somebody changed, one that was cut off, and one without a checksum.
bad="$work/www/v9.9.9/bloody-9.9.9-linux-x64.tar.gz"
cp "$packed" "$bad"; echo x >> "$bad"; cp "$packed.sha256" "$bad.sha256"
refuses "not what was released" --to "$work/bin" --version 9.9.9
head -c 100000 "$packed" > "$bad"
refuses "not what was released" --to "$work/bin" --version 9.9.9
rm "$bad.sha256"
refuses "could not download the checksum" --to "$work/bin" --version 9.9.9

# This script itself, cut off anywhere, installs nothing.
for part in 40 70 95; do
    head -c "$(( $(wc -c < "$script") * part / 100 ))" "$script" | HOME="$work/home" BLOODY_RELEASES="http://127.0.0.1:$port" sh -s -- --to "$work/bin" >/dev/null 2>&1 || true
    [[ -z "$(ls -A "$work/bin")" ]] || fail "installed from $part % of the script"
done

# Other systems get a word about what to do.
mkdir "$work/fake"
for system in "Darwin arm64" "Linux aarch64" "MINGW64_NT-10.0 x86_64"; do
    printf '#!/bin/sh\ncase "$1" in -s) echo "%s" ;; -m) echo "%s" ;; esac\n' ${system} > "$work/fake/uname"
    chmod +x "$work/fake/uname"
    case "$system" in MINGW*) words="inside WSL" ;; *) words="build it yourself" ;; esac
    PATH="$work/fake:$PATH" refuses "$words" --to "$work/bin"
done
echo "install-test: installs bloody $release, and nothing that it should not"
