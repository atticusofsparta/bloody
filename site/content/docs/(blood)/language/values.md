---
title: Values and types
description: Declare values, pick a number type, convert between them, and know what happens when a number does not fit.
---

## Declaring values

`let` declares a value. You can change it later; there is no separate keyword for that.

```blood
let count: u64 = 1
count += 2
assert count == 3

let name = "Ada"
assert name.len() == 3
```

The type after the colon is optional when Blood can work it out from the value or from the first
use. A bare number needs one or the other, because a number alone does not say how wide it is.

```blood fails=untyped_literal
let limit = 25 // [!code error]
```

Give the binding a type, or put the type after the number:

```blood
let limit: u64 = 25
let port = 8080u16
let ratio = 0.5f64
```

A name can be declared again. The new one hides the old one from that line on, and may have
another type.

```blood
let input = " 42 "
let input = input.trim()
assert input == "42"
```

## The built-in types

| Type | Holds |
|---|---|
| `u8` `u16` `u32` `u64` | Whole numbers from zero up |
| `i8` `i16` `i32` `i64` | Whole numbers with a sign |
| `f32` `f64` | Floating point numbers |
| `bool` | `true` or `false` |
| `str` | [UTF-8 text](./strings.md) |
| `(A, B)` | A tuple: a few values together |
| `[T; N]` | An array of exactly `N` values |
| `[T]` | A slice: a borrowed run of values owned by something else |
| `()` | Nothing. What a function without a result returns |

Lengths and indexes are `u64`. There is no pointer-sized integer.

`Vec<T>`, `Map<K, V>`, `Option<T>` and `Result<T, E>` come from the standard library and need no
import. [Collections](./collections.md) and [Matching](./matching.md) cover them.

```blood
let million: u64 = 1_000_000
let mask: u8 = 0b1010
let color: u32 = 0xff3b41
let newline: u8 = '\n'
assert newline == 10

let point: (i64, i64) = (3, -4)
assert point.0 == 3 && point.1 == -4

let row: [u8; 4] = [0; 4]
assert row.len() == 4
```

A character in single quotes is a number: its ASCII code, in whatever integer type the place
around it asks for.

## Converting numbers

Blood never changes the type of a number in arithmetic for you.

```blood fails=type_mismatch
let small: u32 = 1
let large: u64 = 2
let sum = small + large // [!code error]
```

Every number type has `to_u8()`, `to_i64()`, `to_f64()` and so on. There is no `as`.

```blood
let small: u32 = 1
let large: u64 = 2
assert small.to_u64() + large == 3
```

Comparing is the exception. Two unsigned numbers of different widths compare without a conversion.

```blood
let small: u32 = 1
let large: u64 = 2
assert small < large
```

Conversions never fail, so know what they do with a value that does not fit:

- **Integer to a narrower integer** keeps the low bits.
- **Float to integer** drops the fraction and stops at the nearest end of the range. A NaN gives `0`.

```blood
let n: u64 = 300
assert n.to_u8() == 44

let f = 3.99f64
assert f.to_u64() == 3
assert (-1.0f64).to_u64() == 0
```

## Overflow stops the program

`+`, `-` and `*` are checked in every build, release builds included. A result that does not fit
is a *trap*: the program stops and says where.

```blood traps=integer_overflow
pub fn main() {
    let level: u8 = 255
    level += 1 // [!code error]
}
```

```console output
$ blood run
blood trap: integer_overflow in ex:ex.main at main.blood:5
...
```

When overflow is something you expect, say what you want instead:

```blood
let level: u8 = 255
assert level.wrapping_add(1) == 0
assert (level.checked_add(1) ?? 255) == 255
```

`checked_add` *fails* when the result does not fit, and `??` gives the value to use in that case.
[Failures](../effects/failures.md) explains both. [Arithmetic](../performance/arithmetic.md) covers
wrapping a whole function.

`/` on integers drops the fraction, and dividing by zero is a trap.

## Types with a rule

`where` makes a type of the values that pass a test.

```blood
type Percent = u64 where self <= 100

fn half(p: Percent) -> u64 { p / 2 }

test "a literal is checked when it compiles" {
    assert half(80) == 40
}
```

The compiler refuses a literal that breaks the rule. For a value it cannot know, you choose how to
test it:

```blood cont
fn read_percent(n: u64) -> u64 {
    if n <= 100 { return half(n) }
    0
}

test "three ways to make one" {
    let n: u64 = 60
    assert half(Percent(n)) == 30
    assert Percent.check(250) is .None
    assert read_percent(250) == 0
}
```

`Percent(n)` traps when the rule does not hold, `Percent.check(n)` gives an `Option`, and inside
`if n <= 100` the compiler already knows, so `n` is accepted as it is.
