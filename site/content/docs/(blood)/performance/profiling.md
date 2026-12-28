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
    let length: u64 = 0
    while b.step() {
        let v: Vec<u64> = []
        for i in 0..100u64 { v.push(i) }
        length = v.len()
    }
    length
}

pub fn bench_push_with_capacity(mut b: std.perf.Bencher) -> u64 {
    let length: u64 = 0
    while b.step() {
        let v = Vec.with_capacity<u64>(100)
        for i in 0..100u64 { v.push(i) }
        length = v.len()
    }
    length
}
```

```console
$ blood bench
name                            median ns/iter  p95 ns/iter  peak RSS
---------------------------------------------------------------------
lists.bench_push                         173.2        353.8  1.15 GiB
lists.bench_push_with_capacity           61.57        126.9  1.15 GiB
bench: 2 benchmarks (-O3)
```

Asking for the memory once makes this nearly three times as fast. The *median* is the middle of all
the measurements, and 95 of 100 are below *p95*. If the two are far apart, as here, the computer was
busy with other things.

- **Return a result of the work.** The compiler removes work that nobody uses. The result must not
  depend on how many rounds ran, or `--compare` reports `CHECKSUM_MISMATCH`.
- **Hide constants** with `n.black_box()`, or the compiler may compute the answer in advance.
- A function with `needs` or `fails` is left out without a message. For work with files or the
  network, measure in `main` with `std.time.Timer`.

`blood bench -k push` runs those with "push" in the name.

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

One line asks for memory a hundred thousand times. Reuse one `str`, and push the parts into it:

```blood title="main.blood"
namespace report

fn build(rows: u64) -> u64 {
    let size: u64 = 0
    let line = ""
    for i in 0..rows {
        line.clear() // [!code ++]
        line.push("row number ") // [!code ++]
        line.push("$i") // [!code ++]
        line.push(" with a longer text") // [!code ++]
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
ALLOC: allocs 1  bytes 64B (64.0 B/alloc)...
...
```

The parts matter. `line.push("row number $i with a longer text")` makes the whole text first, and asks
for memory every time.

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

Save the numbers of the good version, and compare with them after a change. Here the version with one
allocation is saved, and the first version is compared with it:

```console
$ blood profile report.main --save good
$ blood profile report.main --compare good
...
COMPARE (good): SLOWER — heap_allocs grew
...
```

The command ends with status 2 when the program asks for more memory or copies more, and where the
processor can count them, when it runs more instructions. Those numbers hardly change from run to run,
which makes them better than times for a check on every commit.

The program must print the same as before. If it prints nothing, there is no verdict.

`blood bench --hw --save good` and `--compare good` do the same for benchmarks.

## Measure fairly

- Change one thing at a time, on the same computer.
- Use real data, in a real amount.
- Run old and new in turns. A computer slows down as it gets warm.
