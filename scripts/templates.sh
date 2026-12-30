#!/bin/sh
# Starts a site of every template, checks and builds it, and leaves them all in a folder:
#
#     scripts/templates.sh /tmp/templates
#
# `scripts/template-pictures.mjs` takes the pictures on /templates from there. The program is built first, unless
# BLOODY names one.
set -eu
to="${1:?say where the sites go}"
root="$(cd "$(dirname "$0")/.." && pwd)"
bloody="${BLOODY:-}"
if [ -z "$bloody" ]; then
    bloody="$root/out/bloody"
    mkdir -p "$root/out"
    (cd "$root" && blood build bloody.cli.main -o "$bloody" >/dev/null)
fi
mkdir -p "$to"
to="$(cd "$to" && pwd)"
start() {
    rm -rf "${to:?}/$1"
    (cd "$to" && "$bloody" new "$1" --template "$1" --title "$2" 2>/dev/null && cd "$1" && "$bloody" build 2>&1 | tail -1)
}
start library "Tempo"
start api "Shortly"
start handbook "Kite handbook"
start languages "Pantry"
