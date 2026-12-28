---
title: Generics and traits
description: Write one function for many types, and describe what a type must be able to do.
---

## Generic functions and types

Names in angle brackets stand for types. The compiler works them out from the arguments.

```blood
fn or_first<T: std.Clone>(chosen: Option<T>, all: Vec<T>) -> T {
    match chosen {
        .Some(value) => value.clone()
        .None => all[0].clone()
    }
}

test "works for any type that can be cloned" {
    let sizes: Vec<str> = ["small", "large"]
    assert or_first(.None, sizes) == "small"
    let counts: Vec<u64> = [1, 2]
    assert or_first(.Some(3u64), counts) == 3
}
```

Types take them too:

```blood
struct Stack<T> { items: Vec<T> }

fn Stack.new<T>() -> Stack<T> { Stack { items: [] } }

fn Stack.push<T>(mut s: Stack<T>, move item: T) { s.items.push(item) }

fn Stack.top<T: std.Clone>(s: Stack<T>) -> Option<T> {
    if s.items.is_empty() { return .None }
    s.items.get_cloned(s.items.len() - 1)
}

test "a stack of numbers" {
    let s: Stack<u64> = Stack.new()
    s.push(3)
    s.push(8)
    assert s.top() == .Some(8)
}
```

`Stack.new()` has no argument that says what `T` is. The annotation on `s` does. You can also write
it at the call: `Stack.new<u64>()`.

A separate copy of the machine code is made for each set of types you use, as in Rust and C++, so a
generic call costs the same as an ordinary one.

## Asking for an ability

Inside a generic function you can do with a `T` only what you asked for. `T: std.Clone` above allows
`.clone()`. Without it, the function is refused where it is written, not where it is called:

```blood fails=trait_impl
fn describe<T>(value: T) -> str {
    "it is $value" // [!code error]
}
```

`T: std.Show` fixes it. Join several with `+`, as in `T: std.Ord + std.Show`.

| Trait | Allows |
|---|---|
| `std.Clone` | `x.clone()` |
| `std.Copy` | Using a value again after passing it on, like a number |
| `std.Eq` | `==` and `!=` |
| `std.Ord` | `<`, `>` and sorting |
| `std.Hash` | Being a key in a `Map` or `Set`, together with `Eq` |
| `std.Show` | `"$x"` |
| `std.Default` | `std.Default.default()`, a starting value |

```blood
fn largest<T: std.Ord>(items: [T]) -> Option<view T> {
    if items.len() == 0 { return .None }
    let best: u64 = 0
    for i in 1..items.len() {
        if items[i] > items[best] { best = i }
    }
    .Some(items[best])
}

test "finds the largest" {
    let sizes: Vec<u64> = [4, 9, 2]
    assert largest(sizes) is .Some(n) && n == 9
    let names: Vec<str> = ["Ada", "Grace", "Alan"]
    assert largest(names) is .Some(name) && name == "Grace"
}
```

`Option<view T>` lends the element instead of copying it. See [Views](../ownership/views.md).

## Your own traits

A trait lists functions that a type must have. `Self` is the type that implements it. A function
with a body is a default that a type may replace.

```blood
trait Priced {
    fn cents(item: Self) -> u64;
    fn is_free(item: Self) -> bool { item.cents() == 0 }
}

struct Book { price: u64 }
struct Leaflet { }

impl Priced for Book {
    fn cents(b: Self) -> u64 { b.price }
}

impl Priced for Leaflet {
    fn cents(l: Self) -> u64 { 0 }
}

fn total<T: Priced>(items: Vec<T>) -> u64 {
    let sum: u64 = 0
    for item in items { sum += item.cents() }
    sum
}

test "priced things" {
    let books: Vec<Book> = [Book { price: 900 }, Book { price: 1500 }]
    assert total(books) == 2400
    assert Leaflet {}.is_free()
    assert !Book { price: 900 }.is_free()
}
```

You can implement a trait when the trait or the type belongs to your package. To add someone else's
trait to someone else's type, wrap the type in a struct of your own.

## Lists of different types

A `Vec` holds one type, and a trait is not a type, so a list of "anything with this trait" is not
possible. When the kinds are known, which they usually are, use an enum.

```blood
struct Circle { radius: u64 }
struct Square { side: u64 }

enum Shape { Round(Circle), Boxy(Square) }

fn Shape.area(s: Shape) -> u64 {
    match s {
        .Round(c) => 3 * c.radius * c.radius
        .Boxy(q) => q.side * q.side
    }
}

test "adds up a mixed list" {
    let shapes: Vec<Shape> = [
        .Round(Circle { radius: 1 }),
        .Boxy(Square { side: 2 }),
    ]
    let sum: u64 = 0
    for s in shapes { sum += s.area() }
    assert sum == 7
}
```

When the choice is made once for a whole program, such as which database to use, that is a job for a
[service](../effects/services.md).

## Printing your own type

`"$x"` uses `std.Show`. [`@derive(Show)`](./derive.md) prints the fields. For your own form,
implement it: `show` adds the text to the end of the string it is given.

```blood
struct Money { cents: u64 }

impl std.Show for Money {
    fn show(m: Self, mut out: str) {
        out.push("$$${m.cents / 100}.")
        if m.cents % 100 < 10 { out.push("0") }
        out.push_u64(m.cents % 100)
    }
}

test "prints money" {
    assert "Total: ${Money { cents: 1205 }}" == r"Total: $12.05"
}
```

## Looping over your own type

A type that implements `std.Iter<T>` can go in a `for`.

```blood
struct Countdown { left: u64 }

impl std.Iter<u64> for Countdown {
    fn next(mut c: Self) -> Option<u64> {
        if c.left == 0 { return .None }
        c.left -= 1
        .Some(c.left + 1)
    }
}

test "counts down" {
    let seen: Vec<u64> = []
    for n in (Countdown { left: 3 }) { seen.push(n) }
    assert seen == [3, 2, 1]
}
```

Only `==` and the ordering operators can be given to your own types, through `Eq` and `Ord`. The
arithmetic operators work on built-in numbers only.
