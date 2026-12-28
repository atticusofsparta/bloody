---
title: Doing things at the same time
description: Run work side by side, wait for all of it, and be sure that nothing is left running.
---

Any function can run beside another. There is no `async` and no second kind of function. What Blood
insists on is that tasks end: a block that starts tasks does not finish before they do.

## all

`all` runs several things at once and gives you every result.

```blood title="main.blood"
namespace report

fn load_users() -> u64 needs { std.tasks.Tasks } {
    std.tasks.sleep(std.time.millis(30)) ?? ()
    12
}

fn load_orders() -> u64 needs { std.tasks.Tasks } {
    std.tasks.sleep(std.time.millis(50)) ?? ()
    340
}

fn summary() -> str needs { std.tasks.Tasks } {
    let (users, orders) = all { load_users(), load_orders() } // [!code highlight]
    "$users users, $orders orders"
}

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    provide { std.tasks.PoolTasks } {
        std.sys.Stdio.write_out("${summary()}\n")?
    }
}
```

```text output
12 users, 340 orders
```

Both loads run together, so this takes 50 milliseconds, not 80. The sleeps stand for a slow database.

Code that starts tasks `needs { std.tasks.Tasks }`. `main` supplies `std.tasks.PoolTasks`, which uses
the processor's cores. Tests [supply something else](./testing.md).

## When one of them fails

If one part of an `all` fails, the others are cancelled, `all` waits for them to stop, and then it
fails with that error.

```blood
struct NoSuchUser { id: u64 }

fn load_name(id: u64) -> str fails { NoSuchUser } {
    if id == 0 { fail NoSuchUser { id } }
    "user $id"
}

fn load_pair(a: u64, b: u64) -> (str, str)
needs { std.tasks.Tasks } fails { NoSuchUser } {
    let (first, second) = all { load_name(a)?, load_name(b)? }
    (first, second)
}

test "both or neither" {
    provide { std.tasks.Tasks.Deterministic } {
        assert load_pair(1, 2)? == ("user 1", "user 2")
        let result = try load_pair(1, 0)
        assert result is .Err(e) && e.id == 0
    }
}
```

## scope and fork

`all` is for a fixed number of things whose results you want together. For anything else, open a
`scope` and start tasks in it with `fork`.

```blood
fn square(n: u64) -> u64 { n * n }

fn sum_of_two(a: u64, b: u64) -> u64 needs { std.tasks.Tasks } {
    scope {
        let first = fork { square(a) }
        let second = fork { square(b) }
        first.join_ok() + second.join_ok()
    }
}

test "adds two squares" {
    provide { std.tasks.Tasks.Deterministic } { assert sum_of_two(3, 4) == 25 }
}
```

`fork` gives a `Task`. It is a [value that must be used up](../ownership/linear.md), so you cannot
forget about it:

| Call | Does |
|---|---|
| `t.join_ok()` | Waits, and gives the result of a task that cannot fail |
| `t.join()` | Waits, and gives a `Result` |
| `t.cancel()` | Asks it to stop. The scope waits until it has |

## A number of tasks not known in advance

Collect the tasks in a list. `max_concurrency` limits how many run at once.

```blood
fn fetch(id: u64) -> u64 { id * 10 }

fn fetch_all(ids: Vec<u64>) -> Vec<u64> needs { std.tasks.Tasks } {
    let results: Vec<u64> = []
    scope(max_concurrency = 4) {
        let tasks = Vec.new_linear<std.tasks.Task<u64, std.tasks.NoError>>()
        for id in ids { tasks.push_linear(fork { fetch(id) }) }
        tasks.drain_with { move task => results.push(task.join_ok()) }
    }
    results
}

test "keeps the order" {
    provide { std.tasks.Tasks.Deterministic } {
        assert fetch_all([1, 2, 3]) == [10, 20, 30]
    }
}
```

When every item gets the same treatment, [`par_map`](./parallel.md) is shorter.

## What a task may use

A task can read what is around it, without copying. It cannot change it, because two tasks might do
so at once:

```blood fails=worker_violation
fn count() -> u64 needs { std.tasks.Tasks } {
    let n: u64 = 0
    let _ = all { { n += 1 }, { n += 1 } } // [!code error]
    n
}
```

Return a result from each task and combine them afterwards, as above. When that does not work, use
[shared state](./shared-state.md).

Services that tasks call must be declared `shareable`, which says that their layers can take calls
from several tasks:

```blood
shareable service Mailer { fn send(to: str); }

fn send_both(a: str, b: str) needs { Mailer, std.tasks.Tasks } {
    let _ = all { Mailer.send(a), Mailer.send(b) }
}
```

## Next

- [Races and time limits](./races-and-timeouts.md)
- [Shared state](./shared-state.md) and [channels](./channels.md)
- [Using every core](./parallel.md)
- [Testing concurrent code](./testing.md)
