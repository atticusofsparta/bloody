---
title: Profile a program
description: Find out where a program spends time and memory, and notice when it gets slower.
icon: zap
---

After this page you can find the slow part of a program and prove that a change made it faster.

Measure before you change anything. The slow part is often not where you expect it.

## Find where time goes

```sh
blood profile app.main -- typical-input
```

This builds a release version, runs it and shows which functions cost the most. What comes after `--` goes
to your program. Give it real work, long enough to matter.

| Add | To see |
| --- | --- |
| `--lines` | the lines inside those functions |
| `--callers parse` | who calls the functions with `parse` in their name |
| `--fn parse --asm` | the machine code of a function |
| `--folded out.txt` | a file that flame graph tools read |

## Find where memory goes

| Add | To see |
| --- | --- |
| `--alloc` | which functions allocate, and how much |
| `--heap-live` | what is still allocated when the program ends |

Many small allocations are often the reason for slow code. Look there first when no single function stands
out.

## Compare two versions

Keep a measurement under a name, change the code, and compare:

```sh
blood profile app.main --save before -- input.csv
blood profile app.main --compare before -- input.csv
```

The second command ends with status 2 when the program needs more instructions, allocations or copies than
before. These counts are nearly the same on each run, which time is not. That makes them good for
continuous integration.

To compare with another program, let Blood run both in turns:

```sh
blood profile app.main --against "grep -c error log.txt" --no-checksum -- log.txt
```

Without `--no-checksum` both must print the same.

## Measure inside a program

```blood
pub fn squares(count: u64) -> Vec<u64> {
    let items = Vec<u64>.with_capacity(count)
    for n in 0..count { items.push(n * n) }
    items
}

test "the list is allocated once" {
    let before = std.perf.heap_allocs()
    let items = squares(1000)
    assert std.perf.heap_allocs() - before == 1
    assert items.len() == 1000
}
```

`heap_allocs`, `heap_bytes` and `buffer_copies` count for the current thread. A test like this keeps a fast
function fast. For one function and small inputs, write a [benchmark](./benchmarks.md).

## Speed up Blood itself

If a `blood` command is slow, add `--self-profile` to see which stage takes the time.
