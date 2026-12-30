#!/usr/bin/env bash
# Tests the program `bloody` from `new` to `build`, and that growing out of a settings file changes
# nothing.
#
# It starts a site, checks it, builds it and serves it. Then it builds two sites that set everything a
# bloody.json can say, turns each into a program in Blood with `eject`, builds that, and compares all
# files of the two. A setting that neither of the two sites uses is an error.
#
#   scripts/settings-test.sh [PROGRAM]
#
# PROGRAM is a `bloody` that is built already. Without one, this builds it.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
sites="$root/scripts/settings-test"
work="$(mktemp -d)"
server=""
trap '[[ -z "$server" ]] || kill "$server" 2>/dev/null || true; rm -rf "$work"' EXIT
fail() { echo "settings-test: $*" >&2; exit 1; }

bloody="${1:-}"
if [[ -z "$bloody" ]]; then
    bloody="$work/bloody"
    (cd "$root" && blood build bloody.cli.main --dev -o "$bloody")
fi
bloody="$(realpath "$bloody")"

echo "settings-test: a new site"
cd "$work"
"$bloody" new my-docs --title "My project" 2>new.txt
grep -q "bloody dev" new.txt || fail "new did not say how to go on: $(cat new.txt)"
[[ "$(cd my-docs && find . -type f | sort | tr '\n' ' ')" == "./.gitignore ./AGENTS.md ./README.md ./bloody.json ./content/docs/guides/first.md ./content/docs/guides/meta.json ./content/docs/index.md ./content/docs/meta.json ./content/docs/writing.md " ]] || fail "new wrote other files: $(find my-docs -type f)"
if grep -rq "blood run\|@TITLE@" my-docs; then fail "the new site speaks of a program in Blood"; fi
if "$bloody" new my-docs 2>again.txt; then fail "wrote over a site"; fi
grep -q "not empty" again.txt || fail "did not say that the folder is not empty"
cp -r my-docs plain
cd my-docs
"$bloody" check
"$bloody" build
for file in index.html docs/index.html docs/writing/index.html docs/guides/first/index.html docs/writing.md 404.html assets/search.json llms.txt; do
    [[ -s "out/$file" ]] || fail "no $file"
done
grep -q "My project" out/docs/index.html || fail "the title is missing"

echo "settings-test: the dev server reads the settings again"
# Answers whether the page at $1 has $2 in it before long.
shows() { for _ in $(seq 50); do if curl -s "http://127.0.0.1:$port$1" | grep -qF -- "$2"; then return 0; fi; sleep 0.1; done; return 1; }
port=33$((RANDOM % 90 + 10))
"$bloody" dev --port "$port" 2>"$work/dev.txt" &
server=$!
# An open page listens, and asks for nothing. Answers whether it is told $1 before long.
hears() { for _ in $(seq 50); do if grep -qF -- "$1" "$work/events.txt"; then return 0; fi; sleep 0.1; done; return 1; }
shows /docs "My project" || fail "dev does not serve the site: $(cat "$work/dev.txt")"
curl -sN "http://127.0.0.1:$port/__bloody/events?rev=0&page=%2Fdocs" >"$work/events.txt" &
listener=$!
hears "{" || fail "dev tells an open page nothing"
: >"$work/events.txt"
sed -i 's/"title": "My project"/"title": "Another name"/' bloody.json
hears '"reload":true' || fail "dev did not tell the open page of a change to bloody.json"
shows /docs "Another name" || fail "dev did not read bloody.json again"
sed -i 's/"title": "Another name"/"titel": "Another name"/' bloody.json
hears 'did you mean `title`' || fail "dev did not say what is wrong with bloody.json: $(cat "$work/events.txt")"
shows /docs "Another name" || fail "dev lost the site over a mistake in bloody.json"
# An editor can leave half of the file for a moment.
sed 's/"titel": "Another name"/"title": "Saved whole"/' bloody.json >"$work/whole.json"
: >"$work/events.txt"
head -c 30 "$work/whole.json" >bloody.json
hears '"errors":[{' || fail "dev did not say that bloody.json ends too early: $(cat "$work/events.txt")"
shows /docs "Another name" || fail "dev lost the site over half of bloody.json"
: >"$work/events.txt"
cat "$work/whole.json" >bloody.json
hears '"reload":true' || fail "dev did not go on once bloody.json was whole: $(cat "$work/events.txt")"
shows /docs "Saved whole" || fail "dev shows something else than the whole bloody.json"
sed -i 's/"title": "Saved whole"/"title": "Right again", "logo": "logo.svg"/' bloody.json
hears 'names the file' || fail "dev did not say that the logo is missing"
echo '<svg id="own-mark"></svg>' > logo.svg
shows /docs 'own-mark' || fail "dev did not see the logo come"
kill "$server"; wait "$server" 2>/dev/null || true
wait "$listener" 2>/dev/null || true
server=""

echo "settings-test: in the wrong folder"
(cd content && if "$bloody" build 2>"$work/up.txt"; then fail "built without settings"; fi)
grep -q 'it is in `..`' "$work/up.txt" || fail "did not say where the settings are: $(cat "$work/up.txt")"
mkdir "$work/in-blood"; touch "$work/in-blood/main.blood"
(cd "$work/in-blood" && if "$bloody" dev 2>"$work/blood.txt"; then fail "served a site in Blood"; fi)
grep -q "blood run -- dev" "$work/blood.txt" || fail "did not say how to run a site in Blood: $(cat "$work/blood.txt")"

echo "settings-test: every setting is used"
"$bloody" schema > "$work/schema.json"
cmp -s "$work/schema.json" "$root/site/public/bloody.schema.json" || fail "site/public/bloody.schema.json is not what \`bloody schema\` prints; save that there"
python3 - "$work/schema.json" "$sites"/*/bloody.json <<'PYTHON'
import json, sys

schema = json.load(open(sys.argv[1]))
used = set()

def walk(described, value, group):
    """Notes each setting that is in `value`, and fails when the schema does not allow it."""
    if "$ref" in described:
        name = described["$ref"].split("/")[-1]
        return walk(schema["definitions"][name], value, name)
    for one in described.get("allOf", []):
        walk(one, value, group)
    if "anyOf" in described:
        fits = [one for one in described["anyOf"] if allows(one, value)]
        assert fits, f"the schema does not allow {value!r} in {group}"
        return walk(fits[0], value, group)
    assert allows(described, value), f"the schema does not allow {value!r} in {group}"
    if isinstance(value, dict) and "properties" in described:
        for key, inner in value.items():
            used.add((group, key))
            walk(described["properties"][key], inner, group)
    if isinstance(value, list):
        for inner in value:
            walk(described["items"], inner, group)

def allows(described, value):
    if "$ref" in described:
        return allows(schema["definitions"][described["$ref"].split("/")[-1]], value)
    if "anyOf" in described:
        return any(allows(one, value) for one in described["anyOf"])
    if "enum" in described:
        return value in described["enum"]
    kinds = {"string": str, "boolean": bool, "integer": int, "array": list, "object": dict}
    if "type" in described and not isinstance(value, kinds[described["type"]]):
        return False
    if isinstance(value, dict) and described.get("additionalProperties") is False:
        return all(key in described["properties"] for key in value) and all(key in value for key in described.get("required", []))
    return True

for path in sys.argv[2:]:
    walk(schema, json.load(open(path)), "")
groups = {"": schema, **schema["definitions"]}
# `feedback` is one of three, and the words of the interface are too many.
missing = [f"{group}.{key}" for group, one in groups.items() if "abels" not in group
           for key in one["properties"] if (group, key) not in used and (group, key) != ("feedback", "url")]
sys.exit(f"settings-test: no site sets {', '.join(missing)}" if missing else 0)
PYTHON

echo "settings-test: a new site grows out of its settings"
cd "$work/plain"
"$bloody" build --out by-settings
"$bloody" eject --from "$root" 2>/dev/null || fail "eject failed"
blood run -- build --out by-program
diff -r by-settings by-program || fail "a new site is not the same as a program"
if "$bloody" build 2>"$work/ejected.txt"; then fail "built a site that has no settings any more"; fi
grep -q "blood run -- dev" "$work/ejected.txt" || fail "did not say how to go on: $(cat "$work/ejected.txt")"

for site in one two; do
    echo "settings-test: site $site, as settings and as a program"
    cp -r "$work/my-docs" "$work/$site"
    cp -r "$sites/$site"/* "$sites/pets.yaml" "$sites/banner.html" "$work/$site/"
    cd "$work/$site"
    rm -rf out
    printf -- '---\ntitle: News\ndescription: Dated.\ndate: 2025-01-02\n---\n\nVersion :var[version]{or=none} costs $x^2$.\n\n```mermaid\nflowchart LR\n  A --> B\n```\n' > content/docs/guides/news.md
    public=public
    if [[ "$site" == one ]]; then
        sed -i 's/:var\[version\]{or=none}/:var[version]/' content/docs/guides/news.md
        mv content/docs pages; rmdir content; public=static
    else
        sed -i 's/ :var\[version\]{or=none}//' content/docs/guides/news.md
        cp content/docs/index.md content/docs/index.de.md
    fi
    mkdir -p "$public/fonts"
    for file in icon.svg apple-icon.png card.png fonts/Geist.woff2 fonts/Other.woff2; do echo "$file" > "$public/$file"; done
    # The pictures for link previews are drawn with it.
    cp "$root/site/public/fonts/Geist.woff2" "$public/fonts/"
    "$bloody" check
    "$bloody" build --out by-settings
    "$bloody" eject --from "$root"
    [[ ! -e bloody.json && -e main.blood ]] || fail "eject left the settings, or wrote no program"
    blood check
    blood run -- build --out by-program
    diff -r by-settings by-program || fail "site $site is not the same as a program"
    if [[ "$site" == one ]]; then
        [[ -s by-settings/assets/cards/guide/writing.png ]] || fail "site one has no pictures for its pages"
    elif [[ -e by-settings/assets/cards ]]; then
        fail "site two drew pictures"
    fi
    [[ "$(find by-program -type f | wc -l)" -gt 30 ]] || fail "site $site has hardly any files"
done
echo "settings-test: bloody.json does what main.blood does"
