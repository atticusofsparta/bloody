---
title: Cleaning up
description: Run code when a function is left, whether it succeeds or fails.
---

## defer

`defer` runs a line when the block around it is left: at its end, or by `return`, `?`, `fail`,
`break` or `continue`. Write it right after the thing it cleans up.

```blood
fn write_report(path: str, lines: Vec<str>)
    needs { std.sys.Fs }
    fails { std.sys.IoError }
{
    let file = std.sys.Fs.open(path, .Truncate)?
    defer std.sys.Fs.close_quiet(move file) // [!code highlight]
    for line in lines {
        std.sys.Fs.write_all(file, "$line\n")?
    }
}

test "writes every line" {
    provide { std.sys.MemFs } {
        write_report("report.txt", ["one", "two"])?
        assert std.sys.Fs.read_text("report.txt")? == "one\ntwo\n"
    }
}
```

The file is used between the `defer` and the end, although the `defer` line moves it. The move
happens when the line runs, not where it is written.

Several `defer`s run in reverse order, so what was opened last is closed first.

```blood
fn trace(mut log: Vec<str>) {
    defer log.push("closed the file")
    defer log.push("closed the reader")
    log.push("worked")
}

test "last in, first out" {
    let log: Vec<str> = []
    trace(mut log)
    assert log == ["worked", "closed the reader", "closed the file"]
}
```

## errdefer

`errdefer` runs only when the block is left by a failure. Use it to undo a half-finished job.

```blood
struct Full { }

fn save(path: str, parts: Vec<str>, limit: u64)
    needs { std.sys.Fs }
    fails { std.sys.IoError, Full }
{
    std.sys.write_text(path, "")?
    errdefer { std.sys.Fs.remove(path) ?? () } // [!code highlight]
    if parts.len() > limit { fail Full { } }
    std.sys.write_text(path, std.text.join(parts, ""))?
}

test "leaves nothing behind when it fails" {
    provide { std.sys.MemFs } {
        save("a", ["x", "y"], 5)?
        assert std.sys.Fs.read_text("a")? == "xy"
        save("b", ["x", "y"], 1) ?? ()
        assert !std.sys.Fs.exists("b")?
    }
}
```

An `errdefer` cannot fail itself, so `?? ()` says what to do if removing the file does not work:
nothing.

## When cleanup can fail

Closing a file can report a write that did not reach the disk. `close_quiet` ignores that. To hear
about it, use `close` with a `?`:

```blood
fn write_total(path: str, total: u64) needs { std.sys.Fs } fails { std.sys.IoError } {
    let file = std.sys.Fs.open(path, .Truncate)?
    defer std.sys.Fs.close(move file)?
    std.sys.Fs.write_all(file, "$total")?
}

test "writes the total" {
    provide { std.sys.MemFs } {
        write_total("total", 42)?
        assert std.sys.Fs.read_text("total")? == "42"
    }
}
```

If the function already failed, that first failure is the one the caller sees.

## What defer does not cover

A trap ends the program at once and skips every `defer`. So do not rely on `defer` to protect data
on disk from a crash. Write to a new file and rename it, which `std.sys.Fs.write_atomic` does for
you.

A `defer` line cannot leave the function: no `return`, `break` or early `?` on an `Option` inside it.
