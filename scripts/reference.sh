#!/usr/bin/env bash
# Captures the public API of Blood packages for a site's reference pages.
#
#   scripts/reference.sh [--left] [site folder] [ORIGIN=ROOT ...]
#
# <site>/reference/plan.json states which pages there are and what goes on each. This writes one
# JSON file for each of them beside it, from what `blood map` lists and what the source says. The
# files are checked in, so building the site needs neither the compiler nor the source.
#
# ROOT is where the code of an origin in the plan is: a checkout, inside a Blood project. It is this
# project when left out. The site's own plan covers Blood itself, from the tag this project uses:
#
#   git clone --depth 1 --branch v0.0.19 https://github.com/anomalyco/blood ../blood
#   scripts/reference.sh site blood=../blood
#
# --left also prints every public name that is on no page. REFERENCE_OUT writes the files elsewhere.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
blood="${BLOOD:-blood}"
site=site
flags=()
origins=()
for arg in "$@"; do
    case "$arg" in
        --left) flags+=("$arg") ;;
        *=*) origins+=("$arg") ;;
        *) site="$arg" ;;
    esac
done

plan="$root/$site/reference/plan.json"
out="${REFERENCE_OUT:-$root/$site/reference}"
work="$root/.bloodydocs/reference"
[[ -f "$plan" ]] || { echo "reference: there is no $plan" >&2; exit 1; }
mkdir -p "$work"

(cd "$root" && "$blood" build bloodydocs.reference.tool.main -o "$work/tool" >/dev/null)

# The origins the plan names, in its order.
names="$("$work/tool" origins "$plan")"
specs=()
for name in $names; do
    where="$root"
    for origin in ${origins[@]+"${origins[@]}"}; do
        [[ "$origin" == "$name="* ]] && where="$(cd "${origin#*=}" && pwd)"
    done
    mapfile -t packages < <("$work/tool" packages "$plan" "$name")
    echo "reference: listing ${packages[*]} in $where" >&2
    # Asked for several packages with dots in their names, `blood map` lists next to nothing. Those
    # go one at a time, and the rest together, which is faster.
    lists=""
    list() {
        local file="$work/$name-$1.json"
        (cd "$where" && "$blood" map "$@" --sig --docs --json --limit 1000000) > "$file"
        lists+="${lists:+,}$file"
    }
    plain=()
    for package in "${packages[@]}"; do
        if [[ "$package" == *.* ]]; then list "$package"; else plain+=("$package"); fi
    done
    if (( ${#plain[@]} )); then list "${plain[@]}"; fi
    specs+=("$name=$lists=$where")
done

# Written aside first, so a capture that fails leaves the files as they were. A page that left the
# plan takes its file with it.
rm -rf "$work/pages"
"$work/tool" capture ${flags[@]+"${flags[@]}"} "$plan" "$work/pages" "${specs[@]}"
mkdir -p "$out"
find "$out" -name '*.json' ! -path "$out/plan.json" -delete
cp -R "$work/pages/." "$out/"
find "$out" -type d -empty -delete
