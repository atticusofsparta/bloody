# Prepares one view for a module that holds several. scripts/ui-views.sh runs it over every
# file of a folder of views:
#
#   awk -v name=button -v variants=FILE -f pack.awk button.blood > staged.blood
#
# Each view is written as if it were alone: `namespace preview`, a `Model`, a `Msg`, `draw` and
# `on`. Blood's `ui` is generic over the message type, so views compiled together that each kept
# a `Msg` of their own would each bring their own copy of the toolkit, about 120 KB. So the view
# moves to `namespace preview.<name>` and its messages join one `preview.Msg` that all share:
# `Msg.Add` of `button` becomes `preview.Msg.ButtonAdd`. The variants are appended to the file
# `variants` names, and a last arm in `on` covers those of the other views.
#
# This relies on three habits, and a view that breaks one does not compile: a message is written
# `Msg.Add` and not `.Add`; `on` holds one `match msg { .. }`, whose arms answer nothing; and a
# type that a message carries is declared in the view, or written with its whole path.

BEGIN { RS = "\001" }

function stop(why) {
    print "ui-views: " FILENAME ": " why > "/dev/stderr"
    exit 1
}

# The place of the brace that closes the one at `at` in `s`.
function closing(s, at,    depth, c) {
    for (depth = 0; at <= length(s); at++) {
        c = substr(s, at, 1)
        if (c == "{") depth++
        if (c == "}" && --depth == 0) return at
    }
    stop("a brace is never closed")
}

# `s` with `word` replaced by `with`, where it stands as a name of its own.
function rename(s, word, with,    out, at, before, after) {
    out = ""
    while ((at = index(s, word)) > 0) {
        before = at > 1 ? substr(s, at - 1, 1) : ""
        after = substr(s, at + length(word), 1)
        out = out substr(s, 1, at - 1) (before ~ /[A-Za-z0-9_.]/ || after ~ /[A-Za-z0-9_]/ ? word : with)
        s = substr(s, at + length(word))
    }
    return out s
}

{
    text = "\n" $0
    gsub(/\r/, "", text)
    count = split(name, part, "_")
    prefix = ""
    for (i = 1; i <= count; i++) prefix = prefix toupper(substr(part[i], 1, 1)) substr(part[i], 2)
    if (!sub(/\nnamespace preview *\n/, "\nnamespace preview." name "\n", text)) stop("no line `namespace preview`")

    # Take `Msg` out.
    if (!match(text, /\n(@derive\([^)\n]*\)[ \n]*)?(pub )?enum Msg *\{/)) stop("no `enum Msg { .. }`")
    if (substr(text, RSTART, RLENGTH) !~ /Copy/) print "    // The messages of " name " own memory." >> variants
    start = RSTART
    open = RSTART + RLENGTH - 1
    shut = closing(text, open)
    body = substr(text, open + 1, shut - open - 1)
    text = substr(text, 1, start) substr(text, shut + 1)

    # The types it declares, which a message may carry.
    rest = text
    types = 0
    while (match(rest, /\n(pub )?(struct|enum) [A-Za-z0-9_]+/)) {
        type[++types] = substr(rest, RSTART, RLENGTH)
        sub(/^.* /, "", type[types])
        rest = substr(rest, RSTART + RLENGTH)
    }

    # The variants, one at a time: `Range(Range)` becomes `SegmentsRange(preview.segments.Range)`.
    gsub(/\/\/[^\n]*/, "", body)
    one = ""
    depth = 0
    body = body "\n"
    for (i = 1; i <= length(body); i++) {
        c = substr(body, i, 1)
        if (c ~ /[({<]/) depth++
        if (c ~ /[)}>]/) depth--
        if (depth > 0 || (c != "," && c != "\n")) { one = one c; continue }
        gsub(/^ +| +$/, "", one)
        at = match(one, /[({]/) ? RSTART : length(one) + 1
        carried = substr(one, at)
        for (j = 1; j <= types; j++) carried = rename(carried, type[j], "preview." name "." type[j])
        if (one != "") print "    " prefix substr(one, 1, at - 1) carried >> variants
        one = ""
    }

    text = rename(text, "Msg", "preview.Msg")
    gsub(/preview\.Msg\./, "preview.Msg." prefix, text)

    if (!match(text, /match (move )?msg *\{/)) stop("`on` has no `match msg { .. }`")
    shut = closing(text, RSTART + RLENGTH - 1)
    printf "%s", substr(text, 2, shut - 2) "    _ => ()\n    " substr(text, shut)
}
