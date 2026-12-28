---
title: Strings and bytes
description: Build text, look inside it, and move between text and raw bytes.
---

## Text

`str` is UTF-8 text that you can grow in place. There is one string type for this, not two.

```blood
let name = "Ada"
let greeting = "Hello, $name"
greeting.push("!")
assert greeting == "Hello, Ada!"
```

`$name` puts a variable into the text, and `${...}` any expression. Strings have no `+`: use one of
those, or `push`.

```blood
let cents: u64 = 1250
assert "${cents / 100} dollars" == "12 dollars"
assert "price: $$5" == r"price: $5"
```

`$$` is a plain dollar sign. A dollar that no letter or brace follows needs no doubling.

| Literal | Use |
|---|---|
| `"..."` | Text with `\n`, `\t`, `\"`, `\\` and `$name` |
| `r"..."`, `r#"..."#` | Text exactly as written: no escapes, no `$` |
| `"""` | A block over several lines. The closing line's indentation is taken off each line |
| `b"..."` | Bytes instead of text |

```blood
let count: u64 = 2
let page = """
    <ul>
      <li>$count items</li>
    </ul>
    """
assert page == "<ul>\n  <li>2 items</li>\n</ul>"
```

A value of your own type can go in a string once it derives [`Show`](./derive.md).

## Looking inside

```blood
let line = "  title: Blood  "
let text = line.trim()
assert text.starts_with("title")
assert text.contains(":")

let parts = text.split(": ")
assert parts == ["title", "Blood"]
assert std.text.join(parts, "=") == "title=Blood"
assert text.replace("Blood", "Docs") == "title: Docs"
```

| Call | Gives |
|---|---|
| `s.trim()` | The text without spaces at either end |
| `s.split(",")`, `s.lines()` | A `Vec<str>` |
| `s.split_once("=")?` | The parts `before` and `after`, or fails |
| `s.find("x")` | Where it starts, or fails |
| `s.replace(a, b)` | New text |
| `std.num.parse_u64(s)?` | A number, or fails |

`split_once`, `find` and `parse_u64` can [fail](../effects/failures.md). `??` gives a value for that
case:

```blood
assert (std.num.parse_u64("42") ?? 0) == 42
assert (std.num.parse_u64("4x") ?? 0) == 0
```

## Positions are bytes

`s.len()` counts bytes, and slicing with `s[a..b]` uses byte positions. A letter such as `é` takes
two bytes.

```blood
let word = "café"
assert word.len() == 5
assert word[0..3] == "caf"

let letters: u64 = 0
for c in word.chars() { letters += 1 }
assert letters == 4
```

A slice that would cut a character in half is a trap, because the result would not be text:

```blood traps=utf8_boundary
let word = "café"
let broken = word[0..4] // [!code error]
assert broken.len() == 4
```

Looping over `s.chars()` gives each character as a `u32`, its Unicode number.

A slice is a look at part of the text, not a copy. The text cannot change while the slice is in use.
To keep the part, clone it:

```blood
let path = "docs/language/strings.md"
let folder = path[0..4].clone()
path.push(".bak")
assert folder == "docs"
```

[Views](../ownership/views.md) explains the rules.

## Bytes

`[u8]` is a borrowed run of bytes, `Vec<u8>` owns its bytes, and `std.bytes.Bytes` is the buffer to
use when you build output piece by piece.

```blood
let out = std.bytes.Bytes.new()
out.push_str("GET ")
out.push_byte('/')
out.push_u64(42)
out.push_bytes(b"\r\n")
assert out.len() == 9
assert out.to_str()? == "GET /42\r\n"
```

A function that reads bytes takes `[u8]`. You can hand it a `str`, a `Vec<u8>`, a `Bytes` or a
`b"..."` literal as they are.

```blood
fn count_newlines(data: [u8]) -> u64 {
    let n: u64 = 0
    for b in data { if b == '\n' { n += 1 } }
    n
}

test "takes anything made of bytes" {
    let owned: Vec<u8> = b"a\nb\n"
    assert count_newlines(owned) == 2
    assert count_newlines("one\ntwo") == 1
    assert count_newlines(b"\n\n\n") == 3
}
```

## From bytes to text

Bytes from a file or the network may not be valid UTF-8, so turning them into text can fail.

```blood
let good: Vec<u8> = b"caf\xc3\xa9"
assert good.to_str()? == "café"

let bad: Vec<u8> = b"caf\xff"
assert try { bad.to_str()? } catch { std.Malformed { .. } => "not text" } == "not text"
assert std.text.from_utf8_lossy(bad) == "caf\u{fffd}"
```

`to_str` copies. When you are done with the bytes, `into_str` checks them and reuses their storage.
`from_utf8_lossy` never fails and puts `U+FFFD` where the bytes made no sense.
