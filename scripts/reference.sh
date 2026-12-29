#!/usr/bin/env bash
# Captures the public API of Blood packages for a site's reference pages.
#
#   scripts/reference.sh [site folder]            after a change to this project's own API
#   scripts/reference.sh --check [site folder]    fails when the saved files no longer match the code
#
# The project is the folder this is run in, so the script can stay in a checkout of Bloody:
# `../bloody/scripts/reference.sh docs`.
#
# <site>/reference/plan.json states which pages there are and what goes on each. This writes one
# JSON file for each of them beside it, from what `blood map` lists and what the source says. The
# files are checked in, so building the site needs neither the compiler nor the source.
#
# Where the plan gets code from is called an origin. The packages of this project are captured every
# time. A plan can have others, such as a library in a repository of its own. Those are captured or
# checked when they are followed by where their code is: a checkout, inside a Blood project. For an
# origin the plan calls `shapes`:
#
#   scripts/reference.sh site shapes=../shapes
#   scripts/reference.sh --check site shapes=../shapes
#
# --left also prints every public name that is on no page.
# REFERENCE_OUT is the folder to write or check in place of <site>/reference. BLOOD is the compiler.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if [[ -f workspace.blood || -f package.blood ]]; then root="$PWD"; fi
blood="${BLOOD:-blood}"
site=site
check=
flags=()
given=()
for arg in "$@"; do
    case "$arg" in
        --check) check=yes ;;
        --left) flags+=("$arg") ;;
        -*) echo "reference: there is no option $arg" >&2; exit 2 ;;
        *=*) given+=("$arg") ;;
        *) site="$arg" ;;
    esac
done

plan="$root/$site/reference/plan.json"
out="${REFERENCE_OUT:-$root/$site/reference}"
work="$root/.bloody/reference"
[[ -f "$plan" ]] || { echo "reference: there is no $plan" >&2; exit 1; }
mkdir -p "$work"

# The capture is a function of `bloody.reference`. Blood builds programs only from packages no other
# one depends on, so the program is a small one in the site's package.
site_package="$(sed -n 's/^ *name: *"\([^"]*\)".*/\1/p' "$root/$site/package.blood" | head -1)"
if [[ ! -f "$root/$site/capture.blood" ]]; then
    cat > "$root/$site/capture.blood" <<CAPTURE
/// The program that \`scripts/reference.sh\` runs to capture code for the API pages.
namespace $site_package.capture

pub fn main() -> u8 needs { std.sys.Env, std.sys.Fs, std.sys.Stdio } {
    bloody.reference.tool(std.os.args())
}
CAPTURE
    echo "reference: wrote $site/capture.blood, the program that reads the code; commit it" >&2
fi
(cd "$root/$site" && "$blood" build "$site_package.capture.main" -o "$work/tool" >/dev/null)

"$work/tool" origins "$plan" > "$work/origins"
for one in ${given[@]+"${given[@]}"}; do
    grep -q " ${one%%=*}\$" "$work/origins" || { echo "reference: the plan has no origin ${one%%=*}" >&2; exit 2; }
done

# The origins to capture, each with what the compiler lists for its packages.
specs=()
done_names=" "
while read -r place name <&3; do
    where=
    [[ "$place" == here ]] && where="$root"
    for one in ${given[@]+"${given[@]}"}; do
        [[ "$one" == "$name="* ]] && where="$(cd "${one#*=}" && pwd)"
    done
    if [[ -z "$where" ]]; then
        echo "reference: $name is left as it is; $name=<its checkout> includes it" >&2
        continue
    fi
    lists=""
    list() {
        local file="$work/$name-$1.json"
        if ! (cd "$where" && "$blood" map "$@" --sig --docs --json --limit 1000000) > "$file"; then
            echo "reference: the plan's origin $name, in $where: $(sed -n 's/.*"message":"\(.*\)".*/\1/p' "$file")" >&2
            exit 1
        fi
        lists+="${lists:+,}$file"
    }
    # Asked for several packages with dots in their names, `blood map` lists next to nothing. Those
    # go one at a time, and the rest together, which is faster.
    plain=()
    while read -r package <&4; do
        if [[ "$package" == *.* ]]; then list "$package"; else plain+=("$package"); fi
    done 4< <("$work/tool" packages "$plan" "$name")
    if (( ${#plain[@]} )); then list "${plain[@]}"; fi
    specs+=("$name=$lists=$where")
    done_names+="$name "
done 3< "$work/origins"
(( ${#specs[@]} )) || { echo "reference: nothing to capture" >&2; exit 2; }

# Written aside first, so a capture that fails leaves the files as they were.
rm -rf "$work/pages"
"$work/tool" capture ${flags[@]+"${flags[@]}"} "$plan" "$work/pages" "${specs[@]}"

# What differs from the saved files, and saved files that no page of the plan has.
"$work/tool" pages "$plan" > "$work/files"
changed=()
while read -r name file; do
    [[ "$done_names" == *" $name "* ]] || continue
    cmp -s "$work/pages/$file" "$out/$file" || changed+=("$file")
done < "$work/files"
extra=()
if [[ -d "$out" ]]; then
    while read -r file; do
        file="${file#./}"
        [[ "$file" == plan.json ]] || grep -q " $file\$" "$work/files" || extra+=("$file")
    done < <(cd "$out" && find . -name '*.json' | sort)
fi

if [[ -n "$check" ]]; then
    if (( ${#changed[@]} + ${#extra[@]} == 0 )); then echo "reference: up to date" >&2; exit 0; fi
    for file in ${changed[@]+"${changed[@]}"}; do echo "reference: $file no longer matches the code" >&2; done
    for file in ${extra[@]+"${extra[@]}"}; do echo "reference: $file is on no page of the plan" >&2; done
    echo "reference: run scripts/reference.sh $site${given[*]+ ${given[*]}} and commit what it writes" >&2
    exit 1
fi

for file in ${changed[@]+"${changed[@]}"}; do
    mkdir -p "$(dirname "$out/$file")"
    cp "$work/pages/$file" "$out/$file"
    echo "reference: wrote $file" >&2
done
for file in ${extra[@]+"${extra[@]}"}; do
    rm "$out/$file"
    echo "reference: removed $file, which is on no page of the plan" >&2
done
(( ${#changed[@]} + ${#extra[@]} )) || echo "reference: nothing has changed" >&2
