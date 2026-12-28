---
title: Regular expressions
description: Find, capture and replace text with patterns that run in predictable time.
icon: search
---

After this page you can test text against a pattern, take parts out of it and replace them.

For a fixed word, the methods of `str` are simpler and faster: `contains`, `starts_with`, `split`,
`replace`. Reach for `regex` when the text varies.

```add
regex
```

## Find matches

Compile a pattern once and use the `Matcher` as often as you like. A pattern that cannot be compiled fails
with `regex.Refused`, which says where and why:

```blood title="links.blood" deps=regex
/// The addresses that `text` mentions.
pub fn links(text: str) -> Vec<str> fails { regex.Refused } {
    let address = regex.Matcher.compile(r"https?://[^\s)>]+", .{})?
    let found = regex.find_all(address, text)
    [text[found[i].lo..found[i].hi].clone() for i in 0..found.len()]
}

test "find every address" {
    let found = links("See https://a.example/x and (http://b.example).")?
    assert found == ["https://a.example/x", "http://b.example"]
}
```

A match is a `Span`: the byte offsets `lo` and `hi` in the text. `regex.find` returns the first one,
`regex.is_match` only says whether there is any, and `matcher.matches(text)` asks whether the pattern
covers the whole text.

Patterns written as `r"..."` keep their backslashes.

## Take parts out

Put a group around each part, with a name if there are several:

```blood title="log.blood" deps=regex
@derive(Eq, Show)
pub struct Entry { level: str, message: str }

pub fn parse_line(line: str) -> Option<Entry> fails { regex.Refused } {
    let shape = regex.Matcher.compile(r"^\[(?<level>\w+)\] (?<message>.*)$", .{})?
    let .Some(captures) = shape.captures(line) else { return .None }
    let .Some(level) = captures.name("level") else { return .None }
    let .Some(message) = captures.name("message") else { return .None }
    .Some(Entry {
        level: line[level.lo..level.hi].clone(),
        message: line[message.lo..message.hi].clone(),
    })
}

test "read a log line" {
    let entry = Entry { level: "warn", message: "disk is full" }
    assert parse_line("[warn] disk is full")? == .Some(entry)
    assert parse_line("disk is full")? is .None
}
```

`captures.text(line, 1)` gives a group by its number. `captures_all` returns the groups of every match.

## Replace

There is no single call to replace. Walk the matches and copy what lies between them. `expand_template`
fills in `$1` or `${name}`:

```blood title="dates.blood" deps=regex
/// Rewrites dates like 28.12.2026 as 2026-12-28.
pub fn iso_dates(text: str) -> str fails { regex.Refused, std.Malformed } {
    let date = regex.Matcher.compile(r"\b(\d{2})\.(\d{2})\.(\d{4})\b", .{})?
    let out = std.bytes.Bytes.new()
    let copied: u64 = 0
    for captures in date.captures_all(text) {
        let .Some(whole) = captures.get(0) else { continue }
        out.push_str(text[copied..whole.lo])
        regex.expand_template_into("$3-$2-$1", text, captures, mut out)
        copied = whole.hi
    }
    out.push_str(text[copied..])
    out.to_str()?
}

test "dates are rewritten" {
    let text = iso_dates("from 28.12.2026 to 02.01.2027")?
    assert text == "from 2026-12-28 to 2027-01-02"
}
```

## What patterns can do

The syntax is the common one: classes, `\d`, `\w`, `\b`, groups, lazy repeats, Unicode properties such as
`\p{Greek}`, and flags such as `(?i)` for ignoring case.

Matching never goes back over the text, so a pattern from a user cannot make your program hang. In
exchange it has no backreferences and no lookaround beyond a simple `(?!x)`. For a pattern of your own
that needs them, `regex.compile_pcre` uses a second engine which can be slow on unlucky input, and stops
at a limit.

A pattern typed by a user can also be too large to compile. Compile it with `budget: .Runtime`, which
accepts bigger patterns, and show the `why` of a `Refused`.
