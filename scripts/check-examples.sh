#!/usr/bin/env bash
# Checks the Blood examples in the documentation.
#
# Every ```blood fence is compiled with `blood check`, and its tests are run, unless the fence says
# otherwise. Words after the language say what to do with a fence. They are for this script, and the
# site does not show them.
#
#   nocheck        skip this fence. The report counts them.
#   cont           continue the project of the checked fence before it, instead of starting a new one.
#   file=NAME      put this fence in the file NAME of the project (any language), replacing it.
#                  A title that ends in .blood names the file too, and adds to it.
#   with=NAME      add the hidden file _examples/NAME.blood from the nearest folder above the page.
#   deps=A,B       the project depends on these packages of Blood's own.
#   fails=CODE     `blood check` must refuse the fence, and only with this code. A list with commas
#                  names several. The fence is left out of what later `cont` fences continue.
#   traps=CODE     the fence checks, and running its tests or its `main` stops with this trap or message.
#   output         on a ```text fence: what the program before it prints.
#                  on a ```console fence: its `$ blood ...` lines are run, and must print the rest.
#                  A line that is only `...` stands for any number of lines, and `...` inside a line
#                  for any text.
#
# A fence that starts with a statement instead of a definition is put inside a test, so `assert`
# lines in it are checked too. Lines marked `[!code --]` are left out.
#
#   scripts/check-examples.sh                         all the pages this script covers
#   scripts/check-examples.sh -v site/content/docs/   these files or folders, and say what passes
#
# -j N   projects to check at once (default 4)
# -k     keep going from nothing: ignore results remembered from earlier runs
# BLOODYDOCS_EXAMPLES       where the projects are made (default ~/.cache/bloodydocs/examples)
# BLOOD_PKG_OFFICIAL_REPO   a copy of Blood's repository to take packages from, instead of GitHub
set -u
export PATH="$HOME/.blood/bin:$PATH" LC_ALL=C

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
work="${BLOODYDOCS_EXAMPLES:-$HOME/.cache/bloodydocs/examples}"
jobs=4 verbose=0 fresh=0
while getopts "vkj:" opt; do
    case "$opt" in
        v) verbose=1 ;;
        k) fresh=1 ;;
        j) jobs="$OPTARG" ;;
        *) sed -n '2,/^set -u/p' "$0" | sed '$d; s/^# \{0,1\}//'; exit 2 ;;
    esac
done
shift $((OPTIND - 1))

pages="$work/pages.txt"
mkdir -p "$work/passed" || exit 1
rm -rf "$work/units"
mkdir -p "$work/units" || exit 1
if [ $# -gt 0 ]; then
    find "$@" -name '*.md' -not -path '*/_*' | sort > "$pages"
else
    find "$root/site/content/docs/(blood)" -name '*.md' -not -path '*/_*' \
        -not -path '*/libraries/*' -not -path '*/tools/*' | sort > "$pages"
fi
[ -s "$pages" ] || { echo "no pages found" >&2; exit 2; }

# Cuts the pages into projects: one folder under units/ per fence to check, holding `project/` and
# the files `where`, `expect`, `code`, `deps` and, when a fence of output follows, `output`.
extract='
function attr(info, key,    rest, at) {
    at = match(info, "(^|[ \t])" key "=")
    if (!at) return ""
    rest = substr(info, RSTART + RLENGTH)
    if (substr(rest, 1, 1) == "\"") { rest = substr(rest, 2); sub(/".*/, "", rest); return rest }
    sub(/[ \t].*/, "", rest)
    return rest
}
function has(info, word) { return (" " info " ") ~ ("[ \t]" word "[ \t]") }
function complain(text) { print page ":" start ": " text > "/dev/stderr"; bad = 1 }
function forget(    f) { for (f in text) { delete text[f]; delete body[f] } deps = ""; ns = ""; last = ""; wraps = 0 }
# Text of a file with the statements collected so far put inside a test.
function flushed(f) {
    if (body[f] == "") return text[f]
    return text[f] "\ntest \"example " (wraps + 1) "\" {\n" body[f] "}\n"
}
function kind(code,    n, i, line, all) {
    n = split(code, all, "\n")
    for (i = 1; i <= n; i++) {
        line = all[i]; sub(/^[ \t]+/, "", line)
        if (line == "" || line ~ /^\/\//) continue
        if (line ~ /^(Package|Workspace) *\{/) return "manifest"
        if (line ~ /^@[a-z_]+/) return "items"
        if (line ~ /^(namespace|pub|priv|fn|struct|enum|linear|const|type|trait|impl|test|service|layer|bundle|extern|shareable)([ \t<]|$)/) return "items"
        return "statements"
    }
    return "items"
}
function write_unit(    dir, f, name) {
    units++
    dir = out "/" sprintf("%04d", units)
    system("mkdir -p \"" dir "/project\"")
    print page ":" start > (dir "/where")
    print expect > (dir "/expect"); print want > (dir "/code"); print deps > (dir "/deps")
    print ns > (dir "/ns")
    for (f in text) {
        name = dir "/project/" f
        if (f ~ /\//) system("mkdir -p \"$(dirname \"" name "\")\"")
        printf "%s", flushed(f) > name
        close(name)
    }
    close(dir "/where"); close(dir "/expect"); close(dir "/code"); close(dir "/deps"); close(dir "/ns")
    previous = dir
}
function take(    f, k, was_text, was_body, was_last, was_wraps, was_deps, hidden, line, folder) {
    if (lang != "blood" && attr(info, "file") == "") return
    if (has(info, "nocheck")) { skipped++; print page ":" start > (out "/../skipped.txt"); previous = ""; return }
    if (!has(info, "cont")) forget()
    else if (last == "") complain("cont, but there is no checked fence before this one")
    if (attr(info, "deps") != "") deps = attr(info, "deps")
    f = attr(info, "file")
    if (f == "" && lang == "blood" && attr(info, "title") ~ /\.blood$/) f = attr(info, "title")
    k = lang == "blood" ? kind(code) : "other"
    if (k == "manifest") f = code ~ /(^|\n)Workspace/ ? "workspace.blood" : "package.blood"
    if (attr(info, "with") != "") {
        folder = page; hidden = ""
        while (sub(/\/[^\/]*$/, "", folder) && hidden == "") {
            name = folder "/_examples/" attr(info, "with") ".blood"
            while ((getline line < name) > 0) hidden = hidden line "\n"
            close(name)
        }
        if (hidden == "") complain("no _examples/" attr(info, "with") ".blood above this page")
        text[attr(info, "with") ".blood"] = hidden
    }
    if (f == "") f = last == "" ? "main.blood" : last
    was_text = text[f]; was_body = body[f]; was_last = last; was_wraps = wraps; was_deps = deps
    if (attr(info, "file") != "" || k == "manifest") { text[f] = ""; body[f] = "" }
    if (k == "manifest" || k == "other") text[f] = code
    else {
        if (text[f] == "" && body[f] == "") {
            if (match(code, /(^|\n)namespace [a-zA-Z0-9_.]+/)) {
                if (ns == "") { ns = substr(code, RSTART, RLENGTH); sub(/^\n?namespace /, "", ns) }
            } else {
                if (ns == "") ns = "ex"
                text[f] = "namespace " ns "\n\n"
            }
        }
        if (k == "statements") body[f] = body[f] code
        else {
            if (body[f] != "") { text[f] = flushed(f); body[f] = ""; wraps++ }
            text[f] = text[f] code
        }
        last = f
    }
    expect = "pass"; want = ""
    if (attr(info, "fails") != "") { expect = "fails"; want = attr(info, "fails") }
    if (attr(info, "traps") != "") { expect = "traps"; want = attr(info, "traps") }
    if (k == "other" || (k == "manifest" && last == "")) { previous = ""; return }
    write_unit()
    if (expect != "pass") { text[f] = was_text; body[f] = was_body; last = was_last; wraps = was_wraps
        if (was_last == "") { delete text[f]; delete body[f]; last = "main.blood" } }
}
FNR == 1 { if (fence != "") complain("the fence is never closed"); page = FILENAME; fence = ""; previous = ""; forget() }
fence == "" && match($0, /^[ \t]*(````*|~~~~*)/) {
    fence = substr($0, RSTART, RLENGTH); indent = fence; sub(/[`~].*/, "", indent); sub(/^[ \t]*/, "", fence)
    info = substr($0, RSTART + RLENGTH); sub(/\r$/, "", info); sub(/^[ \t]*/, "", info)
    lang = info; sub(/[ \t{].*/, "", lang)
    code = ""; start = FNR
    next
}
fence != "" {
    line = $0; sub(/\r$/, "", line)
    close_at = line; gsub(/[ \t]/, "", close_at)
    if (substr(close_at, 1, length(fence)) == fence && close_at ~ /^(`+|~+)$/) {
        fence = ""
        if ((lang == "text" || lang == "console") && has(info, "output")) {
            if (previous == "") complain("output, but there is no checked fence before it")
            else { printf "%s", code > (previous "/output"); close(previous "/output")
                print page ":" start > (previous "/output.where"); print lang > (previous "/output.lang")
                close(previous "/output.where"); close(previous "/output.lang"); outputs++ }
        } else take()
        next
    }
    if (indent != "" && substr(line, 1, length(indent)) == indent) line = substr(line, length(indent) + 1)
    if (lang == "blood" && line ~ /\[!code --\]/) next
    code = code line "\n"
}
END {
    print units + 0, skipped + 0, outputs + 0 > (out "/../counts.txt")
    exit bad
}
'
rm -f "$work/skipped.txt"; : > "$work/skipped.txt"
tr '\n' '\0' < "$pages" | xargs -0 awk -v out="$work/units" "$extract" || { echo "the pages could not be read" >&2; exit 1; }
read -r units skipped outputs < "$work/counts.txt"

# Compares what a command printed (standard input) with what the page shows ($1).
matches='
function literal(s) { gsub(/[][\\.^$*+?(){}|\/]/, "\\\\&", s); return s }
function pattern(s,    parts, n, i, p) {
    n = split(s, parts, /\.\.\./); p = "^" literal(parts[1])
    for (i = 2; i <= n; i++) p = p ".*" literal(parts[i])
    return p "[ \t]*$"
}
FILENAME == ARGV[1] { sub(/[ \t]+$/, ""); wanted[++n] = $0; next }
{ sub(/[ \t]+$/, ""); got[++m] = $0 }
END {
    while (n && wanted[n] == "") n--
    while (m && got[m] == "") m--
    j = 1; any = 0
    for (i = 1; i <= n; i++) {
        if (wanted[i] == "...") { any = 1; continue }
        p = pattern(wanted[i])
        if (any) while (j <= m && got[j] !~ p) j++
        if (j > m || got[j] !~ p) { print "the page shows:   " wanted[i]; print "the command says: " (j > m ? "(nothing more)" : got[j]); exit 1 }
        any = 0; j++
    }
    if (!any && j <= m) { print "the page leaves out: " got[j]; exit 1 }
}
'
export matches

check_unit() {
    unit="$1"
    where="$(cat "$unit/where")" expect="$(cat "$unit/expect")" code="$(cat "$unit/code")"
    cd "$unit/project" || exit 1
    say() { { echo "FAILED $1: $2"; [ -n "${3-}" ] && printf '%s\n' "$3" | sed 's/^/    /' | head -40; } > "$unit/result"; exit 0; }
    blood() { command blood --format=tty --no-color "$@"; }
    export -f blood

    ns="$(cat "$unit/ns")" deps="$(cat "$unit/deps")"
    if [ ! -f package.blood ]; then
        {
            echo "Package {"
            echo "    name: \"${ns%%.*}\""
            grep -Eqs '^(pub )?fn main\(' -- *.blood && echo "    entry: \"$ns.main\""
            echo "}"
        } > package.blood
    fi
    key="$({ echo "$code$expect$deps"; command blood --version; cat "$script"; cat "$unit/output" "$unit/output.lang" 2>/dev/null
        find . -type f -not -path './.blood/*' | sort | while read -r f; do echo "$f"; cat "$f"; done; } | cksum | tr ' ' '-')"
    if [ "$fresh" = 0 ] && [ -f "$work/passed/$key" ]; then echo "ok $where (remembered)" > "$unit/result"; exit 0; fi
    # Fetched packages are kept between runs, one copy for each set of them.
    if [ -n "$deps" ]; then
        store="$work/deps/${deps//,/+}"
        mkdir -p "$store"
        exec 7> "$store.lock"; flock 7 2>/dev/null
        cp package.blood "$store/package.blood"
        (cd "$store" && for d in ${deps//,/ }; do command blood pkg add "$d" > add.log 2>&1 || { cat add.log; exit 1; }; done) > "$unit/log" 2>&1 \
            || say "$where" "the packages $deps could not be added" "$(cat "$unit/log")"
        cp "$store/package.blood" "$store/package.lock" .
        mkdir -p .blood; cp -a "$store/.blood/pkgs" .blood/ 2>/dev/null
        exec 7>&-
    fi

    blood check > "$unit/log" 2>&1; status=$?
    if [ "$expect" = fails ]; then
        [ $status -ne 0 ] || say "$where" "the compiler accepts this, and the page says it refuses it with $code"
        said="$(grep -oE '(rejected|refused|error:?) [a-z]+(_[a-z]+)+\b' "$unit/log" | sed 's/.* //' | sort -u | tr '\n' ',')"
        [ "$said" = "$(printf '%s' "$code" | tr ',' '\n' | sort -u | tr '\n' ',')" ] \
            || { [ -z "$said" ] && grep -q "$code" "$unit/log"; } \
            || say "$where" "refused with ${said%,} instead of $code" "$(cat "$unit/log")"
    else
        [ $status -eq 0 ] || say "$where" "blood check refuses it" "$(cat "$unit/log")"
        tests=0; grep -Eqs '^ *test "' -- *.blood && tests=1
        : > "$unit/log"; status=0
        if [ $tests = 1 ]; then blood test > "$unit/log" 2>&1; status=$?
        elif [ "$expect" = traps ]; then blood run > "$unit/log" 2>&1; status=$?; fi
        if [ "$expect" = traps ]; then
            [ $status -ne 0 ] || say "$where" "this runs to the end, and the page says it stops with $code" "$(cat "$unit/log")"
            grep -qF -- "$code" "$unit/log" || say "$where" "this stops, but not with $code" "$(cat "$unit/log")"
        else
            [ $status -eq 0 ] || say "$where" "a test fails" "$(cat "$unit/log")"
        fi
    fi

    if [ -f "$unit/output" ]; then
        at="$(cat "$unit/output.where")"
        # Blood remembers results and failing inputs. A reader starts without them.
        [ -d "$unit/project/.blood" ] && find "$unit/project/.blood" -mindepth 1 -maxdepth 1 ! -name pkgs -exec rm -rf {} +
        if [ "$(cat "$unit/output.lang")" = text ]; then
            printf '$ blood run\n' > "$unit/session"; cat "$unit/output" >> "$unit/session"
        else cp "$unit/output" "$unit/session"; fi
        # One command at a time, with the lines the page shows under it.
        n=0; while grep -q "^\\$ " "$unit/session" && n=$((n + 1)) && awk -v n=$n '/^\$ /{i++} END{exit !(i>=n)}' "$unit/session"; do
            cmd="$(awk -v n=$n '/^\$ /{i++; if (i==n) print substr($0, 3)}' "$unit/session")"
            awk -v n=$n '/^\$ /{i++; next} i==n' "$unit/session" > "$unit/shown"
            case "$cmd" in blood\ *|./*) ;; *) continue ;; esac
            bash -c "$cmd" > "$unit/log" 2>&1
            told="$(awk "$matches" "$unit/shown" "$unit/log")" || say "$at" "\`$cmd\` prints something else" "$told
$(cat "$unit/log")"
        done
    fi
    : > "$work/passed/$key"
    echo "ok $where" > "$unit/result"
}
export -f check_unit
export work fresh script="$root/scripts/check-examples.sh"

find "$work/units" -mindepth 1 -maxdepth 1 -type d | sort | xargs -P "$jobs" -I{} bash -c 'check_unit "$1"' _ {}

failed=0
for unit in "$work"/units/*/; do
    [ -d "$unit" ] || continue
    if [ -f "$unit/result" ] && grep -q '^ok' "$unit/result"; then
        [ "$verbose" = 1 ] && sed "s|$root/||" "$unit/result"
    else
        failed=$((failed + 1)); sed "s|$root/||" "$unit/result" 2>/dev/null || echo "FAILED $(cat "$unit/where"): the check did not finish"
        echo "    project: ${unit}project"
    fi
done
[ "$verbose" = 1 ] && sed "s|$root/||; s/^/not checked /" "$work/skipped.txt"
expected=$(cat "$work"/units/*/expect 2>/dev/null | grep -c -v pass)
echo "$(wc -l < "$pages") pages, $units examples checked ($expected of them wrong on purpose), $outputs outputs compared, $skipped not checked, $failed failed"
[ "$failed" = 0 ]
