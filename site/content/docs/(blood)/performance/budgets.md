---
title: Budgets
description: Make a test fail when a function starts to allocate, copy or do too much work.
---

A budget is a promise about cost. The program stops when the function breaks it.

```blood
fn sum(numbers: [u64]) -> u64 {
    let total: u64 = 0
    for n in numbers { total += n }
    total
}

@budget(max_heap_allocs: 0) // [!code highlight]
fn sum_without_memory(numbers: [u64]) -> u64 { sum(numbers) }

test "sum asks for no memory" {
    assert sum_without_memory([1, 2, 3]) == 6
}
```

Should someone rewrite `sum` with a list inside, this test stops with `heap_budget_exceeded`:

```blood traps=heap_budget_exceeded
@budget(max_heap_allocs: 0)
fn sum(numbers: [u64]) -> u64 {
    let copy: Vec<u64> = []
    for n in numbers { copy.push(n) } // [!code error]
    copy.fold(0u64) { total, n => total + n }
}

test "sum asks for no memory" {
    assert sum([1, 2, 3]) == 6
}
```

The message names the line that went over.

| Limit | Counts | Message |
|---|---|---|
| `max_heap_allocs` | Requests for memory | `heap_budget_exceeded` |
| `max_buffer_copies` | Copies of lists and long texts | `buffer_copy_budget_exceeded` |
| `max_steps` | Small steps of computation | `step_budget_exceeded` |

Everything the function calls counts too.

## Where to put it

Put budgets on a small function that only the test uses, as `sum_without_memory` above. A budget keeps
the compiler from building a function into its callers, which would slow down the real thing.

For a function that fills a list you give it, warm up first. The first round may ask for memory, and
later rounds should not:

```blood
fn squares_into(mut out: Vec<u64>, count: u64) {
    out.clear()
    for i in 0..count { out.push(i * i) }
}

@budget(max_heap_allocs: 0)
fn squares_again(mut out: Vec<u64>, count: u64) { squares_into(mut out, count) }

test "the second round asks for nothing" {
    let out: Vec<u64> = []
    squares_into(mut out, 50)
    squares_again(mut out, 50)
    assert out[49] == 2401
}
```

## Steps

`max_steps` catches a loop that runs far more often than it should, on every computer in the same way.
A time limit in a test cannot do that.

A round of a simple loop takes about 25 steps in this version of Blood. Do not aim for the exact
number. Pick a limit that the right method stays far below, and the wrong one goes far above:

```blood
@budget(max_steps: 2000)
fn find_sorted(numbers: [u64], wanted: u64) -> Option<u64> {
    let low: u64 = 0
    let high = numbers.len()
    while low < high {
        let middle = low + (high - low) / 2
        if numbers[middle] == wanted { return .Some(middle) }
        if numbers[middle] < wanted { low = middle + 1 } else { high = middle }
    }
    .None
}

test "looks at a few of ten thousand" {
    let numbers = Vec.with_capacity<u64>(10_000)
    for i in 0..10_000u64 { numbers.push(i * 2) }
    assert find_sorted(numbers, 13_334) == .Some(6667)
}
```

Looking at every number up to that one would take more than 100,000 steps.
