---
title: SQLite
description: Keep data in a SQLite file, choose the number of readers and reach SQLite's own settings.
icon: file
---

After this page your program keeps its data in a SQLite file.

`sql.sqlite` contains a SQLite engine written in Blood. It reads and writes the same files as the
`sqlite3` program, and there is no C library to install. [SQL databases](./sql.md) explains the queries;
this page is about the database itself.

```add
sql
sql.sqlite
```

## Open a file

`sql.sqlite.Open` creates the file when it is missing. Run your migrations right after opening it:

```blood title="main.blood" deps=sql,sql.sqlite
namespace visits

pub fn migrations() -> Vec<sql.Migration> {
    [sql.Migration {
        version: 1,
        name: "visits",
        up: "CREATE TABLE visit (id INTEGER PRIMARY KEY, name TEXT NOT NULL)",
    }]
}

/// Records a visit and returns how many there have been.
pub fn record(name: str) -> i64 needs { sql.Db } fails { sql.Error } {
    let _ = sql"INSERT INTO visit (name) VALUES ($name)".exec()?
    sql"SELECT count(*) FROM visit".scalar<i64>()?
}

pub fn main() -> u8 needs { std.sys.Host } {
    try {
        provide { sql.sqlite.Open("visits.db", .{}) } {
            let _ = sql.migrate(migrations())?
            std.sys.Stdio.eprintln("visit ${record("Ana")?}")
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

```console output
$ blood run visits.main
visit 1
$ blood run visits.main
visit 2
```

The file uses write-ahead logging, so you see `visits.db-wal` beside it while the program runs. Copy or
move the two together. Foreign keys are checked, which plain SQLite leaves off.

## Choose the options

Name the options after the path, as in `sql.sqlite.Open("app.db", readers: 4, busy_ms: 2_000)`:

| Option | Meaning |
|---|---|
| `readers` | Connections that read while another one writes. With 0, one connection does everything. |
| `busy_ms` | How long to wait for a lock before failing with `Busy` |
| `stmt_cache` | How many prepared statements each connection keeps |

SQLite has one writer at a time. A `sql.tx_write` holds it until its block ends, so keep slow work, such
as a request to another server, outside.

## Know the differences

- **The clock stands still.** `CURRENT_TIMESTAMP` and `datetime('now')` give the same fixed date every
  time, not the time of day. Read the time in Blood and pass it as a parameter.
- `WITH RECURSIVE` is refused with `sql.Error.Usage`.
- Extensions written in C cannot be loaded. Full-text search with FTS5 and the JSON functions are built
  in.

## Use SQLite's own settings

`Open` also provides the service `sql.sqlite.Sqlite`:

```blood title="settings.blood" deps=sql,sql.sqlite
test "read and set a pragma" {
    provide { sql.sqlite.Memory } {
        sql.sqlite.Sqlite.pragma_exec("user_version = 7")?
        assert sql.sqlite.Sqlite.pragma_i64("user_version")? == 7
    }
}
```

## Test with a database in memory

`sql.sqlite.Memory` is empty each time. `MemoryWith` runs migrations first:

```blood title="setup.blood" deps=sql,sql.sqlite
test "start with tables" {
    let first = sql.Migration {
        version: 1,
        name: "visits",
        up: "CREATE TABLE visit (name TEXT)",
    }
    let options = sql.sqlite.MemoryOptions { migrations: [first] }
    provide { sql.sqlite.MemoryWith(options) } {
        assert sql"SELECT count(*) FROM visit".scalar<i64>()? == 0
    }
}
```
