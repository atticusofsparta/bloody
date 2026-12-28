---
title: Failures
description: The three things to do with a failure: make one, pass it on, or replace it with a value.
---

## Failing

An error is an ordinary struct or enum. `fails` in the signature names the ones that can come out,
and `fail` stops the function with one.

```blood
struct OutOfStock { sku: str, left: u64 }

fn reserve(sku: str, stock: u64, wanted: u64) -> u64 fails { OutOfStock } {
    if wanted > stock {
        fail OutOfStock { sku: sku.clone(), left: stock }
    }
    stock - wanted
}

test "takes from the stock" {
    assert reserve("pen", 5, 2)? == 3
}
```

The result type is still `u64`. Failing is a separate way out, not a wrapped value.

An enum groups related errors. If only one type in `fails` has the variant, a dot is enough.

```blood
enum SignupError { NameTaken, TooShort { minimum: u64 } }

fn check_name(name: str) fails { SignupError } {
    if name.len() < 3 { fail .TooShort(3) }
    if name == "admin" { fail .NameTaken }
}

test "accepts a good name" {
    check_name("grace")?
}
```

## Passing it on

`?` after a call says: if this fails, I fail too, with the same error. The signature must list it.

```blood
struct NotANumber { text: str }
struct Negative { }

fn read_number(text: str) -> i64 fails { NotANumber } {
    std.num.parse_i64(text) ?? { fail NotANumber { text: text.clone() } }
}

fn read_age(text: str) -> i64 fails { NotANumber, Negative } {
    let n = read_number(text)?
    if n < 0 { fail Negative { } }
    n
}

test "reads an age" {
    assert read_age("36")? == 36
    assert (read_age("-1") ?? 0) == 0
}
```

`read_age` lists its own error next to the one it passes on. Calling something that can fail, and
doing nothing about it, does not compile:

```blood fails=unhandled_failure
fn parse_port(text: str) -> u64 {
    std.num.parse_u64(text)? // [!code error]
}
```

## Using another value instead

`??` gives a value to use when the call fails, whatever the reason.

```blood
fn port(text: str) -> u64 {
    std.num.parse_u64(text) ?? 8080
}

test "falls back" {
    assert port("3000") == 3000
    assert port("abc") == 8080
}
```

The right side can also leave the function, with `return` or `fail`, as `read_number` does above.

`??` hides the reason. Use it when the reason does not matter.

## Deciding by error

`try { ... } catch { ... }` runs a block and handles what comes out of it.

```blood
struct OutOfStock { left: u64 }
struct UnknownItem { sku: str }

fn reserve(sku: str, wanted: u64) -> u64 fails { OutOfStock, UnknownItem } {
    if sku != "pen" { fail UnknownItem { sku: sku.clone() } }
    if wanted > 5 { fail OutOfStock { left: 5 } }
    5 - wanted
}

fn answer(sku: str, wanted: u64) -> str {
    try {
        let left = reserve(sku, wanted)?
        "reserved, $left left"
    } catch {
        OutOfStock { left } => "only $left left"
        UnknownItem { sku } => "no item called $sku"
    }
}

test "answers" {
    assert answer("pen", 2) == "reserved, 3 left"
    assert answer("pen", 9) == "only 5 left"
    assert answer("ink", 1) == "no item called ink"
}
```

Every error that can come out needs an arm, so adding one to `reserve` points you to each place that
must decide about it. To let the rest pass, end with `_ => ?`.

## Keeping the outcome

`try` before a call, without `catch`, turns the outcome into a value. When the call has one type of
error, that value is a `Result`. This is handy in tests.

```blood
struct Closed { until: u64 }

fn enter(hour: u64) -> str fails { Closed } {
    if hour < 9 { fail Closed { until: 9 } }
    "welcome"
}

test "closed in the morning" {
    let early = try enter(7)
    assert early is .Err(e) && e.until == 9
    assert (try enter(12)) is .Ok(_)
}
```

When it has several, a `Result` could not say which. Ask for an `Option` instead, which drops the
reason:

```blood
let number: Option<u64> = try std.num.parse_u64("12x")
assert number is .None
```

The other way around, `?` on a `Result` or `Option` value returns early with `.Err` or `.None`, in
a function that returns the same type:

```blood
fn first_number(words: Vec<str>) -> Option<u64> {
    let word = words.get_view(0)?
    let number: Option<u64> = try std.num.parse_u64(word)
    number
}

test "none in, none out" {
    assert first_number([]) is .None
    assert first_number(["7"]) == .Some(7)
}
```

## A failure or a trap

Failures are for things that happen in a correct program: a missing file, bad input, a full disk. A
*trap* is for a mistake in the program itself, such as an index past the end or arithmetic that
overflows. It stops the program and cannot be caught.

If a caller could reasonably do something about it, make it a failure.

## When it reaches the top

A failure that leaves `main` ends the program with exit status 1.

```blood
struct BadConfig { line: u64 }

fn load() fails { BadConfig } { fail BadConfig { line: 3 } }

pub fn main() fails { BadConfig } { load()? }
```

```console output
$ blood run
blood failure: { line: 3 }
```

That is fine for a script. A program for others should
[say it in words](./handling-errors.md#the-last-stop).
