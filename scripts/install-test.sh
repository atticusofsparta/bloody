#!/usr/bin/env bash
# Installs the packed program with site/public/install.sh, from a server on this machine in the place of
# GitHub, and tries what must not be installed. Needs what scripts/release.sh wrote, Python 3 and curl.
#
#   scripts/install-test.sh [FOLDER]    the folder that release.sh wrote to (default: out/release)
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
script="$root/site/public/install.sh"
release="$(sed -nE 's/^priv const RELEASE: str = "v([0-9.]+)"/\1/p' "$root/packages/cli/new.blood")"
case "$(uname -s) $(uname -m)" in "Darwin arm64") kind=macos-arm64 ;; *) kind=linux-x64 ;; esac
packed="$(cd "${1:-$root/out/release}" && pwd)/bloody-$release-$kind.tar.gz"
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

# What it is for: the new site has nothing wrong with it, can be built, and answers.
(cd "$work/site" && "$work/home/.local/bin/bloody" check && "$work/home/.local/bin/bloody" build) > "$work/said" 2>&1 || fail "the program could not build a new site"
"$work/home/.local/bin/bloody" serve "$work/site/out" --port 3398 > "$work/said" 2>&1 &
running=$!
for _ in $(seq 50); do curl -fs -o "$work/page" http://127.0.0.1:3398/docs && break; sleep 0.1; done
curl -fs -H "Accept: text/markdown" -o "$work/page.md" http://127.0.0.1:3398/docs || true
kill "$running"
grep -q "<html" "$work/page" 2>/dev/null || fail "the new site does not answer with a page"
grep -q "^# " "$work/page.md" 2>/dev/null || fail "the new site does not answer with Markdown"

install --to "$work/bin" --version "v$release" || fail "did not install to another folder"
rm "$work/bin/bloody"

refuses "Is there a release 8.8.8" --to "$work/bin" --version 8.8.8
refuses "a version is a number" --to "$work/bin" --version ../../x
refuses "unknown option" --to "$work/bin" --force
refuses "--to needs a folder" --to
refuses "cannot write to /dev/null/bloody" --to /dev/null/bloody

# A download that somebody changed, one that was cut off, and one without a checksum.
bad="$work/www/v9.9.9/bloody-9.9.9-$kind.tar.gz"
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

# Other systems get a word about what to do. A Mac is told apart by its macOS and by its processor,
# which a terminal under Rosetta gets wrong.
mkdir "$work/fake"
says() { printf '#!/bin/sh\n%s\n' "$2" > "$work/fake/$1"; chmod +x "$work/fake/$1"; }
while IFS='|' read -r system chip mac arm words; do
    says uname "case \"\$1\" in -s) echo '$system' ;; -m) echo '$chip' ;; esac"
    says sw_vers "echo '$mac'"
    says sysctl "[ -n '$arm' ] && echo '$arm'"
    PATH="$work/fake:$PATH" refuses "$words" --to "$work/bin" --version 7.7.7
done <<'SYSTEMS'
Linux|aarch64|||build it yourself
MINGW64_NT-10.0|x86_64|||inside WSL
Darwin|x86_64|15.1||has an Intel processor
Darwin|arm64|14.7.2|1|needs macOS 15 or newer, and this is macOS 14.7.2
Darwin|arm64||1|cannot tell which macOS this is
Darwin|arm64|15.0|1|could not download bloody-7.7.7-macos-arm64.tar.gz
Darwin|x86_64|26.1|1|could not download bloody-7.7.7-macos-arm64.tar.gz
SYSTEMS
echo "install-test: installs bloody $release, and nothing that it should not"
