---
title: Measuring
description: Compare two ways of doing something, and find what a program spends its time and memory on.
---

## Compare two functions

A benchmark is a public function whose name starts with `bench_`. The loop runs as often as needed to
get a steady number.

```blood title="main.blood"
namespace lists

pub fn bench_push(mut b: std.perf.Bencher) -> u64 {
    let total: u64 = 0
    while b.step() {
        let v: Vec<u64> = []
        for i in 0..100u64 { v.push(i) }
        total = total.wrapping_add(v.len())
    }
    total
}

pub fn bench_push_with_capacity(mut b: std.perf.Bencher) -> u64 {
    let total: u64 = 0
    while b.step() {
        let v = Vec.with_capacity<u64>(100)
        for i in 0..100u64 { v.push(i) }
        total = total.wrapping_add(v.len())
    }
    total
}
```

```console
$ blood bench
name                            median ns/iter  p95 ns/iter  peak RSS
---------------------------------------------------------------------
lists.bench_push                         93.96        141.8  1.10 GiB
lists.bench_push_with_capacity           30.24        31.66  1.10 GiB
bench: 2 benchmarks (-O3)
```

Asking for the memory once makes this three times as fast. The *median* is the middle of all the
measurements, and 95 of 100 are below *p95*. If the two are far apart, the computer was busy with
other things.

- **Return something that depends on the work.** The compiler removes work that nobody uses.
- **Hide constants** with `n.black_box()`, or the compiler may compute the answer in advance.
- A benchmark cannot have `needs` or `fails`. Read files before you measure, or measure in `main`
  with `std.time.Timer`.

`blood bench -k push` runs those with "push" in the name. `--save before` keeps the numbers, and
`--compare before` puts later ones next to them.

## See what asks for memory

```blood title="main.blood"
namespace report

fn build(rows: u64) -> u64 {
    let size: u64 = 0
    for i in 0..rows {
        let line = "row number $i with a longer text"
        size += line.len()
    }
    size
}

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    std.sys.Stdio.write_out("${build(100000)}\n")?
}
```

```console output
$ blood profile report.main --alloc
...
ALLOC: allocs 100.0K  bytes 6.1MiB (64.0 B/alloc)...
RUNTIME ALLOC SITES (1):
  6.1MiB  100000x  elem=1B  report:report.build (main.blood:6)  <- report.build
...
```

One line asks for memory a hundred thousand times. Clearing one `str` and pushing into it would ask
once.

## See where the time goes

On Linux, `blood profile report.main --lines` shows which lines take the time. It uses the `perf`
program, and tells you how to install it if it is missing.

| Question | Command |
|---|---|
| Which lines take the time? | `blood profile ENTRY --lines` |
| Who calls this function? | `blood profile ENTRY --callers NAME` |
| What asks for memory? | `blood profile ENTRY --alloc` |
| What is never freed? | `blood profile ENTRY --heap-live` |
| Which checks are left in the machine code? | `blood profile ENTRY --static` |
| What does this function compile to? | `blood profile ENTRY --fn NAME --asm` |

What follows `--` goes to the program: `blood profile spend.main --alloc -- march.txt`.

## Keep it from getting slower

```sh
blood profile report.main --save main
# change something
blood profile report.main --compare main
```

`--compare` ends with status 2 when the program runs more instructions, or allocates or copies more
than before. Those numbers hardly change from run to run, which makes them better than times for a
check on every commit.

## Measure fairly

- Change one thing at a time, on the same computer.
- Use real data, in a real amount.
- Run old and new in turns. A computer slows down as it gets warm.
