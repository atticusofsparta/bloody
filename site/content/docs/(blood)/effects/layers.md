---
title: Layers
description: Write implementations that hold state, need other services or wrap one another, and put them together.
---

A [layer](./services.md#supplying-one) implements a service. The simplest ones are a list of
functions. This page covers the rest.

## With settings

A layer can take parameters. Give them in `provide`.

```blood
service Greeter { fn greet(name: str) -> str; }

layer Greeter.With(greeting: str): Greeter {
    fn greet(name: str) -> str { "$greeting, $name" }
}

test "uses the greeting it was given" {
    provide { Greeter.With("Welcome") } {
        assert Greeter.greet("Ada") == "Welcome, Ada"
    }
}
```

## With state

`let` lines in a layer run when the layer is put in place. Operations may be called from several
tasks at once, so state that changes goes in a `Mutex` or an `Atomic`.

```blood
service Ids { fn next() -> u64; }

layer Ids.Counting: Ids {
    let last: std.sync.Atomic<u64> = std.sync.Atomic.new(0)
    fn next() -> u64 { last.fetch_add(1, .Relaxed) + 1 }
}

test "every provide starts again" {
    provide { Ids.Counting } {
        assert Ids.next() == 1
        assert Ids.next() == 2
    }
    provide { Ids.Counting } { assert Ids.next() == 1 }
}
```

A layer that holds something to [close](../ownership/linear.md) can have `defer` lines, which run
when the `provide` block ends.

## Looking inside from a test

One layer can implement two services: the one your code uses, and a second one through which a test
asks what happened.

```blood
service Mailer { fn send(to: str); }

service Mailer.Sent { fn all() -> Vec<str>; }

layer Mailer.Recording: Mailer, Mailer.Sent {
    let sent: std.sync.Mutex<Vec<str>> = std.sync.Mutex.new([])
    fn send(to: str) { sent.with { mut list => list.push(to.clone()) } }
    fn all() -> Vec<str> { sent.with { list => list.clone() } }
}

fn invite_all(emails: Vec<str>) needs { Mailer } {
    for email in emails { Mailer.send(email) }
}

test "mails everyone" {
    provide { Mailer.Recording } {
        invite_all(["a@x.org", "b@x.org"])
        assert Mailer.Sent.all() == ["a@x.org", "b@x.org"]
    }
}
```

`invite_all` needs only `Mailer`, so the code under test cannot peek. The fakes that
[come with Blood](../testing/fakes.md) work the same way.

## That needs other services

A layer can have `needs` of its own. List all of them in one `provide`, in any order.

```blood
service Store { fn load(key: str) -> Option<str>; }

layer Store.Files(folder: str): Store needs { std.sys.Fs } {
    fn load(key: str) -> Option<str> {
        let text: Option<str> = try std.sys.Fs.read_text("$folder/$key")
        text
    }
}

test "loads from a folder" {
    provide { Store.Files("notes"), std.sys.MemFs } {
        std.sys.Fs.make_dir_all("notes")?
        std.sys.write_text("notes/today", "write docs")?
        assert (Store.load("today") ?? "") == "write docs"
        assert Store.load("tomorrow") is .None
    }
}
```

The code that uses `Store` does not mention `Fs`. That files are behind it is the layer's business.

## That wraps another

A layer that needs the service it implements sits in front of another layer. `..` at the end passes
on every operation it does not write itself.

```blood
service Prices {
    fn cents(sku: str) -> u64;
    fn currency() -> str;
}

layer Prices.List: Prices {
    fn cents(sku: str) -> u64 { if sku == "pen" { 200 } else { 1500 } }
    fn currency() -> str { "EUR" }
}

layer Prices.Sale: Prices needs { Prices } {
    fn cents(sku: str) -> u64 { Prices.cents(sku) / 2 }
    ..
}

test "half price in the same currency" {
    provide { Prices.List, Prices.Sale } {
        assert Prices.cents("pen") == 100
        assert Prices.currency() == "EUR"
    }
}
```

This is where logging, caching, retries and access checks go, without touching the code on either
side.

## Naming a set

A `bundle` gives several layers one name:

```blood
service Ids { fn next() -> u64; }
layer Ids.Zero: Ids { fn next() -> u64 { 0 } }

bundle TestWorld = { Ids.Zero, std.sys.Clock.Fixed, std.sys.MemFs }

fn stamp() -> str needs { Ids, std.sys.Clock } {
    "${Ids.next()} at ${std.sys.Clock.now()}"
}

test "a small world" {
    provide { TestWorld } { assert stamp() == "0 at 0" }
}
```

## Where provide may appear

`main` and tests may supply anything. An ordinary function may supply a layer of your own anywhere,
but one that reaches the system, such as `std.sys.SystemFs`, only if the function lists that service
in its `needs`. So a function without `needs` cannot open files in secret.

| Message | Meaning |
|---|---|
| `service_wiring` | A call needs a service that nothing here supplies |
| `missing_provider` | A layer in the `provide` needs a service that is not in it |
| `ambiguous_provider` | Two layers supply the same service |
| `layer_service_mismatch` | The layer implements a different service |
