---
title: Making it fast
description: What costs time in Blood, and how to fix the usual causes before reaching for special tools.
---

Blood programs are quick without effort: values lie next to each other in memory, generic code is
compiled for each type, and nothing pauses to collect garbage. When one is slow, it is nearly always
for one of the reasons below.

## Build it for speed

`blood run` and `blood test` build quickly and run slowly. Before you judge the speed, use:

```sh
blood run --release
blood build --release -o app
```

Checks for overflow and for indexes stay on in both.

## Copies you did not mean

Reading a list with `v.get(i)?`, `v.filter { ... }` or `m.lookup(k)` gives you a copy.
[Cloning](../ownership/cloning.md#calls-that-copy-for-you) lists these calls and what to use in their
place. In a loop that runs a million times, this is the first thing to look for.

## Memory that is asked for again and again

A list that grows moves to a larger place several times. If you know the size, say so:

```blood
let squares = Vec.with_capacity<u64>(1000)
for i in 0..1000u64 { squares.push(i * i) }
assert squares.len() == 1000
```

Keep a list that is filled again and again. `clear` keeps its memory:

```blood
let row: Vec<u64> = []
let widest: u64 = 0
for line in ["1 2 3", "4 5"] {
    row.clear() // [!code highlight]
    for word in line.split(" ") { row.push(std.num.parse_u64(word) ?? 0) }
    if row.len() > widest { widest = row.len() }
}
assert widest == 3
```

You can measure it. `std.perf.heap_allocs()` counts how often this thread asked for memory:

```blood
let items: Vec<u64> = []
let before = std.perf.heap_allocs()
for i in 0..100u64 { items.push(i) }
assert std.perf.heap_allocs() > before

items.clear()
let again = std.perf.heap_allocs()
for i in 0..100u64 { items.push(i) }
assert std.perf.heap_allocs() == again
```

Text up to 23 bytes is stored in the `str` itself and asks for nothing.

## Work done in the wrong shape

| Slow | Quicker |
|---|---|
| Searching a list inside a loop | Put the list in a `Set` or `Map` once |
| `v.remove(0)` in a loop, which moves all the others every time | `std.VecDeque`, or reverse and `pop` |
| Sorting after every insertion | Sort once at the end |
| Building output with many small texts | Push into one `str` or `std.bytes.Bytes` |
| `s.byte(i)` for every position | `let bytes: [u8] = s` once, then `bytes[i]` |

## When that is not enough

1. [Measure](./profiling.md). The slow part is rarely where you think.
2. [Use every core](../concurrency/parallel.md), when the work splits.
3. [Handle many values at once](./simd.md) with SIMD.
4. [Set a budget](./budgets.md), so that it stays fast.
