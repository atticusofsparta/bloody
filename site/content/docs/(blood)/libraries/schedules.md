---
title: Retries and schedules
description: Try again with growing pauses, repeat a job, and work out when a cron expression is due.
icon: calendar
---

After this page you can retry work that sometimes fails, and run jobs on a timetable.

```add
schedule
```

## Retry with growing pauses

A schedule says how long to wait between attempts and when to give up. Build it from small parts, with
times in nanoseconds:

```blood title="retry.blood" deps=schedule
const MS: u64 = 1_000_000

pub fn polite() -> schedule.Schedule fails { schedule.Error } {
    schedule.exponential(100 * MS).capped(5_000 * MS)?.jittered(.Equal)?.with_recurs(4)?
}

/// Calls `attempt` until it succeeds, at most five times.
pub fn patiently(seed: u64, attempt: u64 -> Result<str, str>) -> Result<str, str>
    needs { std.sys.Clock } fails { schedule.Error }
{
    schedule.retry(polite()?, seed, attempt)
}

test "the third attempt succeeds" {
    provide { std.sys.Clock.Test } {
        let result = patiently(1) { attempt =>
            if attempt < 2 { .Err("busy") } else { .Ok("done") }
        }?
        assert result == .Ok("done")
        assert std.sys.Clock.now() >= 150 * MS
    }
}
```

`exponential` doubles the pause each time: 100 ms, 200 ms, 400 ms. `capped` limits it. `jittered` makes
the pauses differ from client to client, so that a thousand of them do not come back in the same moment.
`seed` picks those random amounts. Take it from `std.sys.Random` in a program, and fix it in a test.

Two relatives cover the common variations:

- `schedule.retry_if` takes a second block that looks at the error. Stop at once when trying again
  cannot help, such as after a wrong password.
- `schedule.retry_with_hint` takes the pause from the error, for servers that say when to come back.

For HTTP requests, the layer `http.Client.Retry` does this around
[the client](./http-client.md#send-data-headers-and-time-limits).

:::warning[Retry only what is safe to do twice]
A request that timed out may still have done its work. Retry reads freely. Retry a write only when doing
it twice is harmless.
:::

## Work out when a job is due

`CronSchedule` reads the five fields of a crontab line, or a name such as `@daily`:

```blood title="cron.blood" deps=schedule
/// The next `count` moments a job is due.
pub fn next_runs(line: str, after: std.time.Timestamp, count: u64) -> Vec<str>
    fails { schedule.CronError }
{
    let job = schedule.CronSchedule.parse(line)?
    let times = job.upcoming(after.ns, 0, count)
    [std.time.format_rfc3339(std.time.Timestamp { ns }) for ns in times]
}

test "weekdays at nine" {
    let friday = std.time.parse_rfc3339("2027-01-01T12:00:00Z")?
    let runs = next_runs("0 9 * * MON-FRI", friday, 2)?
    assert runs == ["2027-01-04T09:00:00Z", "2027-01-05T09:00:00Z"]
}
```

The second argument of `upcoming` is a fixed offset from UTC in seconds. For a zone with summer time, use
`next_after_with_offset`. You tell it what to do with a time that does not exist or that happens twice.

The package calculates and does not run anything by itself. A loop that waits for the next moment is
yours to write:

```blood title="cron.blood" cont
/// Runs `job` each time `line` is due, `times` times.
pub fn run_on(line: str, times: u64, job: || -> ())
    needs { std.sys.Clock } fails { schedule.CronError }
{
    let due = schedule.CronSchedule.parse(line)?
    for _ in 0..times {
        let now = std.sys.Clock.wall()
        let .Some(next) = due.next_after_utc(now.ns) else { return }
        std.sys.Clock.sleep(std.time.Duration { ns: next - now.ns })
        job()
    }
}

test "a day passes in an instant" {
    provide { std.sys.Clock.Test } {
        let runs: u64 = 0
        run_on("@hourly", 24) { runs += 1 }?
        assert runs == 24
        assert std.sys.Clock.wall().ns == std.time.seconds(24 * 3600).ns
    }
}
```
