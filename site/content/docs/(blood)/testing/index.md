---
title: Writing tests
description: Write test blocks, run the ones you want, and read what a failure tells you.
---

A test is a block with a name. It can sit next to the code it tests, and there is nothing to import.

```blood title="main.blood"
namespace cart

/// The price after a discount, in cents.
pub fn discounted(cents: u64, percent: u64) -> u64
    requires percent <= 100
{
    cents - cents * percent / 100
}

test "takes a quarter off" {
    assert discounted(2000, 25) == 1500
}

test "no discount, same price" {
    assert discounted(1999, 0) == 1999
}
```

```console output
$ blood test
...
ok listed=0 picked=2 executed=2 passed=2 failed=0 skipped=0 refused=0
```

`assert` takes any condition. When it compares two values, a failure shows both.

## Where tests go

Small tests go below the function. Longer ones go in a file next to it whose name ends in
`_tests.blood`, such as `cart_tests.blood` beside `cart.blood`. Such files are in the same
namespace, so they can call `priv` functions, and programs you build leave them out.

A test's name lives beside the names of functions. A test called `"total"` next to a function
`total` is refused as `duplicate_definition`, so name tests after what they show.

## When one fails

```blood title="main.blood" traps=assert
namespace cart

fn discounted(cents: u64, percent: u64) -> u64 { cents - cents / 100 * percent }

test "rounds in the shop's favor" {
    assert discounted(1999, 50) == 1000
}
```

```text
cart.rounds in the shop's favor (depth 0, Direct) native
  fail cases=1: blood failure: assert failed in cart:cart.rounds in the shop's favor#1fb7b26f0a24a2d4 (main.blood:6)
1049 != 1000
```

The last line has the two sides of the comparison: what you got, then what you expected.

To see more, put `dbg(...)` around any expression. It prints the value with its place in the file,
and returns it, so the code still works. Its output shows for failing tests, and for all of them
with `--show-output`.

## Errors in tests

`?` works in a test without a `fails`. If the call fails, the test fails with that error.

```blood
struct Empty { }

fn first(items: Vec<u64>) -> u64 fails { Empty } {
    if items.len() == 0 { fail Empty { } }
    items[0]
}

test "first of three" {
    assert first([4, 5, 6])? == 4
}

test "nothing in an empty list" {
    let result = try first([])
    assert result is .Err(_)
}
```

## Running some of them

| Command | Runs |
|---|---|
| `blood test` | Everything |
| `blood test cart.blood` | The tests of that file, and of code that calls it |
| `blood test -k discount` | Tests with "discount" in the name |
| `blood test --failed` | What failed last time |
| `blood test -x` | Until the first failure |
| `blood test --list` | Nothing; prints the names |
| `blood test --slowest 5` | Everything, then the five slowest |
| `blood test --release` | With the optimizations of a release build |

A name that matches no test ends with status 2, so a typing mistake cannot pass for success.

Blood remembers the results of tests that touch nothing outside the program. If nothing such a test
depends on has changed, it does not run again.

## Helpers that check

A function that uses `assert` works from a test, but a failure in it stops the whole test program.
To report failures as a test would, say that it needs `std.test.Asserts`:

```blood
fn assert_sorted(items: Vec<u64>) needs { std.test.Asserts } {
    for i in 1..items.len() {
        assert items[i - 1] <= items[i]
    }
}

test "sorted" {
    let items: Vec<u64> = [3, 1, 2]
    items.sort()
    assert_sorted(items)
}
```

## Next

- [Fakes](./fakes.md) for files, time, output and your own services.
- [Property tests](./properties.md) try inputs you did not think of.
- [Model checking](./models.md) visits every state a design can reach.
