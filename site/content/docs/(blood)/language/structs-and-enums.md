---
title: Structs and enums
description: Model data with structs for things that belong together and enums for things that are one of several.
---

## Structs

```blood
struct Order {
    id: u64
    customer: str
    paid: bool = false
}

test "an order starts unpaid" {
    let order = Order { id: 7, customer: "Ada" }
    assert order.customer == "Ada"
    assert !order.paid
}
```

A field with a default can be left out. Separate fields with a new line or a comma.

When a local variable has the name of a field, write the name once. `..other` takes the remaining
fields from another value of the same type.

```blood cont
test "changes one field" {
    let id: u64 = 8
    let order = Order { id, customer: "Grace" }
    let settled = Order { paid: true, ..order }
    assert settled.paid && settled.id == 8
}
```

Fields can be assigned directly:

```blood cont
test "marks an order paid" {
    let order = Order { id: 9, customer: "Alan" }
    order.paid = true
    assert order.paid
}
```

## Enums

An enum is a value that is exactly one of its variants. A variant can carry data.

```blood
enum Payment {
    Cash
    Card { last_four: str }
    Transfer { bank: str, reference: u64 }
}

fn Payment.label(p: Payment) -> str {
    match p {
        .Cash => "cash"
        .Card(last_four) => "card ending $last_four"
        .Transfer { bank, .. } => "transfer from $bank"
    }
}

test "labels" {
    let cash: Payment = .Cash
    assert cash.label() == "cash"
    assert Payment.Card("4242").label() == "card ending 4242"
    let wire = Payment.Transfer { bank: "Union", reference: 12 }
    assert wire.label() == "transfer from Union"
}
```

How to write a variant depends on what it holds:

| Variant | Make one | Match it |
|---|---|---|
| Nothing | `.Cash` | `.Cash` |
| One field | `.Card("4242")` | `.Card(last_four)` |
| Several named fields | `.Transfer { bank: "Union", reference: 12 }` | `.Transfer { bank, .. }` |
| Fields without names, as in `Point(u64, u64)` | `.Point(3, 4)` | `.Point(x, y)` |

The leading dot stands for the enum's name. Use it where the type is already known, such as a
parameter or an annotated `let`. Anywhere else, write the name: `Payment.Cash`.

A variant without either is not found:

```blood fails=unbound_name
enum Light { Red, Green }

fn start() -> Light {
    Red // [!code error]
}
```

## Option and Result

Blood has no null. A value that may be missing is an `Option<T>`, an enum from the standard
library with two variants, `.Some(value)` and `.None`. A `Result<T, E>` is `.Ok(value)` or
`.Err(error)`.

```blood
struct User { name: str, nickname: Option<str> }

fn shown_name(u: User) -> str {
    match u.nickname {
        .Some(nickname) => nickname.clone()
        .None => u.name.clone()
    }
}

test "prefers the nickname" {
    let user = User { name: "Margaret", nickname: .Some("Peggy") }
    assert shown_name(user) == "Peggy"
    assert shown_name(User { name: "Ada", nickname: .None }) == "Ada"
}
```

Functions that can fail usually say so with [`fails`](../effects/failures.md) and return the plain
value, so you will meet `Option` far more often than `Result`.

## Comparing and printing

A new type starts without `==`, ordering or a printed form. Ask for the ones you need with
[`@derive`](./derive.md).

```blood
@derive(Eq, Show)
struct Point { x: i64, y: i64 }

test "compares and prints" {
    assert Point { x: 1, y: 2 } == Point { x: 1, y: 2 }
    let p = Point { x: 1, y: 2 }
    assert "$p" == "Point { x: 1, y: 2 }"
}
```

Copying needs nothing: every ordinary value has [`.clone()`](../ownership/cloning.md).

## Types that contain themselves

A struct has a fixed size, so it cannot hold itself directly. Put a `Vec` or a `Box` in between. An
enum can refer to itself as it is.

```blood
struct Folder { name: str, folders: Vec<Folder> }

fn Folder.count(f: Folder) -> u64 {
    let n: u64 = 1
    for inner in f.folders { n += inner.count() }
    n
}

enum Expr {
    Number { value: i64 }
    Add { left: Expr, right: Expr }
}

fn Expr.eval(e: Expr) -> i64 {
    match e {
        .Number(value) => value
        .Add { left, right } => left.eval() + right.eval()
    }
}

test "walks both" {
    let images = Folder { name: "img", folders: [] }
    let docs = Folder { name: "docs", folders: [images] }
    assert docs.count() == 2
    assert Expr.Add { left: .Number(2), right: .Number(3) }.eval() == 5
}
```
