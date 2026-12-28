---
title: SIMD
description: Work on many values with one instruction, and prove that the result is the same.
---

Processors can compare or add 32 bytes at once. The compiler uses this by itself for simple loops.
When it does not, you can write it yourself.

Start with the plain version. You need it for the end of the data, and for the test.

```blood
fn count_plain(bytes: [u8], wanted: u8) -> u64 {
    let count: u64 = 0
    for b in bytes { if b == wanted { count += 1 } }
    count
}

fn count(bytes: [u8], wanted: u8) -> u64 {
    let needle = std.simd.u8x32.splat(wanted) // 32 copies of it
    let count: u64 = 0
    let i: u64 = 0
    while i + 32 <= bytes.len() {
        let block = std.simd.u8x32.load_slice(bytes, i)
        let hits = (block == needle).bitmask() // one bit for each byte
        count += hits.popcount().to_u64()
        i += 32
    }
    count + count_plain(bytes[i..], wanted)
}

test "gives the same as the plain version" (seed: u64, mut random: std.Tape) {
    let bytes = random.bytes(200)
    let wanted = random.draw<u8>()
    assert count(bytes, wanted) == count_plain(bytes, wanted)
}
```

On the computer where these pages are checked, counting in 64 KiB took 6.9 microseconds with the plain
version, and 0.9 with this one.

## The pieces

`simd<u8, 32>` is a type: 32 values of `u8` side by side. The functions for it are in
`std.simd.u8x32`. Other shapes work alike, such as `std.simd.f32x4` or `std.simd.u8x16`.

| Write | Get |
|---|---|
| `std.simd.u8x32.splat(x)` | `x` in every lane |
| `std.simd.u8x32.load_slice(bytes, i)` | 32 values from position `i` |
| `v.store_slice(mut bytes, i)` | Puts them back |
| `a + b`, `a & b`, `a < b` | The operation, lane by lane |
| `m.any()`, `m.all()` | Whether some or all comparisons hold |
| `m.bitmask()` | One bit for each comparison |

`a + b` checks for overflow in every lane. Use `wrapping_add` or `sat_add` if it may.

`blood map --sig 'std.simd.u8x32.*'` lists the rest.

## Finding the first

The lowest bit that is set in the mask is the first match:

```blood
fn find(bytes: [u8], wanted: u8) -> Option<u64> {
    let needle = std.simd.u8x32.splat(wanted)
    let i: u64 = 0
    while i + 32 <= bytes.len() {
        let hits = (std.simd.u8x32.load_slice(bytes, i) == needle).bitmask()
        if hits != 0 { return .Some(i + hits.trailing_zeros().to_u64()) }
        i += 32
    }
    while i < bytes.len() {
        if bytes[i] == wanted { return .Some(i) }
        i += 1
    }
    .None
}

test "finds the first of two" {
    let text = "a line that is long enough for one block; and then; the end"
    assert find(text, ';') == .Some(40)
    assert find(text, '#') is .None
}
```

## Before you write your own

`std.slice`, `std.bytes` and `std.text` already do this for searching, comparing and checking text.
Look there first, and [measure](./profiling.md): a loop that spends its time waiting for memory does
not get faster.
