#!/usr/bin/env bash
# Tests pack.awk, which prepares a view to share a module with others. Needs only awk.
#
#   scripts/wasm/pack_test.sh
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
failed=0

# Fails the test `$1` unless the file `$2` has the line or text `$3`.
has() {
    grep -qF -- "$3" "$2" || { echo "FAIL $1: no \`$3\`"; failed=1; }
}
lacks() {
    if grep -qF -- "$3" "$2"; then echo "FAIL $1: there is \`$3\`"; failed=1; fi
}
pack() {
    : > "$work/variants"
    awk -v name="$1" -v variants="$work/variants" -f "$here/pack.awk" "$work/in.blood" > "$work/out" 2> "$work/err"
}

cat > "$work/in.blood" <<'VIEW'
/// A view.
namespace preview

@derive(Copy)
enum Range { Day, Week }

@derive(Copy)
enum Msg {
    // Not a variant, though it says Msg.Nothing.
    Range(Range), Add
    Move { to: u64, from: u64 }
}

struct Model { range: Range = .Day }

pub fn draw(s: Model, mut v: ui.View<Msg>) {
    ui.kit.segments_of(mut v, "range", s.range, 200.0, .Dark, |r| Msg.Range(r))
}

pub fn on(mut s: Model, move msg: Msg, move cmds: ui.Cmds<Msg>) -> ui.Cmds<Msg> {
    match msg {
        Msg.Range(range) => s.range = range
        Msg.Add => { s.range = .Week }
        Msg.Move { to, from } => { let _ = to + from }
    }
    cmds
}
VIEW

pack rolling_number
name="a view moves to a namespace of its own"
has "$name" "$work/out" "namespace preview.rolling_number"
has "$name" "$work/out" "ui.View<preview.Msg>"
lacks "$name" "$work/out" "enum Msg"

name="messages join the shared enum under the view's name"
has "$name" "$work/variants" "RollingNumberRange(preview.rolling_number.Range)"
has "$name" "$work/variants" "RollingNumberAdd"
has "$name" "$work/variants" "RollingNumberMove { to: u64, from: u64 }"
has "$name" "$work/out" "|r| preview.Msg.RollingNumberRange(r)"
lacks "$name" "$work/variants" "Nothing"

name="the view's own types keep their names"
has "$name" "$work/out" "enum Range { Day, Week }"
has "$name" "$work/out" "range: Range = .Day"

name="on ignores the messages of other views"
[[ "$(grep -cF '_ => ()' "$work/out")" == 1 ]] || { echo "FAIL $name"; failed=1; }

name="line endings of Windows are taken off"
sed -i 's/$/\r/' "$work/in.blood"
pack rolling_number
has "$name" "$work/out" "namespace preview.rolling_number"
lacks "$name" "$work/out" $'\r'

name="a view without messages is refused, and says why"
printf 'namespace preview\n\nstruct Model {}\n' > "$work/in.blood"
if pack plain; then echo "FAIL $name: it was accepted"; failed=1; fi
has "$name" "$work/err" "no \`enum Msg { .. }\`"

[[ "$failed" == 0 ]] && echo "pack.awk: all tests pass"
exit "$failed"
