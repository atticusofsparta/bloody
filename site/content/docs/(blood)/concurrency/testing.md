---
title: Testing concurrent code
description: Make tasks run in an order that you can repeat, and try many orders to find the one that breaks.
---

Code that runs side by side can work a thousand times and fail once. Blood's tests can choose the
order in which tasks run, so a failure can be found on purpose and repeated.

## The same order every time

Supply `std.tasks.Tasks.Deterministic` in place of `PoolTasks`. Tasks then take turns, and the test's
seed decides whose turn it is.

```blood title="main.blood" traps=assertion_failed
namespace journal

fn note(log: std.sync.Mutex<Vec<str>>, text: str) {
    log.with { mut lines => lines.push(text.clone()) }
}

test "opened comes before closed" (seed: u64) {
    provide { std.tasks.Tasks.Deterministic } {
        let log = std.sync.Mutex.new<Vec<str>>([])
        let _ = all { note(log, "opened"), note(log, "closed") }
        assert std.sync.Mutex.into_inner(move log) == ["opened", "closed"]
    }
}
```

This test believes that the first task of an `all` runs first. With most seeds it does. One of the
first eight shows that nothing promises it:

```console output
$ blood test
...
  fail cases=... seed=...: assertion_failed...
  original: bt1_...
  rerun: blood test --replay ... --engine vm
...
```

The command after `rerun:` repeats exactly that order, also on another computer. Try more orders with
`blood test --seeds 1000`.

A test without a `seed` parameter runs with one order only.

## Time that does not pass

Add `std.tasks.SimClock` and sleeping takes no time. The clock jumps ahead when every task is waiting.

```blood
fn wait_for_third_try() needs { std.tasks.Tasks } fails { std.tasks.Cancelled } {
    for delay in [100i64, 200, 400] {
        std.tasks.sleep(std.time.millis(delay))?
    }
}

test "waits 700 milliseconds in no time" {
    provide { std.tasks.Tasks.Deterministic, std.tasks.SimClock } {
        let start = std.time.Timer.start()
        wait_for_third_try()?
        assert start.elapsed_ms() == 700
    }
}
```

So a test can cover an hour of waiting, and the times it sees are exact.

## Finding a lost update

Tasks change turns where they wait. A step that asks a server, and then writes what it computed from
the answer, leaves room for another task in between. Put the wait in the fake, and the test sees it:

```blood traps=assertion_failed
struct Account { balance: std.sync.Atomic<u64> }

fn Account.withdraw(a: Account, amount: u64) needs { std.tasks.Tasks } {
    let before = a.balance.load(.Acquire)
    std.tasks.sleep(std.time.millis(5)) ?? () // [!code highlight]
    if before >= amount { a.balance.store(before - amount, .Release) } // [!code error]
}

test "both withdrawals count" (seed: u64) {
    provide { std.tasks.Tasks.Deterministic, std.tasks.SimClock } {
        let account = Account { balance: std.sync.Atomic.new(100) }
        let _ = all { account.withdraw(60), account.withdraw(30) }
        assert account.balance.load(.Acquire) == 10
    }
}
```

Both tasks read 100, and the second to write wins. Checking and changing in one step, as in
[Shared state](./shared-state.md#mutex), fixes it.

## What this does not find

- Tasks do not change turns between two reads or writes of an `Atomic`, as real cores can. To check
  the memory order of code without locks, see `explore_dpor` in the `verify` package.
- `dbg` in a test makes it run natively, with real time. Take it out again.
- Keep one test with `PoolTasks`, to see the code run on real cores. `blood test --tsan` looks for data
  races while it does.
