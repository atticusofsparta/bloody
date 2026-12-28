---
title: Matching
description: Take enums, options and tuples apart with match, is and let else.
---

## match

`match` picks the first arm whose pattern fits. It is an expression, so every arm gives a value of
the same type.

```blood
enum Shape {
    Circle { radius: u64 }
    Rect { width: u64, height: u64 }
    Empty
}

fn area(s: Shape) -> u64 {
    match s {
        .Circle(radius) => 3 * radius * radius
        .Rect { width, height } => width * height
        .Empty => 0
    }
}

test "areas" {
    assert area(.Rect { width: 2, height: 5 }) == 10
    assert area(.Empty) == 0
}
```

Every case must be covered. Leave one out and the compiler names it, which is how you find every
place to change after adding a variant.

```blood fails=non_exhaustive_match
enum Light { Red, Amber, Green }

fn may_go(light: Light) -> bool {
    match light { // [!code error]
        .Red => false
        .Green => true
    }
}
```

`_` covers whatever is left. It also covers variants you add later, so prefer naming them.

## What a pattern can be

| Pattern | Fits |
|---|---|
| `.Circle(r)` | That variant, and names its field `r` |
| `.Rect { width, .. }` | That variant, names one field and skips the rest |
| `.Red \| .Amber` | Either one |
| `0`, `"yes"`, `true` | That value |
| `(a, b)` | A tuple, taken apart |
| `other` | Anything, and names it |
| `_` | Anything |

An arm can add a condition with `if`. The next arm is tried when it does not hold.

```blood
fn describe(n: Option<i64>) -> str {
    match n {
        .None => "nothing"
        .Some(0) => "zero"
        .Some(v) if v < 0 => "below zero"
        .Some(_) => "above zero"
    }
}

test "describes" {
    assert describe(.Some(0)) == "zero"
    assert describe(.Some(-3)) == "below zero"
    assert describe(.None) == "nothing"
}
```

The condition can only read: it cannot assign, move or call something that needs the outside world.
Use one for ranges as well, such as `n if n < 10`, and for what is inside a list. Neither has a
pattern of its own.

## Asking about one case

`is` tests a pattern and gives a `bool`. In an `if`, the names it finds are ready to use in the
branch, and in the rest of the condition after `&&`.

```blood
fn price_after(coupon: Option<u64>, price: u64) -> u64 {
    if coupon is .Some(off) && off < price {
        price - off
    } else {
        price
    }
}

test "uses the coupon" {
    assert price_after(.Some(30), 100) == 70
    assert price_after(.None, 100) == 100
}
```

It works anywhere a `bool` does:

```blood
@derive(Copy)
enum Key { Left, Right, Up, Down }

fn is_vertical(k: Key) -> bool { k is .Up | .Down }

test "vertical keys" {
    assert is_vertical(.Up)
    assert !is_vertical(.Left)
}
```

## Continuing only when it fits

`let ... else` names what a pattern found for the rest of the function. The `else` block must leave:
with `return`, `break`, `continue` or `fail`.

```blood
fn initials(first: Option<str>, last: Option<str>) -> str {
    let .Some(a) = first else { return "?" }
    let .Some(b) = last else { return "?" }
    "${a[0..1]}${b[0..1]}"
}

test "two letters or a question mark" {
    assert initials(.Some("Ada"), .Some("Lovelace")) == "AL"
    assert initials(.Some("Plato"), .None) == "?"
}
```

## A value for when there is none

`??` gives the value inside an `Option`, or the one on its right.

```blood
let chosen: Option<u64> = .None
assert (chosen ?? 25) == 25
```

It does the same for a call that can [fail](../effects/failures.md).
