#!/usr/bin/env bash
# Compiles a site's live views for the browser.
#
#   scripts/ui-views.sh [site folder]        the folder defaults to site
#
# The project is the folder this is run in, so the script can stay in a checkout of Bloody:
# `../bloody/scripts/ui-views.sh docs`.
#
# A view is one Blood file: a `Model`, a `Msg`, and the functions `draw` and `on`, in
# `namespace preview`. A file in <site>/ui is compiled to a WebAssembly module of its own. The
# files of a folder in <site>/ui, such as <site>/ui/kit, are compiled together into one module
# that all of them share, so a browser fetches it once (scripts/wasm/pack.awk says how).
# Either way pages call a view by the name of its file.
#
# The results go to <site>/.bloody/ui: <view>/index.html for every view, with its module
# beside it, and host/ with what they share: the browser host from Blood's `ui.web` package and
# the modules of the folders. A view whose `Model` has a field `theme: ui.tokens.Theme` follows
# the page's theme.
#
# Needs Blood, and Clang and wasm-ld 19 or newer. The first run fetches Blood's `ui` packages.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/.." && pwd)"
if [[ -f workspace.blood || -f package.blood ]]; then root="$PWD"; fi
site="$root/${1:-site}"
views="$site/ui"
out="$site/.bloody/ui"
# Blood refuses a project that sits inside another project's .blood folder, so the staging
# project goes beside it.
stage="$root/.bloody/ui-stage"
blood="${BLOOD:-blood}"

shopt -s nullglob
# Puts the views of the folder $1 into `found`. (macOS still ships a Bash without `mapfile`.)
views_in() {
    local file
    found=()
    for file in "$1"/*.blood; do
        case "$(basename "$file")" in package.blood | *_tests.blood) continue ;; esac
        found+=("$file")
    done
}
views_in "$views"
singles=(${found[@]+"${found[@]}"})
packs=()
names=()
for file in ${singles[@]+"${singles[@]}"}; do names+=("$(basename "$file" .blood)"); done
for dir in "$views"/*/; do
    views_in "${dir%/}"
    [[ ${#found[@]} -gt 0 ]] || continue
    packs+=("${dir%/}")
    for file in "${found[@]}"; do names+=("$(basename "$file" .blood)"); done
done
if [[ ${#names[@]} -eq 0 ]]; then
    echo "ui-views: no views in $views"
    exit 0
fi
twice="$(printf '%s\n' "${names[@]}" host | sort | uniq -d | head -1)"
if [[ -n "$twice" ]]; then
    echo "ui-views: two views are named $twice; pages could not tell them apart" >&2
    exit 1
fi
if [[ ! -f "$views/package.blood" ]]; then
    echo "ui-views: $views/package.blood is missing; copy the one in Bloody's site/ui" >&2
    exit 1
fi

mkdir -p "$stage/preview" "$out/host"
toolchain="$(cat "$root/workspace.blood" "$site/package.blood" 2>/dev/null | grep -m1 -oE 'toolchain: "[^"]+"' || true)"
printf 'Workspace {\n    members: ["preview"]\n    %s\n}\n' "$toolchain" > "$stage/workspace.new"
# Another version of Blood brings its own packages, and compiles every view anew.
if cmp -s "$stage/workspace.new" "$stage/workspace.blood"; then
    rm "$stage/workspace.new"
else
    mv "$stage/workspace.new" "$stage/workspace.blood"
    rm -f "$stage/package.lock"
fi
cmp -s "$views/package.blood" "$stage/preview/package.blood" || cp "$views/package.blood" "$stage/preview/package.blood"
if [[ ! -f "$stage/package.lock" || "$stage/preview/package.blood" -nt "$stage/package.lock" ]]; then
    (cd "$stage" && "$blood" pkg lock)
fi

themed() { grep -qE '^ *(pub )?theme: ui\.tokens\.Theme\b' "$1"; }

# Whether the module $1 is older than any of the files after it, or than what builds it.
stale() {
    local module="$1" file
    shift
    [[ -f "$module" ]] || return 0
    for file in "$@" "$views/package.blood" "$stage/workspace.blood" "$here/ui-views.sh" "$here"/wasm/{frame.blood.txt,runs.blood.txt,frame.html,pack.awk}; do
        [[ "$module" -nt "$file" ]] || return 0
    done
    return 1
}

# Empties the staging package but for its manifest, and puts the exports in. They are kept as
# `.blood.txt`, so that a project with a copy of this folder does not compile them as its own.
clear_stage() {
    find "$stage/preview" -name '*.blood' ! -name package.blood -delete
    cp "$here/wasm/frame.blood.txt" "$stage/preview/frame.blood"
    cp "$here/wasm/runs.blood.txt" "$stage/preview/runs.blood"
}

# Compiles what is staged for $1 to the module $2.
compile() {
    if ! (cd "$stage" && "$blood" build preview --cdylib --target wasm32-unknown-unknown --opt=z -o surface.wasm); then
        echo "ui-views: $1 did not compile" >&2
        exit 1
    fi
    mkdir -p "$(dirname "$2")"
    cp "$stage/surface.wasm" "$2"
    echo "ui-views: built ${1#"$views/"} ($(wc -c < "$2") bytes)"
    built=$((built + 1))
}

# Writes the page of the view at $1: the view number $2 of the module in the folder $3, with the
# host in $4. Both folders are relative, $3 to the page and $4 to $3.
page() {
    local name
    name="$(basename "$1" .blood)"
    mkdir -p "$out/$name"
    sed -e "s|{{name}}|$name|g" -e "s|{{view}}|$2|g" -e "s|{{module}}|$3|g" -e "s|{{host}}|$4|g" \
        "$here/wasm/frame.html" > "$out/$name/index.html"
}

built=0
for file in ${singles[@]+"${singles[@]}"}; do
    module="$out/$(basename "$file" .blood)/surface.wasm"
    stale "$module" "$file" || continue
    clear_stage
    cp "$file" "$stage/preview/view.blood"
    {
        printf '/// Written by scripts/ui-views.sh for one view.\nnamespace preview\n\n'
        printf 'fn open_model(_view: u32) -> Model { Model {} }\n\n'
        if themed "$file"; then
            printf 'fn follow(mut m: Model, theme: ui.tokens.Theme) -> bool {\n    m.theme = theme\n    true\n}\n'
        else
            printf 'fn follow(mut _m: Model, _theme: ui.tokens.Theme) -> bool { false }\n'
        fi
    } > "$stage/preview/open.blood"
    compile "$file" "$module"
    page "$file" 0 ./ ../host/
done

for dir in ${packs[@]+"${packs[@]}"}; do
    pack="$(basename "$dir")"
    module="$out/host/$pack/surface.wasm"
    views_in "$dir"
    files=("${found[@]}")
    # A file that is gone changes the folder, not the files left.
    stale "$module" "${files[@]}" "$dir" || continue
    clear_stage
    variants="$stage/variants"
    : > "$variants"
    fields="" themes="" draws="" ons=""
    for i in "${!files[@]}"; do
        # File names may hold a `-`, which Blood's names may not.
        name="$(basename "${files[$i]}" .blood)"
        name="${name//-/_}"
        awk -v name="$name" -v variants="$variants" -f "$here/wasm/pack.awk" "${files[$i]}" > "$stage/preview/view_$name.blood"
        fields+="    $name: preview.$name.Model = preview.$name.Model {}"$'\n'
        if themed "${files[$i]}"; then themes+="        $i => { m.$name.theme = theme; true }"$'\n'; fi
        draws+="        $i => preview.$name.draw(s.$name, mut v)"$'\n'
        ons+="        $i => preview.$name.on(mut s.$name, move msg, move cmds)"$'\n'
    done
    {
        printf '/// Written by scripts/ui-views.sh: the views of `%s`, which share this module.\nnamespace preview\n\n' "$pack"
        # A message that owns memory, such as an edit of a text field, cannot be copied.
        grep -q 'own memory' "$variants" || printf '@derive(Copy)\n'
        # `Idle` belongs to no view, so the last arm the packing adds is never one too many.
        printf 'enum Msg {\n    Idle\n%s\n}\n\n' "$(cat "$variants")"
        printf 'struct Model {\n    view: u32 = 0\n%s}\n\n' "$fields"
        printf 'fn open_model(view: u32) -> Model { Model { view } }\n\n'
        printf 'fn follow(mut m: Model, theme: ui.tokens.Theme) -> bool {\n    match m.view {\n%s        _ => false\n    }\n}\n\n' "$themes"
        printf 'pub fn draw(s: Model, mut v: ui.View<Msg>) {\n    match s.view {\n%s        _ => ()\n    }\n}\n\n' "$draws"
        printf 'pub fn on(mut s: Model, move msg: Msg, move cmds: ui.Cmds<Msg>) -> ui.Cmds<Msg> {\n    match s.view {\n%s        _ => cmds\n    }\n}\n' "$ons"
    } > "$stage/preview/open.blood"
    compile "$dir" "$module"
    for i in "${!files[@]}"; do page "${files[$i]}" "$i" "../host/$pack/" ../; done
done

# A view or a folder that is gone leaves the built site too.
for dir in "$out"/*/; do
    name="$(basename "$dir")"
    printf '%s\n' "${names[@]}" host | grep -qxF -- "$name" || rm -rf "$dir"
done
for dir in "$out"/host/*/; do
    [[ -d "$views/$(basename "$dir")" ]] || rm -rf "$dir"
done

# The browser host, from the packages that Blood fetched for the build. Blood keeps those
# read-only in a cache of its own, so the copies are given ordinary permissions.
folder_of() { (cd "$stage" && "$blood" pkg info "$1") | sed -n 's/^ *cached: //p'; }
web="$(folder_of ui.web)"
native="$(folder_of ui)"
if [[ ! -f "$web/js/host.js" || ! -f "$native/linux/shaders.wgsl.inc" ]]; then
    echo "ui-views: Blood's browser host is not in its packages \`ui.web\` and \`ui\`" >&2
    exit 1
fi
for js in abi.js trap.js host.js window.js render.js editor.js; do
    install -m 0644 "$web/js/$js" "$out/host/$js"
done
install -m 0644 "$native/linux/shaders.wgsl.inc" "$out/host/ui.wgsl"
# These files and the modules are Blood's code, so its license goes with them.
install -m 0644 "$here/wasm/LICENSE.txt" "$out/host/LICENSE.txt"
# The compiler cannot see when this changes: symbols then show as cut-off words.
if ! grep -qF '(sizeMilli / 64)' "$out/host/render.js"; then
    echo "ui-views: Blood's browser host no longer counts text sizes in 64ths of a point." >&2
    echo "ui-views: scripts/wasm/runs.blood.txt and frame.html have to follow it" >&2
    exit 1
fi

echo "ui-views: ${#names[@]} views in $out ($built modules rebuilt)"
