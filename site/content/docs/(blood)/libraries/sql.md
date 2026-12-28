---
title: SQL databases
description: Query a database with checked parameters, typed rows, transactions and migrations.
icon: database
---

After this page you can read and write a SQL database from Blood, and test that code against a database in
memory.

```add
sql
sql.sqlite
```

`sql` holds the queries and types and works the same for every database. A second package connects to a
real one: [`sql.sqlite`](./sqlite.md) or [`sql.pg`](./postgresql.md). The examples here use SQLite in
memory, which needs no setup.

## Create the tables

A migration is a numbered change to the tables. `sql.migrate` applies those that are not there yet, each
in a transaction, and remembers them in the database:

```blood title="tasks.blood" deps=sql,sql.sqlite
namespace tasks

pub fn migrations() -> Vec<sql.Migration> {
    [
        sql.Migration { version: 1, name: "tasks", up: """
            CREATE TABLE task (
                id INTEGER PRIMARY KEY,
                title TEXT NOT NULL,
                done INTEGER NOT NULL DEFAULT 0,
                due TEXT
            )
            """ },
        sql.Migration {
            version: 2,
            name: "find by date",
            up: "CREATE INDEX task_due ON task (due)",
        },
    ]
}
```

Add new versions at the end. Never edit one that has run somewhere: `sql.migrate` compares a checksum and
fails with `MigrationMismatch`.

## Read rows into a struct

Derive `sql.Row` on a struct with one field for each column. A column that may be `NULL` is an `Option`:

```blood title="tasks.blood" cont
@derive(sql.Row, Eq, Show)
pub struct Task { id: i64, title: str, done: bool, due: Option<str> }

pub fn open_tasks(before: str) -> Vec<Task> needs { sql.Db } fails { sql.Error } {
    let query = sql"SELECT id, title, done, due FROM task
        WHERE done = 0 AND due < $before ORDER BY due"
    query.query_as<Task>()?
}

pub fn task(id: i64) -> Option<Task> needs { sql.Db } fails { sql.Error } {
    sql"SELECT id, title, done, due FROM task WHERE id = $id".query_opt<Task>()?
}

pub fn count() -> i64 needs { sql.Db } fails { sql.Error } {
    sql"SELECT count(*) FROM task".scalar<i64>()?
}
```

A `$name` inside `sql"..."` is a parameter. Its value travels apart from the text of the query, so what a
user types can never become SQL.

`query_as` returns every row, `query_one` fails without a row, and `query_opt` returns `.None`.

## Insert and update

`returning_one` runs a statement with `RETURNING` and gives you the row it wrote. `exec` returns the
number of rows it changed:

```blood title="tasks.blood" cont
pub fn add(title: str, due: Option<str>) -> Task needs { sql.Db } fails { sql.Error } {
    let query = sql"INSERT INTO task (title, due) VALUES ($title, $due)
        RETURNING id, title, done, due"
    query.returning_one<Task>()?
}

pub fn finish(id: i64) -> bool needs { sql.Db } fails { sql.Error } {
    sql"UPDATE task SET done = 1 WHERE id = $id".exec()? == 1
}
```

## Change several things or none

`sql.tx_write` starts a transaction and commits when the block ends. A failure inside rolls everything
back. Use the `tx` you get, not the database around it:

```blood title="tasks.blood" cont
/// Replaces one task with several smaller ones.
pub fn split(id: i64, titles: [str]) needs { sql.Db } fails { sql.Error } {
    sql.tx_write { tx =>
        let query = sql"SELECT id, title, done, due FROM task WHERE id = $id"
        let due = tx.query_one<Task>(query)?.due
        for title in titles {
            let _ = tx.exec(sql"INSERT INTO task (title, due) VALUES ($title, $due)")?
        }
        let _ = tx.exec(sql"DELETE FROM task WHERE id = $id")?
    }?
}
```

For a transaction that only reads, `sql.tx` is enough. `sql.tx_retry_write` runs the block again when the
database was busy.

## Test against a database in memory

```blood title="tasks.blood" cont
test "a task is split" {
    provide { sql.sqlite.Memory } {
        assert sql.migrate(migrations())? == 2
        let big = add("Move house", .Some("2027-03-01"))?
        split(big.id, ["Pack", "Rent a van"])?

        let titles = [task.title.clone() for task in open_tasks("2028-01-01")?]
        assert titles == ["Pack", "Rent a van"]
        assert task(big.id)? is .None
    }
}

test "a failure changes nothing" {
    provide { sql.sqlite.Memory } {
        let _ = sql.migrate(migrations())?
        assert (try split(99, ["Pack"])) is .Err(.NotFound)
        assert count()? == 0
    }
}
```

## Build a query from parts

A query inside a query becomes part of it, with its parameters. Helpers put optional parts together:

```blood title="tasks.blood" cont
pub fn search(words: Option<str>, ids: Vec<i64>) -> Vec<Task>
    needs { sql.Db } fails { sql.Error }
{
    let conditions: Vec<sql.Query> = [sql"done = 0"]
    if words is .Some(text) {
        let pattern = "%$text%"
        conditions.push(sql"title LIKE $pattern")
    }
    if ids.len() > 0 { conditions.push(sql"id IN ${sql.list(ids)}") }
    let query = sql"SELECT id, title, done, due FROM task
        ${sql.where_all(conditions)} ORDER BY id"
    query.query_as<Task>()?
}

test "optional conditions" {
    provide { sql.sqlite.Memory } {
        let _ = sql.migrate(migrations())?
        for title in ["Buy tea", "Buy cups", "Read"] { let _ = add(title, .None)? }
        assert search(.Some("Buy"), [])?.len() == 2
        assert search(.None, [2, 3])?.len() == 2
    }
}
```

`sql.list` writes the values of an `IN`. Names of tables and columns cannot be parameters. When one is not fixed, `sql.ident(name)` checks and
quotes it.

## Errors

`sql.Error` says what kind of failure it was, the same for every database: `UniqueViolation`,
`ForeignKeyViolation`, `Busy`, `Timeout`, `Connection`, `NotFound`, `Syntax` and a few more. Match on the
ones you can answer:

```blood title="tasks.blood" cont
pub fn add_with_id(id: i64, title: str) -> bool needs { sql.Db } fails { sql.Error } {
    try {
        let _ = sql"INSERT INTO task (id, title) VALUES ($id, $title)".exec()?
        true
    } catch {
        sql.Error.UniqueViolation => false,
        _ => ?,
    }
}

test "an id is used once" {
    provide { sql.sqlite.Memory } {
        let _ = sql.migrate(migrations())?
        assert add_with_id(7, "First")? && !add_with_id(7, "Second")?
    }
}
```
