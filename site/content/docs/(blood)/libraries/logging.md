---
title: Logging
description: Write log events with fields, choose where they go, filter them, and test what was logged.
icon: file-text
---

After this page your program writes structured logs, and one line decides where they go.

## Write events

Logging is part of `std`. A function that logs needs `std.Log`, and passes a message and named fields:

```blood title="orders.blood" deps=log
pub fn ship(order: u64, items: u64) needs { std.Log } {
    if items == 0 {
        std.Log.warn("nothing to ship", [.Uint("order", order)])
        return
    }
    std.Log.info("shipped", [.Uint("order", order), .Uint("items", items)])
}
```

Keep the message fixed and put what changes into fields. Then you can search for every `shipped` event, or
for all events of one order.

The levels are `trace`, `debug`, `info`, `warn` and `error`. The kinds of field are `.Str`, `.Int`,
`.Uint`, `.Float` and `.Bool`.

By default events go nowhere. A library can log freely, and the program that uses it decides.

## Send logs to the terminal

```add
log
```

The `log` package has the places to send events to. A layer in `main` turns them on for everything below:

```blood title="orders.blood" cont
pub fn main() {
    let config = log.Stderr.Config { format: .Auto }
    provide { std.sys.Host, std.Log.Null, log.Stderr(config) } {
        ship(17, 3)
        ship(18, 0)
    }
}
```

```text
2026-12-28T20:47:51.778029041Z INFO  shipped order=17 items=3
2026-12-28T20:47:51.778108496Z WARN  nothing to ship order=18
```

A place passes each event on to the layer before it. `std.Log.Null` ends that chain.

`.Auto` colors the levels on a terminal and writes plain text otherwise. `.Json` writes one JSON object per
line, for a service whose output another program collects.

## Filter by part of the program

Let the person who runs the program choose, with an environment variable:

```blood title="main.blood" deps=log
pub fn run() needs { std.Log } {
    std.Log.log(.Debug, "db", "query took 3 ms")
    std.Log.log(.Debug, "http", "request read")
}

test "only the database is noisy" {
    let seen = log.Ring.Buffer.new(100)
    defer seen.close()
    let rules = log.Filter.Spec.parse("warn,db=debug")
    provide {
        std.sys.Clock.Fixed, std.Log.Null, log.Ring(seen), log.Filter.By(move rules),
    } { run() }
    assert [r.msg.clone() for r in seen.snapshot()] == ["query took 3 ms"]
}
```

The second argument of `std.Log.log` is the target, a name for the part of the program that speaks. In a
program, `log.Filter.Spec.from_env()` reads the same rules from `BLOOD_LOG`.

The last layer in `provide` sees an event first. So the filter goes after the place it protects.

## Test what was logged

`log.Ring` keeps the newest events in memory. The example above uses it as the place to look. Each record
has its level, message, fields and time.

It is useful in a running service as well: keep the last thousand events, and show them on a status page.

## Write to a file

`log.File` appends JSON lines to a file and can rotate it:

```blood title="file.blood" deps=log
pub fn log_settings(path: str) -> log.File.Config {
    log.File.Config {
        path: path.clone(),
        max_bytes: 10_000_000,
        keep: 5,
        create_parent_dir: true,
    }
}

test "events end up in the file" {
    provide { std.sys.MemFs, std.sys.Clock.Fixed } {
        provide { std.Log.Null, log.File(log_settings("/logs/app.log")) } {
            std.Log.info("started")
        }
        assert std.sys.Fs.read_text("/logs/app.log")?.contains("\"started\"")
    }
}
```

This keeps the current file and five older ones, `app.log.1` to `app.log.5`. Only the user who runs the
program can read them, unless you set `mode`.

:::warning
Logs are copied, collected and kept for a long time. Never log passwords, tokens or personal data. Wrap
such values in `std.Redacted`, which hides them wherever they are shown.
:::

## Follow one piece of work

A span groups the events of one task and records how long it took:

```blood title="spans.blood" deps=log
pub fn import(name: str) needs { std.Log } {
    std.Log.with_span("import", [.Str("file", name)]) {
        std.Log.info("reading")
    }
}
```

If the block fails, the span is marked as an error. To see spans across several services, continue with
[metrics and tracing](./metrics-and-tracing.md).
