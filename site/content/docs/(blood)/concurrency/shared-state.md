---
title: Shared state
description: Let several tasks change one value safely, with a mutex, an atomic or a counted handle.
---

First see whether you need it. Tasks that return results, combined at the end, are easier to follow
and to test than tasks that change one thing together.

## Mutex

A `Mutex` holds a value and lets one task at a time use it.

```blood
struct Stats { hits: u64, slowest: u64 }

fn record(stats: std.sync.Mutex<Stats>, ms: u64) {
    stats.with { mut s =>
        s.hits += 1
        if ms > s.slowest { s.slowest = ms }
    }
}

test "every task counts" {
    provide { std.tasks.Tasks.Deterministic } {
        let stats = std.sync.Mutex.new(Stats { hits: 0, slowest: 0 })
        let _ = all { record(stats, 12), record(stats, 30), record(stats, 7) }
        let total = std.sync.Mutex.into_inner(move stats) // [!code highlight]
        assert total.hits == 3 && total.slowest == 30
    }
}
```

The value can only be reached inside `with`, so it cannot be used without the lock, and the lock
cannot be kept by accident. `into_inner` takes the value back out when the tasks are done.

`record` takes the mutex without `mut`. That is the point of it: many tasks can borrow it.

Three things to watch:

- **Do not wait inside `with`.** Everyone else waits too.
- **Do not take the same mutex again inside `with`.** That stops the program.
- **Read and write in one `with`.** Between two of them, another task may change the value.

```blood
struct Account { balance: std.sync.Mutex<u64> }

/// Checks and withdraws in one step.
fn Account.withdraw(a: Account, amount: u64) -> bool {
    a.balance.with { mut balance =>
        if balance < amount {
            false
        } else {
            balance -= amount
            true
        }
    }
}

test "never below zero" (seed: u64) {
    provide { std.tasks.Tasks.Deterministic } {
        let account = Account { balance: std.sync.Mutex.new(100) }
        let (first, second) = all { account.withdraw(70), account.withdraw(70) }
        assert first != second
        let Account { balance } = move account
        assert std.sync.Mutex.into_inner(move balance) == 30
    }
}
```

Inside a `fork`, call a named function that uses `with`, as `record` does. Writing the `with` in the
`fork` block itself is not supported yet.

## Atomic

For one number or `bool`, an `Atomic` does without a lock.

```blood
let served: std.sync.Atomic<u64> = std.sync.Atomic.new(0)
let before = served.fetch_add(1, .Relaxed)
assert before == 0
assert served.load(.Relaxed) == 1
```

| Call | Does |
|---|---|
| `a.load(order)`, `a.store(value, order)` | Reads, writes |
| `a.fetch_add(n, order)` | Adds, and gives the value from before |
| `a.compare_exchange(old, new, order, order)` | Writes `new` only if it still holds `old` |

The order says what other tasks may see. Use `.Relaxed` for a plain counter. To announce that other
data is ready, store with `.Release` and load with `.Acquire`. If that is new to you, use a `Mutex`.

## Shared

A task in a `scope` can borrow, because the scope ends before the owner does. When there is no such
owner, `std.sync.Shared<T>` counts how many hold the value and frees it with the last one.

```blood
let prices: Vec<u64> = [5, 6, 7]
let mine = std.sync.Shared.new(prices)
let yours = mine.share()
assert yours.with { list => list.len() } == 3

std.sync.Shared.release(move yours)
std.sync.Shared.release(move mine)
```

Each holder must release it, and the compiler makes sure. `Shared.new_mutex(value)` makes one whose
contents can change, through `with_mutex`.

You need this less often than `Arc` in Rust. Try a borrow in a `scope` first.
