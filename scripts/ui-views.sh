#!/usr/bin/env bash
# Compiles a site's live views for the browser.
#
#   scripts/ui-views.sh [site folder]        the folder defaults to site
#
# Every Blood file in <site>/ui is one view: a `Model`, a `Msg`, and the functions `draw` and
# `on`, in `namespace preview`. Each is compiled to WebAssembly on its own, together with
# scripts/wasm/frame.blood, and written to <site>/.bloodydocs/ui/<name>/. The browser host that
# runs them comes from Blood's `ui.web` package and goes to <site>/.bloodydocs/ui/host/.
#
# Needs Blood, and Clang and wasm-ld 19 or newer. The first run fetches Blood's `ui` packages.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/.." && pwd)"
site="$root/${1:-site}"
views="$site/ui"
out="$site/.bloodydocs/ui"
# Blood refuses a project that sits inside another project's .blood folder, so the staging
# project goes beside it.
stage="$root/.bloodydocs/ui-stage"
blood="${BLOOD:-blood}"

shopt -s nullglob
files=()
for file in "$views"/*.blood; do
    case "$(basename "$file")" in package.blood | *_tests.blood) continue ;; esac
    files+=("$file")
done
if [[ ${#files[@]} -eq 0 ]]; then
    echo "ui-views: no views in $views"
    exit 0
fi
if [[ ! -f "$views/package.blood" ]]; then
    echo "ui-views: $views/package.blood is missing; copy it from site/ui/package.blood" >&2
    exit 1
fi

# Blood 0.0.19 links WebAssembly with the newest wasm-ld it finds. Before LLVM 23 that link
# lacks two routines, which scripts/wasm/wasm-ld adds.
if [[ -z "${BLOOD_WASM_LD:-}" ]] && ! command -v wasm-ld-23 >/dev/null; then
    chmod +x "$here/wasm/wasm-ld" 2>/dev/null || true
    export BLOOD_WASM_LD="$here/wasm/wasm-ld"
fi

mkdir -p "$stage/preview" "$out/host"
toolchain="$(grep -oE 'toolchain: "[^"]+"' "$root/workspace.blood" || true)"
printf 'Workspace {\n    members: ["preview"]\n    %s\n}\n' "$toolchain" > "$stage/workspace.blood"
cmp -s "$views/package.blood" "$stage/preview/package.blood" || cp "$views/package.blood" "$stage/preview/package.blood"
cmp -s "$here/wasm/frame.blood" "$stage/preview/frame.blood" || cp "$here/wasm/frame.blood" "$stage/preview/frame.blood"
if [[ ! -f "$stage/package.lock" || "$stage/preview/package.blood" -nt "$stage/package.lock" ]]; then
    (cd "$stage" && "$blood" pkg lock)
fi

built=0
for file in "${files[@]}"; do
    name="$(basename "$file" .blood)"
    wasm="$out/$name/surface.wasm"
    if [[ -f "$wasm" && "$wasm" -nt "$file" && "$wasm" -nt "$stage/preview/frame.blood" && "$wasm" -nt "$stage/preview/package.blood" ]]; then
        [[ "$out/$name/index.html" -nt "$here/wasm/frame.html" ]] || sed "s/{{name}}/$name/g" "$here/wasm/frame.html" > "$out/$name/index.html"
        continue
    fi
    cp "$file" "$stage/preview/view.blood"
    # A view whose model has a field `light: bool` is told which theme the page has.
    if grep -qE '^[[:space:]]+(pub )?light: bool' "$file"; then
        follow='mut m: Model, light: bool) -> bool {\n    m.light = light\n    true\n}'
    else
        follow='mut _m: Model, _light: bool) -> bool { false }'
    fi
    printf '/// Written by scripts/ui-views.sh.\nnamespace preview\n\n/// Gives the view the theme of the page, if it follows it.\nfn follow('"$follow"'\n' > "$stage/preview/theme.blood"
    if ! (cd "$stage" && "$blood" build preview --cdylib --target wasm32-unknown-unknown -o surface.wasm); then
        echo "ui-views: $file did not compile" >&2
        exit 1
    fi
    mkdir -p "$out/$name"
    cp "$stage/surface.wasm" "$wasm"
    sed "s/{{name}}/$name/g" "$here/wasm/frame.html" > "$out/$name/index.html"
    echo "ui-views: built $name ($(wc -c < "$wasm") bytes)"
    built=$((built + 1))
done

# A view whose file is gone leaves the built site too.
for dir in "$out"/*/; do
    name="$(basename "$dir")"
    [[ "$name" == "host" || -f "$views/$name.blood" ]] || rm -rf "$dir"
done

# The browser host, from the copy of `ui.web` that Blood fetched for the build.
host="$(find "$stage/.blood/pkgs" -path '*/js/host.js' -print -quit 2>/dev/null || true)"
shader="$(find "$stage/.blood/pkgs" -path '*/linux/shaders.wgsl.inc' -print -quit 2>/dev/null || true)"
if [[ -z "$host" || -z "$shader" ]]; then
    echo "ui-views: could not find Blood's browser host under $stage/.blood/pkgs" >&2
    exit 1
fi
# Blood keeps fetched packages read-only, so the copies are given ordinary permissions.
for js in abi.js trap.js host.js window.js render.js editor.js; do
    install -m 0644 "$(dirname "$host")/$js" "$out/host/$js"
done
install -m 0644 "$shader" "$out/host/ui.wgsl"

echo "ui-views: ${#files[@]} views in $out ($built rebuilt)"
