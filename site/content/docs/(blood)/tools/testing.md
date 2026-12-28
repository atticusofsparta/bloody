---
title: Run tests
description: Pick tests, repeat a random failure exactly, search for bad inputs and use sanitizers.
icon: flask
---

After this page you can run just the tests you need, and turn a failure that comes and goes into one that
fails every time.

[Writing tests](../testing/index.md) explains the tests themselves. This page is about the command.

## Pick what runs

| Command | Runs |
| --- | --- |
| `blood test` | every test in the project |
| `blood test cart.blood` | the tests for that file and for the code that calls it |
| `blood test -k discount` | tests with that text in their name |
| `blood test --tag slow` | tests marked `@tag("slow")` |
| `blood test --skip-tag slow` | all others |
| `blood test --failed` | what failed last time |

Add `--list` to see the names without running them, and `-x` to stop at the first failure.

When no test matches, the command ends with status 2.

## Read the last line

```console
$ blood test
...
ok listed=0 picked=1 executed=1 passed=1 failed=0 skipped=0 refused=0
```

`picked` is how many tests matched and `executed` how many ran. The second can be smaller, because Blood
remembers the result of a test whose code did not change. The line then ends with `cached=` and their
number. `BLOOD_NO_VERDICT_CACHE=1` runs them anyway.

`refused` counts tests that do not compile.

## Repeat a random failure

A test that takes a seed runs with the seeds 0 to 7, unless you ask for others:

```blood title="shop.blood" traps="assert failed"
namespace shop

pub fn halves(items: u64) -> (u64, u64) {
    let first = items / 2
    (first, items - first)
}

test "the first half is the larger one" (seed: u64) {
    let rng = std.rand.seeded(seed)
    let (first, second) = halves(rng.below(100))
    assert first >= second
}
```

| Command | Runs it with |
| --- | --- |
| `blood test --seed 5` | seed 5 |
| `blood test --seeds 0:1000` | seeds 0 to 999, and leaves out tests without a seed |

A failure prints the seed, and a token that starts with `bt1_`. The last line of the report is the command
that repeats exactly this run:

```console output
$ blood test
...
  fail cases=1 seed=0: blood failure: assert failed in ... (shop.blood:11)
17 < 18

  original: bt1_37_shop.the first half is the larger one_0
  rerun: blood test --replay 'bt1_37_shop.the first half is the larger one_0' --engine native
...
```

Keep the quotes, because the token holds the name of the test. Repeat it until the bug is gone. If the same
token passes one time and fails the next, the test depends on something outside, such as the real clock.
[Fakes](../testing/fakes.md) remove that.

## Search for a bad input

[Property tests](../testing/properties.md) draw their input from a `std.Tape`. For those, Blood can look for
an input that fails, and steer the search by what each one reaches:

```sh
blood test --fuzz 30s     # 30 seconds for each test
blood test --fuzz 1000    # 1000 inputs for each test
```

Tests that only take a seed are left out. Use `--seeds` for them.

## See what happened

| Option | Shows |
| --- | --- |
| `--show-output` | what passing tests print, too |
| `--trace` | the last 256 steps of one test and its variables when it stopped. Give it the name of the test, or a token |
| `--slowest 5` | the five slowest tests |
| `--last` | the report of the last run again |

## Test the program you ship

Tests run without optimization. `blood test --release` compiles them as a release build does. Do that
before a release, and for tests that measure.

Blood checks its own bounds and arithmetic in both. For memory and thread bugs, above all in C code you
call, add one sanitizer:

| Option | Finds |
| --- | --- |
| `--asan` | memory that is used wrongly |
| `--tsan` | two threads that touch the same data |
| `--ubsan` | undefined behavior in C and Objective-C sources |
| `--guard` | reads and writes past the end of an allocation |

## Set a time limit

```sh
blood test --timeout 20
```

That is 20 seconds for each test. A test can set its own limit, be left out, or carry a tag to pick it by:

```blood
@timeout(secs: 90)
@tag("slow")
test "a long calculation ends" {
    let sum: u64 = 0
    for n in 0..1_000_000 { sum += n % 7 }
    assert sum > 0
}

@skip("waits for the new price list")
test "prices are up to date" { assert false }
```

A skipped test is counted, so it is not forgotten.
