#!/usr/bin/env bash
# Builds the program `bloody` for people who have no Blood, for the kind of machine this runs on, and
# packs it. Publishes nothing.
#
#   scripts/release.sh [FOLDER]    write to FOLDER (default: out/release)
#
# On Linux the program holds its C library too, so that it runs on every distribution, Alpine and old
# ones among them. That needs the static C library of this machine: libc.a, which comes with libc6-dev
# on Debian and Ubuntu. The program asks nothing of the processor that not every x86-64 has. On a Mac
# it uses the system's libraries.
#
# To have it for Linux on x86-64 and on arm64 and for the Mac, run this on one of each.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
to="${1:-out/release}"
mkdir -p "$to"
to="$(cd "$to" && pwd)"
work="$(mktemp -d)"
server=""
trap '[[ -z "$server" ]] || kill "$server" 2>/dev/null; rm -rf "$work"' EXIT
fail() { echo "release: $*" >&2; exit 1; }

release="$(sed -nE 's/^priv const RELEASE: str = "v([0-9.]+)"/\1/p' packages/cli/new.blood)"
[[ -n "$release" ]] || fail "packages/cli/new.blood names no release"

case "$(uname -m)" in x86_64|amd64) chip=x64 ;; arm64|aarch64) chip=arm64 ;; *) fail "Blood does not build for $(uname -m)" ;; esac
case "$(uname -s)" in
    Linux)
        system=linux
        # Blood links with Clang, which has to be called by its name.
        clang="$(command -v clang)" || fail "there is no clang"
        printf '#!/bin/sh\nexec "%s" -static "$@"\n' "$clang" > "$work/clang"
        chmod +x "$work/clang"
        export BLOOD_CC="$work/clang"
        if [[ $chip == x64 ]]; then export BLOOD_CPU=generic; fi
        ;;
    Darwin) system=macos ;;
    *) fail "run this on Linux or on a Mac" ;;
esac

name="bloody-$release-$system-$chip"
mkdir "$work/$name"
blood build bloody.cli.main --release -o "$work/$name/bloody"
cp LICENSE THIRD-PARTY-NOTICES.md "$work/$name/"
# What Blood itself holds is in every program that it makes, and has notices of its own.
pin="$(sed -nE 's/^ *toolchain: "([0-9.]+)".*/\1/p' workspace.blood)"
notices="$(dirname "$(command -v blood)")/../toolchains/v$pin/THIRD-PARTY-NOTICES.md"
[[ -f "$notices" ]] || fail "Blood's own notices are not at $notices"
cp "$notices" "$work/$name/BLOOD-NOTICES.md"
if [[ $system == linux ]] && ldd "$work/$name/bloody" >/dev/null 2>&1; then fail "the program still needs libraries of this machine"; fi

# It has to work where there is nothing but itself.
said="$("$work/$name/bloody" --version)"
[[ "$said" == "bloody $release" ]] || fail "the program says it is $said"
mkdir "$work/try"
(cd "$work/try" && "$work/$name/bloody" new my-docs 2>/dev/null && cd my-docs && "$work/$name/bloody" check && "$work/$name/bloody" build) || fail "the program does not build a new site"
(cd "$work/try/my-docs" && exec "$work/$name/bloody" preview --port 3380 2> "$work/served") &
server=$!
for _ in $(seq 100); do address="$(sed -nE 's/.*(http[^ ]+).*/\1/p' "$work/served" | head -1)"; [[ -n "$address" ]] && break; sleep 0.1; done
[[ -n "${address:-}" ]] || fail "the program does not serve a site: $(cat "$work/served")"
[[ "$(curl -fsSL "$address")" == *"</html>"* ]] || fail "the program serves no page at $address"
kill "$server"; wait "$server" 2>/dev/null || true; server=""
chroot="$(PATH="$PATH:/usr/sbin:/sbin" command -v chroot || true)"
if [[ $system == linux && -n "$chroot" ]] && unshare -r true 2>/dev/null; then
    mkdir "$work/empty"
    cp "$work/$name/bloody" "$work/empty/"
    [[ "$(unshare -r "$chroot" "$work/empty" /bloody --version)" == "$said" ]] || fail "the program does not run in an empty system"
fi

tar -C "$work" -czf "$to/$name.tar.gz" "$name"
cd "$to"
if command -v sha256sum >/dev/null; then sha256sum "$name.tar.gz"; else shasum -a 256 "$name.tar.gz"; fi > "$name.tar.gz.sha256"
echo "release: wrote $name.tar.gz, $(du -k "$name.tar.gz" | cut -f1) kB, and $(du -k "$work/$name/bloody" | cut -f1) kB unpacked"
