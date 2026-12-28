---
title: Functions
description: Write functions, say how each one uses its arguments, and turn functions into methods.
---

## Declaring a function

```blood
/// The price in cents after a discount.
fn discounted(cents: u64, percent: u64) -> u64 {
    cents - cents * percent / 100
}

test "takes ten percent off" {
    assert discounted(2000, 10) == 1800
}
```

The last expression in the body is the result; you do not write `return` for it. A function with no
`->` returns `()`, which means nothing.

`///` above a definition documents it. Editors and `blood show` print it. `//` is an ordinary
comment. There are no `/* */` comments.

The order of definitions does not matter, and functions may call each other in any order. A
function cannot be declared inside another one.

## Returning early

```blood
fn first_even(numbers: Vec<u64>) -> Option<u64> {
    for n in numbers {
        if n % 2 == 0 { return .Some(n) }
    }
    .None
}

test "stops at the first one" {
    assert first_even([3, 8, 10]) == .Some(8)
}
```

## How a function uses its arguments

A parameter says what the function may do with the caller's value. This is the part of a Blood
signature to read first.

| You write | The function may | The caller writes |
|---|---|---|
| `x: T` | Read it | `f(x)` |
| `mut x: T` | Read and change it | `f(mut x)` |
| `move x: T` | Keep it. The caller can no longer use it | `f(move x)`, or `f(x)` |

```blood
fn total(prices: Vec<u64>) -> u64 {
    let sum: u64 = 0
    for p in prices { sum += p }
    sum
}

fn add_tax(mut prices: Vec<u64>) {
    prices.push(total(prices) / 10)
}

test "reads, then changes" {
    let prices: Vec<u64> = [100, 200]
    assert total(prices) == 300
    add_tax(mut prices)
    assert prices == [100, 200, 30]
}
```

Reading is the default, and nothing is copied. A function that tries to write to a parameter it only
reads is refused:

```blood fails=cannot_mutate_immutable_borrow
fn add_one(n: u64) {
    n += 1 // [!code error]
}
```

[Ownership](../ownership/index.md) explains the rules behind the table.

## Default values

A parameter can have a default. Arguments are given in order, so only the last ones can be left out.

```blood
fn greet(name: str, greeting: str = "Hello") -> str {
    "$greeting, $name"
}

test "greets" {
    assert greet("Ada") == "Hello, Ada"
    assert greet("Ada", "Welcome") == "Welcome, Ada"
}
```

For options you want to name at the call, end the parameters with a struct whose fields have
defaults. The call then takes `field: value` pairs.

```blood
struct PageOptions { size: u64 = 25, from: u64 = 0 }

fn page(numbers: Vec<u64>, options: PageOptions = PageOptions {}) -> Vec<u64> {
    let end = std.num.min(options.from + options.size, numbers.len())
    numbers.slice(options.from, end)
}

test "options by name" {
    let numbers: Vec<u64> = [1, 2, 3, 4]
    assert page(numbers, size: 2) == [1, 2]
    assert page(numbers, size: 2, from: 1) == [2, 3]
}
```

## Methods

A function named `Type.name` belongs to that type. If its first parameter is the type itself, you
can call it with a dot.

```blood
struct Basket { prices: Vec<u64> }

fn Basket.new() -> Basket { Basket { prices: [] } }

fn Basket.total(b: Basket) -> u64 {
    let sum: u64 = 0
    for p in b.prices { sum += p }
    sum
}

fn Basket.add(mut b: Basket, price: u64) { b.prices.push(price) }

test "a basket adds up" {
    let basket = Basket.new()
    basket.add(250)
    basket.add(100)
    assert basket.total() == 350
}
```

A dot call supplies `mut` for the value before the dot, so it is `basket.add(250)`, not
`(mut basket).add(250)`.

There are no classes. The first parameter has whatever name you give it, except `self`, which is a
reserved word.

## Conditions on calls

`requires` states what a caller must respect, and `ensures` what the function promises. Both are
checked while the program runs.

```blood
fn average(sum: u64, count: u64) -> u64
    requires count > 0
    ensures { result => result <= sum }
{
    sum / count
}

test "averages" {
    assert average(10, 4) == 2
}
```

A caller that breaks the condition stops the program with `requires_violation`, which names the
caller, not the function.

What a function needs from the outside world and how it can fail are also part of its signature.
Those are [effects](../effects/index.md).
