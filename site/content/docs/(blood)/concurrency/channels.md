---
title: Channels
description: Pass values from task to task, with a limit on how many may wait.
---

A channel is a queue between tasks. One side sends, the other receives, and each waits for the other
when it has to.

```blood
fn produce(numbers: std.sync.Channel<u64>) {
    for n in 1..6u64 { numbers.send(n) }
    std.sync.Channel.close(numbers) // [!code highlight]
}

fn add_up(numbers: std.sync.Channel<u64>) -> u64 {
    let sum: u64 = 0
    while (try numbers.recv()) is .Ok(n) { sum += n }
    sum
}

test "adds what it is sent" {
    provide { std.tasks.Tasks.Deterministic } {
        let numbers = std.sync.Channel.new<u64>(2)
        let (_, sum) = all { produce(numbers), add_up(numbers) }
        assert sum == 15
        std.sync.Channel.release(move numbers)
    }
}
```

`Channel.new(2)` lets two values wait. When they do, `send` waits until one is taken. That keeps a
quick sender from filling the memory. `Channel.new(0)` has no limit.

## Closing

`close` says that nothing more will come. `recv` still gives what is in the queue, and then fails with
`ChannelClosed`, which ends the loop above.

Forgetting to close is the usual reason for a program that hangs: the receiver keeps waiting. If
several tasks send, close after all of them are done, in the code that started them.

A channel must be released in the end, like [other values that must be
closed](../ownership/linear.md). `release` drops what is left in it.

## Without waiting

`try_send` and `try_recv` answer at once.

```blood
let jobs = std.sync.Channel.new<str>(1)
assert jobs.try_send("first") is .Ok(_)
assert jobs.try_send("second") is .Err(.Full { .. })
assert jobs.try_recv() is .Ok(job) && job == "first"
assert jobs.try_recv() is .Err(.Empty)
std.sync.Channel.release(move jobs)
```

When `try_send` cannot send, its error holds the value, so it is not lost.

## Several workers

Any number of tasks may receive from one channel. Each value goes to one of them.

```blood
fn work(jobs: std.sync.Channel<u64>, done: std.sync.Atomic<u64>) {
    while (try jobs.recv()) is .Ok(n) { let _ = done.fetch_add(n, .Relaxed) }
}

test "three workers share the jobs" (seed: u64) {
    provide { std.tasks.Tasks.Deterministic } {
        let jobs = std.sync.Channel.new<u64>(0)
        for n in 1..11u64 { jobs.send(n) }
        std.sync.Channel.close(jobs)

        let done: std.sync.Atomic<u64> = std.sync.Atomic.new(0)
        let _ = all { work(jobs, done), work(jobs, done), work(jobs, done) }
        assert done.load(.Relaxed) == 55
        std.sync.Channel.release(move jobs)
    }
}
```

For a list you already have, [`par_for` and `par_map`](./parallel.md) do this for you. Channels are for
work that arrives over time.
