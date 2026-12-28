---
title: Arithmetic
description: Choose what happens when a number does not fit, for one operation or a whole function.
---

Integer arithmetic is checked, also in release builds. A result that does not fit its type stops the
program with `integer_overflow`. That turns a wrong answer into a clear error, and costs little.

## One operation

| Method | When the result does not fit |
|---|---|
| `a + b` | Stops the program |
| `a.checked_add(b)` | Fails with `Overflow`, for `?` and `??` |
| `a.saturating_add(b)` | Gives the largest number of the type |
| `a.wrapping_add(b)` | Starts again from the smallest |

`sub` and `mul` have the same forms.

```blood
let volume: u8 = 250
assert volume.saturating_add(10) == 255
assert volume.wrapping_add(10) == 4
assert (volume.checked_add(10) ?? 0) == 0

let items: u64 = 2
assert items.saturating_sub(5) == 0
```

Going below zero with a `u64` is the overflow you will meet most. When a difference may be negative,
compare first, use `saturating_sub`, or compute in `i64`.

## A whole function

Hashes, checksums and random numbers wrap on purpose. `@overflow(wrap)` says so for everything written
in the function, though not for what it calls.

```blood
/// The FNV-1a hash.
@overflow(wrap)
fn hash(bytes: [u8]) -> u32 {
    let h: u32 = 2166136261
    for b in bytes { h = (h ^ b.to_u32()) * 16777619 }
    h
}

test "a known value" {
    assert hash("a") == 0xe40c292c
}
```

## Division

Dividing by zero stops the program with `division_by_zero`. `checked_div` fails with `DivByZero`
instead.

`/` rounds toward zero, and `%` has the sign of the left side. `div_floor` and `rem_floor` round down,
which is what you want for positions on a grid or days in a calendar.

```blood
let day: i64 = -7
assert day / 2 == -3 && day % 2 == -1
assert day.div_floor(2) == -4 && day.rem_floor(2) == 1
```

## Shifts and bits

Shifting by the width of the type or more stops the program with `shift_out_of_bounds`. In a function
with `@overflow(wrap)`, only the low bits of the distance count.

```blood
let flags: u8 = 0b1010_0000
assert flags >> 5 == 0b101
assert flags & 0x80 != 0
assert flags.popcount() == 2
```

## Converting

`to_u8()` and the like keep the low bits and never stop. If the number comes from outside, look
before you convert:

```blood
struct TooLarge { value: u64 }

fn port(value: u64) -> u16 fails { TooLarge } {
    if value > 65535 { fail TooLarge { value } }
    value.to_u16()
}

test "refuses what does not fit" {
    assert port(8080)? == 8080
    let result = try port(70000)
    assert result is .Err(_)
}
```

[Values and types](../language/values.md#converting-numbers) has the rules for every kind of number.

## Fractions

`f32` and `f64` never stop. Dividing by zero gives infinity, and results are rounded.

```blood
let tenth: f64 = 0.1
assert tenth + 0.2 != 0.3
assert 1.0f64 / 0.0 == std.f64.INFINITY
```

Count money in whole cents, with an integer.
