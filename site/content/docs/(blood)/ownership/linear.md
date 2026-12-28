---
title: Values that must be closed
description: Work with files, tasks and other values that the compiler will not let you forget.
---

Most values can simply go out of scope. An open file cannot: someone has to close it, and closing
can fail. Blood marks such types `linear`. A linear value must be used up exactly once.

## Closing a file

```blood
fn first_byte(path: str) -> Option<u8> needs { std.sys.Fs } fails { std.sys.IoError } {
    let file = std.sys.Fs.open(path, .Read)?
    defer std.sys.Fs.close_quiet(move file) // [!code highlight]
    let buffer = std.bytes.Bytes.new()
    let count = std.sys.Fs.read_at(file, 0, 1, mut buffer)?
    if count == 0 { return .None }
    .Some(buffer.view_of()[0])
}

test "reads one byte" {
    provide { std.sys.MemFs } {
        std.sys.write_text("note.txt", "hi")?
        assert first_byte("note.txt")? == .Some('h')
    }
}
```

`open` gives a `std.os.Fd`, which is linear. `defer` runs its line when the function is left, by
`return`, by `?` or at the end. It counts as using up `file`, so every path is covered.

Without it, the program does not compile:

```blood fails=linear_not_consumed
fn touch(path: str) needs { std.sys.Fs } fails { std.sys.IoError } {
    let file = std.sys.Fs.open(path, .Append)? // [!code error]
}
```

For whole files you rarely need this. `std.sys.Fs.read_text(path)?` opens, reads and closes.

## Your own linear type

Write `linear` before `struct` or `enum` for something that must be finished, such as a transaction
that must be committed or rolled back.

```blood
linear struct Transaction { table: str, rows: Vec<u64> }

fn Transaction.begin(table: str) -> Transaction {
    Transaction { table: table.clone(), rows: [] }
}

fn Transaction.add(mut t: Transaction, row: u64) { t.rows.push(row) }

fn Transaction.commit(move t: Transaction) -> u64 {
    let Transaction { table: _, rows } = move t // [!code highlight]
    rows.len()
}

fn Transaction.roll_back(move t: Transaction) {
    let Transaction { .. } = move t
}

test "ends one way or the other" {
    let t = Transaction.begin("users")
    t.add(7)
    assert t.commit() == 1

    let other = Transaction.begin("users")
    other.roll_back()
}
```

Taking the struct apart with `let Transaction { .. } = move t` is what uses it up. Only code in the
type's own namespace can do that, or build one. Everyone else has to go through your functions, so
`commit` and `roll_back` are the only ways out.

A linear value cannot be cloned, and using it twice is `use_after_move`.

## Optional and listed linear values

A linear value inside an `Option` must be used up too. `match move` takes the option apart:

```blood
fn close_if_open(move file: Option<std.os.Fd>) needs { std.sys.Fs } {
    match move file {
        .Some(fd) => std.sys.Fs.close_quiet(move fd)
        .None => ()
    }
}

test "closes when there is one" {
    provide { std.sys.MemFs } {
        std.sys.write_text("a.txt", "a")?
        close_if_open(.Some(std.sys.Fs.open("a.txt", .Read)?))
        close_if_open(.None)
    }
}
```

A generic function accepts linear values only if it says so, with `T: ?Discard`. That is why some
list functions come in a second version for them, such as `Vec.new_linear` and `Vec.pop_linear`.

## The linear types you will meet

| Type | Used up by |
|---|---|
| `std.os.Fd`, an open file or socket | `std.sys.Fs.close(move fd)?`, `close_quiet(move fd)` |
| `Task<T, E>`, a running task | `join`, `join_ok`, `cancel` |
| `std.sync.Shared<T>` | `Shared.release(move s)` |
| `std.sync.Channel<T>` | `Channel.release(move ch)` |
| `std.r#test.TempDir` | `close(move dir)?` |

[Cleaning up](../effects/cleanup.md) has more on `defer`, and on cleanup that can fail.
