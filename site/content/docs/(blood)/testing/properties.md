---
title: Property tests
description: State what must hold for every input, and let Blood look for one that breaks it.
---

An ordinary test checks the inputs you thought of. A property test makes up inputs and checks a rule
that must hold for all of them.

## A first one

Add `(seed: u64, mut random: std.Tape)` after the test's name, and draw values from `random`.

```blood title="main.blood" traps=assertion_failed
namespace pages

fn page_count(rows: u64) -> u64 { rows / 25 }

test "every row is on a page" (seed: u64, mut random: std.Tape) {
    let rows = random.pick(1000)
    assert page_count(rows) * 25 >= rows
}
```

```console output
$ blood test
...
pages.every row is on a page (depth 0, Direct) vm
  fail cases=1 seed=0: assertion_failed: ... < ...
  original: ...
  shrink: ... probes
  reduced: ..._0_1
  rerun: blood test --replay '...' --engine vm
...
```

Blood ran the test, found a number of rows that does not work, and then looked for a smaller one. The numbers at the end of `reduced:` are the seed and the values drawn. Here the
smallest problem is a single row: `1 / 25` is 0 pages. Blood remembers
that input and tries it first next time. Rounding up fixes the function:

```blood
fn page_count(rows: u64) -> u64 { (rows + 24) / 25 }

test "every row is on a page" (seed: u64, mut random: std.Tape) {
    let rows = random.pick(1000)
    assert page_count(rows) * 25 >= rows
}
```

## Drawing values

| Call | Gives |
|---|---|
| `random.pick(n)` | A number from 0 up to, not including, `n` |
| `random.uint_span(5, 10)`, `int_span(-3, 3)` | A number between the two, both included |
| `random.bool()` | `true` or `false` |
| `random.ascii(20)`, `utf8(20)`, `bytes(20)` | Text or bytes up to that length |
| `random.vec(8) { mut r => r.pick(100) }` | Up to 8 values, each made by the block |
| `random.draw<T>()` | Any value of a type that has `std.Draw` |

Derive `std.Draw` to make your own types drawable:

```blood
@derive(Eq, Show, std.Draw)
enum Edit { Insert { at: u8, byte: u8 }, Delete { at: u8 } }

fn apply(mut text: Vec<u8>, edit: Edit) {
    match edit {
        .Insert { at, byte } => text.insert(at.to_u64(), byte) ?? ()
        .Delete { at } => { let _ = text.remove(at.to_u64()) ?? 0 }
    }
}

test "never longer than the number of edits" (seed: u64, mut random: std.Tape) {
    let edits: Vec<Edit> = random.vec(20) { mut r => r.draw<Edit>() }
    let text: Vec<u8> = []
    for edit in edits { apply(mut text, edit) }
    assert text.len() <= edits.len()
}
```

`random.assume(condition)` skips an input that makes no sense for the test. Prefer drawing only
sensible ones.

## What to state

- **There and back.** Decoding what you encoded gives the original.
- **Two ways.** A fast version and a plain one agree.
- **Again.** Sorting a sorted list changes nothing.
- **Always.** The balance is never below zero, whatever the order of the calls.

```blood
fn double_plain(n: u32) -> u64 { n.to_u64() * 2 }

fn double_fast(n: u32) -> u64 { n.to_u64() << 1 }

test "both ways agree" (seed: u64, mut random: std.Tape) {
    let n = random.draw<u32>()
    assert double_fast(n) == double_plain(n)
}
```

## Looking harder

By default a test with a seed runs for 8 seeds. Ask for more:

| Command | Does |
|---|---|
| `blood test --seeds 500` | Tries 500 seeds |
| `blood test --fuzz 1000` | Tries 1000 inputs per test, steered by what they reach |
| `blood test --fuzz 30s` | Searches for 30 seconds per test |
| `blood test --replay TOKEN` | Runs exactly one input again |
| `blood test --trace TOKEN` | Runs it and shows what happened inside |

The token is the text that starts with `bt1_` in the failure. It holds the whole input, so a failure
from another machine can be replayed on yours. When you have fixed the bug, keep the input as an
ordinary test.

## Without a seed

The `verify` package has the same idea as a function, for when you want to set the number of trials
in the code. Add it for tests with `blood pkg add verify --test`.

```blood deps=verify
/// 0, -1, 1, -2, 2 become 0, 1, 2, 3, 4.
fn zigzag(n: i64) -> u64 {
    if n >= 0 { n.to_u64() * 2 } else { (-(n + 1)).to_u64() * 2 + 1 }
}

fn unzigzag(n: u64) -> i64 {
    let half = (n / 2).to_i64()
    if n % 2 == 0 { half } else { -half - 1 }
}

test "zigzag there and back" {
    verify.property(seed: 7, trials: 200) { mut random =>
        let n = random.int_span(-1_000_000, 1_000_000)
        unzigzag(zigzag(n)) == n
    }
}
```
