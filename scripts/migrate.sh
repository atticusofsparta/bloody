#!/usr/bin/env bash
# Compiles `bloody migrate` for the browser, to site/public/migrate/engine.wasm.
#
#   scripts/migrate.sh
#
# Needs Blood, and Clang and wasm-ld 18 or newer. The site builds without it; the page /tools/migrate then says so.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
out=site/public/migrate/engine.wasm
mkdir -p site/public/migrate
"${BLOOD:-blood}" build mover --cdylib --target wasm32-unknown-unknown --opt=z -o mover.new.wasm
mv mover.new.wasm "$out"
echo "migrate: built $out ($(wc -c < "$out") bytes)"
