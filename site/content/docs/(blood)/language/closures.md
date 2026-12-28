---
title: Closures and function values
description: Pass behavior to a function with a closure, and keep behavior in a field with a function pointer.
---

## Closures

A closure is a small function written where it is used. Write its parameters, `=>` and a body
between braces.

```blood
let scores: Vec<u64> = [70, 95, 80]
assert scores.any({ s => s > 90 })
assert scores.map({ s => s / 10 }) == [7, 9, 8]
```

When the closure is the last argument, it can follow the call without parentheses around it:

```blood
let scores: Vec<u64> = [70, 95, 80]
scores.sort_by { a, b => b.cmp(a) }
assert scores == [95, 80, 70]

scores.retain { s => s >= 80 }
assert scores == [95, 80]
```

Inside the header of an `if`, `while`, `for` or `match`, keep the parentheses. Otherwise the brace
would look like the start of the block.

```blood fails=syntax_error
let scores: Vec<u64> = [70, 95]
if scores.any { s => s > 90 } { // [!code error]
    scores.clear()
}
```

A closure can read and change the variables around it:

```blood
let scores: Vec<u64> = [70, 95, 80]
let passed: u64 = 0
scores.for_each { s => if s >= 80 { passed += 1 } }
assert passed == 2
```

## Writing a function that takes one

The type of a closure is `A -> B`. Use parentheses for none or several parameters: `() -> B`,
`(A, B) -> C`.

```blood
fn count_where(numbers: [u64], keep: u64 -> bool) -> u64 {
    let n: u64 = 0
    for x in numbers { if keep(x) { n += 1 } }
    n
}

fn repeat(times: u64, action: () -> ()) {
    for i in 0..times { action() }
}

test "calls what it is given" {
    assert count_where([1, 2, 3, 4], { x => x > 2 }) == 2

    let total: u64 = 0
    repeat(3) { => total += 5 }
    assert total == 15
}
```

A closure without parameters starts with `=>`, so it is not mistaken for an ordinary block. After a
call with parentheses you may leave the arrow out when nothing is passed: `retry() { refresh() }`.

An ordinary function can be passed by its name:

```blood cont
fn is_odd(n: u64) -> bool { n % 2 == 1 }

test "passes a function" {
    assert count_where([1, 2, 3], is_odd) == 2
}
```

## A closure cannot be kept

This is the main difference from other languages. A closure that uses variables around it exists
only for the call it is written in. It cannot be stored in a variable or a field, or returned.

```blood fails=closure
let limit: u64 = 90
let is_high = { s => s > limit } // [!code error]
```

In return, a closure never keeps something alive by surprise. Write the closure at the call, or write
a function.

## Function pointers

To keep behavior in a field or a list, use the type `fn(A) -> B`. It holds an ordinary function, or
a closure that uses nothing around it.

```blood
struct Rule { name: str, broken_by: fn(str) -> bool }

fn too_short(password: str) -> bool { password.len() < 8 }

fn broken(rules: Vec<Rule>, password: str) -> Vec<str> {
    let names: Vec<str> = []
    for rule in rules {
        let broken_by = rule.broken_by // [!code highlight]
        if broken_by(password) { names.push(rule.name.clone()) }
    }
    names
}

test "lists broken rules" {
    let rules: Vec<Rule> = [
        Rule { name: "length", broken_by: too_short },
        Rule { name: "spaces", broken_by: { p => p.contains(" ") } },
    ]
    assert broken(rules, "open sesame") == ["spaces"]
    assert broken(rules, "abc") == ["length"]
}
```

Take the function out of the field before you call it. `rule.broken_by(password)` would look for a
method of that name.

When the behavior needs data of its own, keep the data in the struct and pass it as an argument, or
use an [enum](./structs-and-enums.md) with one variant per behavior.

## Closures that can fail

A function can pass on whatever its closure fails with. `fails E` on the closure's type gives that
set a name, and `fails E` on the function repeats it.

```blood
struct TooLong { name: str }

fn each(names: Vec<str>, check: str -> () fails E) fails E {
    for name in names { check(name)? }
}

fn check_names(names: Vec<str>) fails { TooLong } {
    each(names) { name =>
        if name.len() > 5 { fail TooLong { name: name.clone() } }
    }?
}

test "stops at the first long name" {
    let result = try check_names(["Ada", "Margaret", "Grace"])
    assert result is .Err(e) && e.name == "Margaret"
}
```

[Failures](../effects/failures.md) covers `fail`, `?` and `try`.
