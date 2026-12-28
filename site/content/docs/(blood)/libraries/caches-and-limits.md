---
title: Caches and rate limits
description: Keep results for a while without filling the memory, and refuse callers who ask too often.
icon: clock
---

After this page you can remember expensive answers within a fixed size, and limit how often each caller may
ask.

```add
cache
ratelimit
```

Neither package reads the clock by itself. You pass the time in, so a test can jump a minute ahead without
waiting. All times are whole nanoseconds, the way `std.sys.Clock.now()` counts them.

## Remember expensive answers

Put the cache in a layer. The code that asks does not change, and the layer below is asked only when needed:

```blood title="rates.blood" deps=cache
pub struct NoRate { currency: str }

pub service Rates {
    /// The price of one euro in `currency`, in thousandths.
    fn euro_in(currency: str) -> u64 fails { NoRate }
}

priv fn empty(config: cache.Config) -> std.sync.Mutex<cache.Cache<str, u64>>
    fails { cache.Error }
{
    std.sync.Mutex.new(cache.Cache.new<str, u64>(config)?)
}

/// Asks the layer below at most once in the lifetime of an entry.
pub layer RememberRates(config: cache.Config): Rates
    needs { Rates, std.sys.Clock } fails { cache.Error }
{
    let saved: std.sync.Mutex<cache.Cache<str, u64>> = empty(config)?

    fn euro_in(currency: str) -> u64 fails { NoRate } {
        let now = std.sys.Clock.now()
        let known = saved.with { mut rates => rates.get_at(currency, now) }
        if known is .Some(rate) { return rate }

        let fresh = Rates.euro_in(currency)?
        saved.with { mut rates =>
            let _ = rates.put_at(currency.clone(), fresh, now)
        }
        fresh
    }
}
```

The lock is not held while the layer below works, so one slow answer does not stop the others. Two callers
who miss at the same moment both ask.

The size and the lifetime come from `cache.Config`:

```blood title="rates.blood" cont
/// A source that gives a higher rate each time it is asked.
priv layer RisingRates: Rates {
    let next: std.sync.Atomic<u64> = std.sync.Atomic.new<u64>(1100)

    fn euro_in(_currency: str) -> u64 fails { NoRate } { next.fetch_add(1, .Relaxed) }
}

test "a rate is kept for a minute" {
    let config = cache.Config { max_entries: 1000, ttl_ns: 60_000_000_000 }
    provide { std.sys.Clock.Test, RisingRates, RememberRates(config) } {
        assert Rates.euro_in("USD")? == 1100
        std.sys.Clock.Test.advance(std.time.seconds(59))
        assert Rates.euro_in("USD")? == 1100
        std.sys.Clock.Test.advance(std.time.seconds(2))
        assert Rates.euro_in("USD")? == 1101
    }
}
```

| Field | Meaning |
| --- | --- |
| `max_entries` | How many entries fit |
| `max_weight` | How much they may weigh together, with weights you give to `put_weighted_at` |
| `ttl_ns` | How long an entry lives after it was written |
| `tti_ns` | How long an entry lives after it was last used |
| `policy` | `.Lru` removes what was not used for the longest time. `.TinyLfu` also looks at how often something was used, which keeps popular entries when somebody reads through everything once |

A cache needs at least one of the first two. `stats()` returns the hits and misses, which tell you whether the
cache is worth it.

## Choose a type

- **`cache.Lru`** has a number of entries and nothing else. It is the fastest.
- **`cache.Cache`** adds lifetimes, weights and the policy.
- **`cache.ShardedLru` and `cache.ShardedCache`** are divided into parts with a lock each, for many threads.
  Each part has its own share of the size.

A value that you work out yourself and need once per input goes in fewer lines:

```blood title="lengths.blood" deps=cache
fn slow_length(word: str) -> u64 { word.len() }

test "the second time is a hit" {
    let lengths = cache.Lru.new<str, u64>(100)?
    let first = lengths.get_or_insert_with("blood", || slow_length("blood"))
    let second = lengths.get_or_insert_with("blood", || slow_length("blood"))
    assert first == 5 && second == 5
    assert lengths.stats().hits == 1 && lengths.stats().misses == 1
}
```

## Limit how often

A limiter works like a bucket of tokens. Each request takes one, and new ones drip in at a steady rate.
`burst` is the size of the bucket:

```blood title="limits.blood" deps=ratelimit
/// Lets each caller ask ten times a second, and up to three times at once.
pub fn new_limits() -> ratelimit.KeyedLimiter<str> fails { ratelimit.Error } {
    ratelimit.KeyedLimiter.new<str>(ratelimit.KeyedConfig {
        rate: ratelimit.Rate.per_second(10),
        burst: 3,
        max_keys: 10_000,
    })?
}

test "the fourth request at once has to wait" {
    let limits = new_limits()?
    let start = 5 * ratelimit.NS_PER_SEC
    let tenth = 100 * ratelimit.NS_PER_MS
    for _ in 0..3 { assert limits.check("ann", start)? is .Allowed }
    assert limits.check("ann", start)? == .Denied { retry_after_ns: tenth }

    // Others are not affected, and a token is back after 100 milliseconds.
    assert limits.check("bob", start)? is .Allowed
    assert limits.check("ann", start + tenth)? is .Allowed
}
```

`max_keys` limits how many callers are remembered. Set it when the key comes from outside, such as an
address, or somebody can fill your memory with invented ones. Callers whose buckets are full again are
forgotten first. If that is not enough, `check` fails with `KeyLimitReached`, which is why it needs the `?`.

| Type | Use it for |
| --- | --- |
| `Limiter` | One limit, one owner |
| `AtomicLimiter` | One limit shared by threads |
| `KeyedLimiter` | A limit per key, one owner |
| `ShardedKeyedLimiter` | A limit per key, shared by threads |

`allow` answers yes or no. `check` also says how long to wait, which is what a `Retry-After` header needs.
`reserve` takes a token from the future and tells you when to use it, for programs that slow themselves down
instead of being refused.

## Slow yourself down

```blood title="pace.blood" deps=ratelimit
/// Runs `work` `times` times, at most five times a second.
pub fn paced(times: u64, work: |u64| -> ()) needs { std.sys.Clock } {
    let limit = ratelimit.Limiter.new(ratelimit.Config.per_second(5, 1))
    for i in 0..times {
        match limit.reserve(std.sys.Clock.now(), ratelimit.NS_PER_MIN) {
            .Reserved(turn) => std.sys.Clock.sleep(std.time.nanos(turn.wait_ns)),
            _ => return,
        }
        work(i)
    }
}

test "six runs take a second" {
    provide { std.sys.Clock.Test } {
        let start = std.sys.Clock.now()
        paced(6, |_| ())
        assert std.sys.Clock.now() - start == ratelimit.NS_PER_SEC
    }
}
```
