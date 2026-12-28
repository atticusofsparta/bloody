---
title: Dates, times and clocks
description: Read the clock, format and parse dates, measure how long something takes and work with time zones.
icon: clock
---

After this page you can work with dates and times, and test code that depends on the clock.

## Read the clock and format it

Functions that ask for the time need `std.sys.Clock`. A `Timestamp` is a moment in UTC:

```blood title="stamp.blood"
/// A file name for a backup made now.
pub fn backup_name() -> str needs { std.sys.Clock } {
    let now = std.time.utc(std.sys.Clock.wall())
    std.time.format_civil(now, "backup-%Y%m%d-%H%M.db")
}

test "the name has the date in it" {
    provide { std.sys.Clock.Test } {
        std.sys.Clock.Test.advance(std.time.seconds(90 * 60))
        assert backup_name() == "backup-19700101-0130.db"
    }
}
```

`Clock.Test` starts at 1970 and moves only when you move it or when the code sleeps, so a test with an
hour of waiting is over at once.

`std.time.local` gives the time in the zone of the machine. The letters after `%` are the usual ones:
`%Y`, `%m`, `%d`, `%H`, `%M`, `%S`, `%a` for the weekday and `%b` for the month. `%F` is a whole date and
`%T` a whole time.

## Parse and store moments

Use RFC 3339, the format of `2026-12-28T09:30:00Z`, in files and APIs:

```blood title="between.blood"
/// Whole hours between two moments.
pub fn hours_between(start: str, end: str) -> i64 fails { std.Malformed } {
    let from = std.time.parse_rfc3339(start)?
    let span = std.time.between(from, std.time.parse_rfc3339(end)?)
    span.ns / std.time.seconds(3600).ns
}

test "zones are taken into account" {
    assert hours_between("2026-12-28T09:00:00+01:00", "2026-12-28T10:00:00Z")? == 2
    let morning = std.time.parse_rfc3339("2026-12-28T09:00:00+01:00")?
    assert std.time.format_rfc3339(morning) == "2026-12-28T08:00:00Z"
}
```

A `Timestamp` covers the years 1677 to 2262.

## Calculate with dates

A `std.time.Date` is a day without a time, for birthdays and due dates:

```blood title="due.blood"
/// The last day to pay: one month later, moved from Sunday to Monday.
pub fn due(sent: std.time.Date) -> std.time.Date {
    let day = std.time.add_months(sent, 1)
    if std.time.weekday(day) == .Sun { std.time.add_days(day, 1) } else { day }
}

test "months have different lengths" {
    let sent = std.time.parse_date("2027-01-31")?
    assert std.time.format_date(due(sent)) == "2027-03-01"
}
```

`add_months` stays inside the month, so January 31 plus one month is February 28.

## Measure how long something takes

The wall clock can jump when the machine corrects it. Measure with a `Timer`, which cannot:

```blood title="timed.blood"
pub fn timed(work: || -> ()) -> u64 needs { std.sys.Clock } {
    let timer = std.time.Timer.start()
    work()
    timer.elapsed_ms()
}

test "a pause is measured" {
    provide { std.sys.Clock.Test } {
        let ms = timed(|| std.sys.Clock.sleep(std.time.millis(250)))
        assert ms == 250
    }
}
```

## Work with named time zones

```add
time
```

`std` knows UTC, the zone of the machine and fixed offsets. The `time` package reads the zone files of the
system, for names such as `Europe/Lisbon`:

```blood title="zones.blood" deps=time
/// What a clock on the wall in `zone` shows at `moment`.
pub fn wall_time(zone: str, moment: std.time.Timestamp) -> str
    needs { std.sys.Fs } fails { time.TzError, std.sys.IoError }
{
    let place = time.load_system(zone)?
    std.time.format_civil(place.date_time_at(moment), "%a %H:%M")
}

test "winter and summer differ" {
    provide { std.sys.SystemFs } {
        let winter = std.time.parse_rfc3339("2026-12-28T17:00:00Z")?
        assert wall_time("America/New_York", winter)? == "Mon 12:00"
        let summer = std.time.parse_rfc3339("2026-07-28T17:00:00Z")?
        assert wall_time("America/New_York", summer)? == "Tue 13:00"
    }
}
```

The other direction has a catch. When clocks go forward an hour does not exist, and when they go back one
happens twice. `resolve_civil` answers `.Unique`, `.Gap` or `.Ambiguous`, so you decide what a meeting at
such a time means.

Windows has no zone files. There, ship the files you need and read them with `time.load_from_dir`.
