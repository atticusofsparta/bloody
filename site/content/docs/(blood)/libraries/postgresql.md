---
title: PostgreSQL
description: Connect to PostgreSQL through a pool of connections and set its limits.
icon: database
---

After this page your program talks to a PostgreSQL server. [SQL databases](./sql.md) explains the
queries, which stay the same.

```add
sql
sql.pg
```

:::warning[TLS and passwords use unaudited code]
The encryption and the password exchange in this package are Blood's own, early and not audited. Use it
on a network you trust, not across the internet.
:::

## Connect

A pool opens connections when they are needed and keeps them for the next query. Give it a URL, from the
environment so that the password stays out of your code:

```blood title="main.blood" deps=sql,sql.pg
namespace report

pub fn customers() -> i64 needs { sql.Db } fails { sql.Error } {
    sql"SELECT count(*) FROM customer".scalar<i64>()?
}

pub fn main() -> u8 needs { std.sys.Host } {
    let .Some(url) = std.sys.Env.var("DATABASE_URL") else {
        std.sys.Stdio.eprintln("set DATABASE_URL, such as postgres://user:password@localhost/app")
        return 2
    }
    try {
        let pool = sql.pg.Pool.open_url(url)?
        defer pool.close()
        provide { sql.pg.Pooled(pool) } {
            std.sys.Stdio.eprintln("${customers()?} customers")
        }
        0
    } catch {
        error => {
            std.sys.Stdio.eprintln("the database failed: $error")
            1
        },
    }
}
```

Only `main` names PostgreSQL. `customers` needs `sql.Db`, so a test can run it against
[SQLite in memory](./sqlite.md#test-with-a-database-in-memory), as long as the SQL is common to both.

## Set the limits of the pool

`sql.pg.PoolConfig.from_pg` starts from connection settings, and you change the fields you care about:

| Field | Meaning |
|---|---|
| `max_size` | The most connections open at once |
| `min_idle` | Unused connections to keep ready |
| `acquire_timeout_ms` | How long a query waits for a free connection before it fails with `Timeout` |
| `max_lifetime_ns` | The age at which a connection is replaced |
| `test_on_checkout` | Checks a connection before each use, at the price of one more round trip |

Open such a pool with `sql.pg.Pool.open(config)`.

## Write SQL for PostgreSQL

- Parameters in `sql"..."` become `$1`, `$2` and so on. In a plain string you may write either `?` or
  `$1`.
- `sql.tx_write` runs at the isolation level "read committed". `sql.tx_with(.Exclusive)` runs
  "serializable".
- When a statement fails inside a transaction, PostgreSQL refuses the rest of it. To go on after an
  expected failure, wrap that part in `sql.savepoint`.

:::tip[Behind PgBouncer]
In its transaction mode PgBouncer hands each transaction a different connection, which breaks prepared
statements. Set `stmt_cache: sql.StmtCache.Off` in the pool's settings.
:::
