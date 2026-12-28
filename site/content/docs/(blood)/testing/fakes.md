---
title: Fakes
description: Test code that uses files, time, the environment or your own services without touching the real ones.
---

Code that reaches outside the program says so with [`needs`](../effects/index.md). In a test you
supply those needs yourself, with `provide`.

## Files

`std.sys.MemFs` is an empty file system in memory. Each `provide` starts a new one.

```blood
fn count_lines(path: str) -> u64
    needs { std.sys.Fs }
    fails { std.sys.IoError, std.Malformed }
{
    std.sys.Fs.read_text(path)?.lines().len()
}

test "counts lines" {
    provide { std.sys.MemFs } {
        std.sys.write_text("poem.txt", "one\ntwo\n")?
        assert count_lines("poem.txt")? == 2
    }
}
```

To check against a real disk, use a folder that is removed afterwards:

```blood
test "writes to disk" {
    provide { std.sys.Host } {
        let dir = std.r#test.TempDir.new()?
        defer std.r#test.TempDir.close(move dir)?
        let path = dir.join("out.txt")?
        std.sys.write_text(path, "hello")?
        assert std.sys.Fs.read_text(path)? == "hello"
    }
}
```

`test` is a word of the language, so a name that contains it is written `r#test`.

## Time

`std.sys.Clock.Test` stands still until you move it.

```blood
struct Session { opened: std.time.Timer }

fn is_expired(session: Session) -> bool needs { std.sys.Clock } {
    session.opened.elapsed_ms() > 30 * 60 * 1000
}

test "expires after half an hour" {
    provide { std.sys.Clock.Test } {
        let session = Session { opened: std.time.Timer.start() }
        assert !is_expired(session)
        std.sys.Clock.Test.advance(std.time.seconds(31 * 60))
        assert is_expired(session)
    }
}
```

`std.sys.Clock.now()` and `Timer` count from an arbitrary start and are for measuring.
`std.sys.Clock.wall()` tells the date and time.

## Output and input

`std.sys.Stdio.Capture` keeps what the program prints, and feeds it what a person would type.

```blood
fn greet() needs { std.sys.Stdio } fails { std.sys.IoError } {
    std.sys.Stdio.write_out("Hello\n")?
}

test "prints a greeting" {
    provide { std.sys.Stdio.Capture } {
        greet()?
        assert std.sys.Stdio.Capture.stdout_text()? == "Hello\n"
    }
}
```

## Environment

```blood
fn data_center() -> str needs { std.sys.Env } { std.sys.Env.var("REGION") ?? "eu" }

test "reads the region" {
    provide { std.sys.Env.Test } {
        assert data_center() == "eu"
        std.sys.Env.Test.set("REGION", "us")
        assert data_center() == "us"
    }
}
```

## Your own services

Write a layer for the test. The page on [layers](../effects/layers.md#looking-inside-from-a-test)
shows one that records what it was asked to do.

Try the unhappy paths too. A layer whose only operation is `fail` takes two lines, and shows what
your code does when the mail server is down.

## What there is

| Service | In tests |
|---|---|
| `std.sys.Fs` | `std.sys.MemFs`, `std.sys.Fs.Empty` |
| `std.sys.Clock` | `std.sys.Clock.Test`, `std.sys.Clock.Fixed` |
| `std.sys.Stdio` | `Stdio.Capture`, `Stdio.Null`, `Stdio.BrokenPipe`, `Stdio.Full` |
| `std.sys.Env` | `Env.Test`, `Env.Empty`, `Env.Fixed(map)` |
| `std.sys.Random` | `std.sys.Random.Fixed` |
| `std.sys.Dns` | `std.sys.Dns.Memory` |
| `std.sys.Process` | `std.sys.Process.Test` |
| `std.tasks.Tasks` | [`std.tasks.Tasks.Deterministic`](../concurrency/testing.md) |
