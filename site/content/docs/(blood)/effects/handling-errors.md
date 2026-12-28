---
title: Handling and translating errors
description: Turn low-level errors into ones your callers understand, and report them well at the end.
---

## Translate at the border

A function that loads settings should not make its callers know about `IoError` and `Malformed`. Give
it an error of its own, and translate inside.

```blood
enum ConfigError {
    Missing { path: str }
    NotText { path: str }
    BadPort { text: str }
}

fn load_port(path: str) -> u16 needs { std.sys.Fs } fails { ConfigError } {
    let text = try {
        std.sys.Fs.read_text(path)?
    } catch {
        std.sys.IoError { .. } => fail .Missing(path.clone())
        std.Malformed { .. } => fail .NotText(path.clone())
    }
    let number = std.num.parse_u64(text.trim()) ?? 0
    if number == 0 || number > 65535 { fail .BadPort(text) }
    number.to_u16()
}

test "each problem has its own error" {
    provide { std.sys.MemFs } {
        std.sys.write_text("good", "8080\n")?
        std.sys.write_text("bad", "eighty")?
        assert load_port("good")? == 8080

        let bad = try load_port("bad")
        assert bad is .Err(.BadPort(text)) && text == "eighty"
        let missing = try load_port("none")
        assert missing is .Err(.Missing(_))
    }
}
```

Inside a `catch`, `fail` leaves the whole function, not only the block.

Put in an error what the reader needs to fix it: the path, the line, the text that was not
understood.

## Handle some, pass the rest

`_ => ?` at the end of a `catch` lets everything else through. The errors that can still come out
stay in the signature.

```blood
/// The file's text, or an empty text when there is no such file.
fn read_or_empty(path: str) -> str
    needs { std.sys.Fs }
    fails { std.sys.IoError, std.Malformed }
{
    try {
        std.sys.Fs.read_text(path)?
    } catch {
        std.sys.IoError { kind, .. } if kind is .NotFound => ""
        _ => ?
    }
}

test "a missing file is empty" {
    provide { std.sys.MemFs } {
        assert read_or_empty("nothing-here")? == ""
    }
}
```

An arm may have a condition with `if`, as in a [match](../language/matching.md). Prefer this to `??`
when only one reason is harmless: here, a permission problem still comes out.

`_ => ""` for everything would hide it. `blood lint` warns about arms that swallow every error.

## Give errors words

Implement `Show` for an error, and it can go in any message.

```blood
enum ConfigError { Missing { path: str }, BadPort { text: str } }

impl std.Show for ConfigError {
    fn show(e: Self, mut out: str) {
        match e {
            .Missing(path) => out.push("There is no file at $path.")
            .BadPort(text) =>
                out.push("\"$text\" is not a port. Use a number from 1 to 65535.")
        }
    }
}

test "reads as a sentence" {
    assert "${ConfigError.Missing("app.conf")}" == "There is no file at app.conf."
}
```

## The last stop

In `main`, catch what is left, print it to standard error, and return a status other than zero.

```blood
struct BadInput { text: str }

fn run(input: str) -> u64 fails { BadInput } {
    std.num.parse_u64(input) ?? { fail BadInput { text: input.clone() } }
}

pub fn main() -> u8 needs { std.sys.Stdio } {
    try {
        let n = run("12 apples")?
        std.sys.Stdio.eprintln("got $n")
        0
    } catch {
        BadInput { text } => {
            std.sys.Stdio.eprintln("not a number: $text")
            2
        }
    }
}
```

```console output
$ blood run
not a number: 12 apples
```

Returning `u8` from `main` sets the exit status of the program.

## Trying several and keeping count

To go on after a failure, handle it inside the loop:

```blood
fn parse_all(lines: Vec<str>) -> (Vec<u64>, u64) {
    let numbers: Vec<u64> = []
    let skipped: u64 = 0
    for line in lines {
        let parsed: Option<u64> = try std.num.parse_u64(line)
        match parsed {
            .Some(n) => numbers.push(n)
            .None => skipped += 1
        }
    }
    (numbers, skipped)
}

test "skips what it cannot read" {
    let (numbers, skipped) = parse_all(["4", "x", "15"])
    assert numbers == [4, 15] && skipped == 1
}
```
