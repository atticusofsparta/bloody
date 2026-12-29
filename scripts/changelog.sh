#!/usr/bin/env bash
# Looks after CHANGELOG.md, which bloodydocs.com shows as a page and each release on GitHub quotes.
#
#   scripts/changelog.sh                look: is it in order, and which commits came after its last change?
#   scripts/changelog.sh 0.2.0          print what 0.2.0 changed, for its release on GitHub
#   scripts/changelog.sh --close 0.2.0  give what is unreleased that number and today's date;
#                                       scripts/version.sh does this when it sets the release
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
file=CHANGELOG.md
number='[0-9]+\.[0-9]+\.[0-9]+'
home=https://github.com/madster456/bloody
fail() { echo "changelog: $*" >&2; exit 1; }
[[ -f "$file" ]] || fail "there is no $file"

# What stands under the heading of $1: a number, or Unreleased.
under() {
    awk -v name="$1" '
        /^## / { on = ($2 == name); next }
        on { lines[++n] = $0 }
        END {
            first = 1; while (first <= n && lines[first] == "") first++
            while (n >= first && lines[n] == "") n--
            for (i = first; i <= n; i++) print lines[i]
        }' "$file"
}

look() {
    # Shape: Unreleased first, then releases from new to old, each with its day, its groups and something in them.
    awk '
        function say(what) { print "changelog: line " NR ": " what > "/dev/stderr"; wrong = 1 }
        function rank(v, p) { split(v, p, "."); return p[1] * 1000000 + p[2] * 1000 + p[3] }
        function leave() { if (group != "" && !items) { print "changelog: " part ", " group ": nothing is listed" > "/dev/stderr"; wrong = 1 } group = ""; items = 0 }
        /^## / {
            leave(); parts++; part = $2
            if (parts == 1) { if ($0 != "## Unreleased") say("the first part has to be `## Unreleased`"); next }
            if ($0 !~ /^## [0-9]+\.[0-9]+\.[0-9]+ - [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]$/) { say("a release is written `## 0.2.0 - 2026-01-31`"); next }
            if (last != "" && rank($2) >= rank(last)) say($2 " stands under " last ", and the newest comes first")
            last = $2; next
        }
        /^### / {
            leave(); group = substr($0, 5)
            if (group !~ /^(Added|Changed|Deprecated|Removed|Fixed|Security)$/) say("`" group "` is not one of Added, Changed, Deprecated, Removed, Fixed and Security")
            next
        }
        /^- / { items++; if (parts && group == "") say("this belongs under a group, such as `### Added`") }
        END { leave(); if (!parts) { print "changelog: there is no `## Unreleased`" > "/dev/stderr"; wrong = 1 } exit wrong }
    ' "$file" || exit 1
}

case "${1:-}" in
    "")
        look
        waiting="$(under Unreleased | grep -c '^- ' || true)"
        echo "changelog: in order, with $waiting unreleased changes"
        # What may be missing. Not every commit is for the changelog, so this is for a person to read.
        git rev-parse --git-dir >/dev/null 2>&1 || exit 0
        since="$(git log -1 --format=%H -- "$file")"
        [[ -n "$since" ]] || exit 0
        later="$(git log --no-merges --reverse --format='  %h %s' "$since..HEAD" -- packages ':!packages/*_tests.blood')"
        [[ -z "$later" ]] || printf 'changelog: these commits changed the packages after it. Does one need a line?\n%s\n' "$later"
        ;;
    --close)
        release="${2:-}"
        [[ "$release" =~ ^$number$ ]] || { echo "changelog: a release is three numbers, such as 0.2.0" >&2; exit 2; }
        look
        ! grep -q "^## $release " "$file" || fail "$release has its part already"
        under Unreleased | grep -q '^- ' || fail "nothing is under Unreleased. Say what $release changes first"
        before="$(sed -nE "s/^## ($number) - .*/\1/p" "$file" | head -1)"
        next="$(mktemp)"
        awk -v release="$release" -v day="$(date +%F)" -v before="$before" -v home="$home" '
            $0 == "## Unreleased" {
                print; print ""; print "Nothing yet."; print ""; print "## " release " - " day
                if (before != "") { print ""; print "[All commits since " before "](" home "/compare/v" before "...v" release ")" }
                next
            }
            { print }' "$file" > "$next"
        cat "$next" > "$file"
        rm "$next"
        echo "changelog: what was unreleased is now $release"
        ;;
    *)
        [[ "$1" =~ ^$number$ ]] || { echo "usage: scripts/changelog.sh [0.2.0 | --close 0.2.0]" >&2; exit 2; }
        text="$(under "$1")"
        [[ -n "$text" ]] || fail "$1 has no part in $file"
        printf '%s\n' "$text"
        ;;
esac
