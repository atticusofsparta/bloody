---
title: Benchmarks
description: Time a small piece of code reliably and compare it with an earlier version.
icon: graph
---

To find out which part of a program is slow, [profile it](./profiling.md) first.

## Write one

A benchmark is a public function whose name starts with `bench_`. The loop runs as often as needed for a
steady result:

```blood title="digits.blood"
namespace digits

/// The digits of `n`, added up.
pub fn digit_sum(n: u64) -> u64 {
    let rest = n
    let sum: u64 = 0
    while rest > 0 {
        sum += rest % 10
        rest /= 10
    }
    sum
}

pub fn bench_digit_sum(mut b: std.perf.Bencher) -> u64 {
    let sum: u64 = 0
    while b.step() { sum = digit_sum(1_234_567_890u64.black_box()) }
    sum
}
```

- Prepare the input before the loop. Only what is inside is timed.
- `black_box` hides a number from the compiler, so that it cannot calculate the answer in advance.
- Return the result of the work, not a running total. It must be the same however often the loop ran,
  because Blood compares it with the earlier version.

A benchmark takes nothing but the `Bencher`. It has no `needs` and no `fails`.

## Run it

```console
$ blood bench
name                    median ns/iter  p95 ns/iter  peak RSS
-------------------------------------------------------------
digits.bench_digit_sum            7.71        13.78  1.08 GiB
bench: 1 benchmark (-O3)
```

Half of the runs were faster than the median, and 95 of 100 were faster than `p95`. `-k digit` runs only
the benchmarks with that text in their name.

## Compare two versions

Save a result, change the code, and compare:

```sh
blood bench --hw --save before
blood bench --hw --compare before
```

`--hw` counts instructions as well, where the processor allows it. Time changes from run to run, and the
number of instructions hardly does. This is what a slower version looks like:

```console
$ blood bench --hw --compare before
name                    median ns/iter  p95 ns/iter  peak RSS  instr/iter  cyc/iter
-----------------------------------------------------------------------------------
digits.bench_digit_sum           15.49        18.61  1.02 GiB       250.0     83.90
bench: 1 benchmark (-O3)
ALERT: BENCH_REGRESSION digits.bench_digit_sum +89.39% insts
```

The status is 2 when a benchmark needs over 3% more instructions, or more memory or copies, and 1 when it
returns something else than before.

Without `--hw`, close other programs, keep a laptop on its charger, and run each version twice. If the
difference is smaller than what two equal runs show, it is not a difference.

A benchmark answers how fast one function is with one input. Whether your program gets faster is a
question for [the profiler](./profiling.md).
