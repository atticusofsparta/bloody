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
| `blood test prices` | the tests of one package in a workspace |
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
remembers the result of a test whose code did not change. `BLOOD_NO_VERDICT_CACHE=1` runs them anyway.

`refused` counts tests that did not compile.

## Repeat a random failure

A test that takes a seed runs with several, 0 to 7 unless you say otherwise:

```blood
test "sorting keeps every item" (seed: u64) {
    let rng = std.rand.seeded(seed)
    let items: Vec<u64> = [rng.below(100) for _ in 0..20]
    let sorted = items.clone()
    sorted.sort()
    assert sorted.len() == items.len()
}
```

| Command | Runs it with |
| --- | --- |
| `blood test -k sorting --seed 5` | seed 5 |
| `blood test -k sorting --seeds 0:1000` | seeds 0 to 999 |
| `blood test -k sorting --fuzz 30s` | as many inputs as fit in 30 seconds |

A failure prints a token that starts with `bt1_`. It holds everything that was random in that run:

```sh
blood test --replay bt1_...
```

Repeat it until the bug is gone. If the same token passes one time and fails the next, the test depends on
something outside, such as the real clock. [Fakes](../testing/fakes.md) remove that.

## See what happened

| Option | Shows |
| --- | --- |
| `--show-output` | what passing tests print, too |
| `--trace` | the last 256 steps of one test, and its variables when it stopped. Name the test after it |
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

That is 20 seconds for each test. Mark a test that needs longer with `@timeout(secs: 90)`. To leave a test
out for now, use `@skip("why")`. It is counted as skipped, so it is not forgotten.
