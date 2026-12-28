---
title: Benchmarks
description: Time a small piece of code reliably and compare it with an earlier version.
icon: graph
---

After this page you can time one function and see whether a change helped.

## Write one

A benchmark is a public function whose name starts with `bench_`. The loop runs as often as needed for a
steady result:

```blood title="digits.blood"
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
    let total: u64 = 0
    while b.step() {
        total = total.wrapping_add(digit_sum(1_234_567_890u64.black_box()))
    }
    total
}
```

- Prepare the input before the loop. Only what is inside is timed.
- Return something that depends on the work. Otherwise the compiler may remove the work.
- `black_box` hides a number from the compiler, so that it cannot calculate the answer in advance.

A benchmark takes nothing but the `Bencher`. It has no `needs` and no `fails`.

## Run it

```sh
blood bench                # all of them
blood bench -k digit       # those with "digit" in the name
```

They are built with optimization.

## Compare

```sh
blood bench --save before
# change the code
blood bench --compare before
```

Close other programs, keep a laptop on its charger, and change one thing at a time. If the difference is
smaller than what two equal runs show, it is not a difference. `--samples` takes more measurements.

A benchmark answers how fast one function is with one input. Whether your program gets faster is a
question for [the profiler](./profiling.md).
