---
title: Profile a program
description: Find out where a program spends time and memory, and notice when it gets slower.
icon: zap
---

After this page you can find the slow part of a program and prove that a change made it faster.

Measure before you change anything. The slow part is often not where you expect it. [Measuring](../performance/profiling.md)
is a shorter introduction, with an example that you can copy.

## Find where time goes

```console
$ blood profile words.main --sample
profile words.main  cpu=zen4-kvm  mode=hybrid  def=ae370b7e  std=default (ok)
run (med of 6 +1w): wall 1060.60ms  rss 38.1MiB  text 108.2KiB  stripped 126.3KiB  load 5.50/16
pmu: insns 12.150B  cycles 4.595B  ipc 2.64  br-miss 3.42M  l1d 170.21M  dtlb 278.5K  llc n/a
stalls & mem: fe 0.1%  be 34.9%  stlf 121.54M  allocs 955  buf-copies 0  regime=COMPUTE_BOUND
...
HOT FUNCTIONS (sigprof @ 10000Hz, 106/106 mapped)
  37.7% (37.7%)  words.main (words.blood)
  23.6% (23.6%)  std.str_eq (std/num.blood)
  18.9% (18.9%)  std.Map.put_slow (std/map/ops.blood)
  11.3% (11.3%)  std.text.split (std/text/split.blood)
  5.7% (5.7%)  drop<Buf_Str>
...
```

This builds a release version, runs it seven times and shows which functions cost the most. Here a program
that counts words spends most of its time on its map: it compares keys and puts entries in. Small functions
are often built into the one that calls them, so their time shows up there.

Give the program real work that takes at least a second. What comes after `--` goes to your program.

:::note
`--sample` needs `perf` on Linux. Without `--sample`, you still get the time, the memory, the number of
instructions and a list of possible weak spots in the machine code.
:::

| Add | To see |
| --- | --- |
| `--sample --lines` | the lines inside those functions |
| `--callers split` | who calls the functions with `split` in their name |
| `--fn std.text.split --asm` | the machine code of a function |
| `--sample --folded out.txt` | a file that flame graph tools read |

## Find where memory goes

`--alloc` lists the places that allocate, largest first:

```console
$ blood profile words.main --alloc
...
ALLOC: allocs 56  bytes 39.2MiB (734582.7 B/alloc)  buf-copies 0  runtime-sites=13  static-relocs=15
...
```

Many small allocations are often the reason for slow code. Look there first when no single function stands
out.

`--heap-live` shows what is still allocated when the program ends, and the most it held at any time:

```console
$ blood profile words.main --heap-live
...
HEAP LIVE (at exit): count 0  bytes 0B  peak 31.1MiB
```

## Compare two versions

Keep a measurement under a name, change the code, and compare:

```console
$ blood profile words.main --save before
...
SAVED: .blood/profile/before.jsonl
$ blood profile words.main --compare before
...
COMPARE (before): SLOWER — insns regressed
  pmu: insns +52.31%  cycles +64.80%  ipc -0.22  br-miss +6.04%
  run: wall +57.69% [1.19..1.82] mad=12.0% (+570.75ms)  size +323B  allocs +0  ck=verified
```

The status is 2 when the program needs more instructions, allocations or copies than before. These counts
are nearly the same on each run, which time is not. That makes them good for
[continuous integration](./continuous-integration.md).

The program must print its result, the same one in both versions. Blood reads it to know that both did the
same work. Without any output, there is no verdict.

To compare with another program, let Blood run both in turns. This is the same program, built with
`--dev`:

```console
$ blood profile words.main --against ./words-dev
...
DUEL (--against ./words-dev, 6x ABBA, wins 6-0, ck=verified): FASTER 8.13x [5.24..10.51] (rival/blood, 95% CI)
...
```

If the two print different things on purpose, add `--no-checksum`.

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
