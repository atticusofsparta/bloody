#!/usr/bin/env bash
# Compiles the engine of the stress test for the browser, to site/public/stress/engine.wasm.
#
#   scripts/stress.sh
#
# Needs Blood, and Clang and wasm-ld 18 or newer. The site builds without it; its page then says so.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
out=site/public/stress/engine.wasm
"${BLOOD:-blood}" build stress --cdylib --target wasm32-unknown-unknown --opt=z -o engine.new.wasm
mv engine.new.wasm "$out"
echo "stress: built $out ($(wc -c < "$out") bytes)"
