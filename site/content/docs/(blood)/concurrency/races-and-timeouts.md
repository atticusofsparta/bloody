---
title: Races and time limits
description: Take the first answer, give up after a while, and write tasks that stop when asked.
---

## The first answer wins

`race` starts several tasks, takes the first that finishes, cancels the others, and waits for them to
stop.

```blood
fn fastest() -> str needs { std.tasks.Tasks } fails { std.tasks.Cancelled } {
    race {
        { std.tasks.sleep(std.time.millis(40))?; "primary" },
        { std.tasks.sleep(std.time.millis(10))?; "replica" },
    }
}

test "the replica is quicker" {
    provide { std.tasks.Tasks.Deterministic, std.tasks.SimClock } {
        assert fastest()? == "replica"
    }
}
```

The first to *finish* wins, also if it finishes by failing. To let failures pass and wait for the
first success, use `race_ok`:

```blood
struct Down { }

fn ask(up: bool, ms: i64) -> i64
    needs { std.tasks.Tasks }
    fails { Down, std.tasks.Cancelled }
{
    std.tasks.sleep(std.time.millis(ms))?
    if up { ms } else { fail Down { } }
}

test "a quick failure does not win" {
    provide { std.tasks.Tasks.Deterministic, std.tasks.SimClock } {
        let answer = race_ok { ask(false, 1)?, ask(true, 5)? }
        assert answer == 5
    }
}
```

If all of them fail, `race_ok` fails with the first error.

## Giving up after a while

`with_timeout` fails with `std.tasks.Timeout` when the block takes too long.

```blood
fn slow_lookup(ms: i64) -> str needs { std.tasks.Tasks } fails { std.tasks.Cancelled } {
    std.tasks.sleep(std.time.millis(ms))?
    "found"
}

fn lookup(ms: i64) -> str needs { std.tasks.Tasks } {
    try {
        with_timeout(std.time.seconds(1)) { slow_lookup(ms)? }
    } catch {
        std.tasks.Timeout { .. } => "took too long"
        std.tasks.Cancelled { .. } => "stopped"
    }
}

test "waits a second at most" {
    provide { std.tasks.Tasks.Deterministic, std.tasks.SimClock } {
        assert lookup(200) == "found"
        assert lookup(60_000) == "took too long"
    }
}
```

There is no time limit on a function that nobody stops, so put `with_timeout` around whole pieces of
work, such as handling one request, and not around every call.

## Being cancelled

Cancelling asks. A task stops at the next place where it waits, and a task that never waits does not
notice.

- `std.tasks.sleep` fails with `Cancelled` when its task should stop. Pass that on with `?`, and the
  task ends, running its `defer`s on the way out.
- A long computation can ask from time to time:

```blood
fn count_primes(limit: u64) -> u64 {
    let found: u64 = 0
    for n in 2..limit {
        if n % 1000 == 0 && std.tasks.scope_cancelled() { break } // [!code highlight]
        let is_prime = true
        for d in 2..n {
            if d * d > n { break }
            if n % d == 0 { is_prime = false; break }
        }
        if is_prime { found += 1 }
    }
    found
}

test "counts when nobody stops it" {
    assert count_primes(100) == 25
}
```

These waits do not wake up when the task is cancelled: receiving from or sending to a channel, and
taking a semaphore or latch. Use their forms with a time limit, or [close the
channel](./channels.md#closing).
