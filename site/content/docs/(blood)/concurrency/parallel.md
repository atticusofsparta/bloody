---
title: Using every core
description: Spread a computation over the processor's cores, with the results in order.
---

## Every item of a list

`par_map` calls a function for each item, on several cores, and keeps the order.

```blood
fn letters(word: str) -> u64 {
    let count: u64 = 0
    for c in word.chars() { count += 1 }
    count
}

test "counts in parallel" {
    provide { std.tasks.PoolTasks } {
        let words: Vec<str> = ["to", "be", "or", "nothing"]
        assert std.tasks.par_map(words) { w => letters(w) } == [2, 2, 2, 7]
    }
}
```

| Function | Use it when |
|---|---|
| `par_map(items) { x => ... }` | You want a result for each item |
| `par_for(items) { x => ... }` | You only want something done |
| `par_map_dynamic(items, 8) { x => ... }` | Some items take much longer than others. Cores that are done take the next 8 |
| `par_for_chunks_mut(mut items, 1024) { i, mut part => ... }` | You change the list in place |

## Changing a list in place

Each core gets its own stretch of the list, so no two touch the same element.

```blood
fn brighten(mut pixels: Vec<u8>) needs { std.tasks.Tasks } {
    std.tasks.par_for_chunks_mut(mut pixels, 4096) { _, mut part =>
        for i in 0..part.len() { part[i] = part[i].saturating_add(40) }
    }
}

test "brightens every pixel" {
    provide { std.tasks.PoolTasks } {
        let pixels: Vec<u8> = [0, 100, 250]
        brighten(mut pixels)
        assert pixels == [40, 140, 255]
    }
}
```

## Is it worth it?

Handing work to other cores takes time too. This is about what a list of 100 items took in a release
build, on a computer with 16 threads that was also busy with other work:

| Work for each item | `map` | `par_map` |
|---|---|---|
| 1 ns | 0.07 µs | 5 µs |
| 0.8 µs | 84 µs | 200 µs |
| 22 µs | 2,150 µs | 400 µs |

Short work is quicker on one core. `par_map` pays off once the whole list takes milliseconds. Where
the line is depends on the computer, so [measure](../performance/profiling.md) your own case.

Measure with [`blood bench`](../performance/profiling.md) before and after. More cores do not help
when the time goes into waiting for memory or for a lock.

`std.tasks.Tasks.width()` tells how many tasks run at once. The variable `BLOOD_THREADS` sets it.
