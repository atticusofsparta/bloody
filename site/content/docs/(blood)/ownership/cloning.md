---
title: Cloning
description: Copy a value when two places must own it, and avoid the copies you do not need.
---

## clone

`.clone()` makes a second, independent value.

```blood
let original: Vec<str> = ["Ada"]
let copy = original.clone()
copy.push("Grace")
assert original.len() == 1 && copy.len() == 2
```

Every type whose parts can be cloned has it. There is nothing to derive. The exceptions are values
that [must be closed](./linear.md) once, such as open files.

Blood never clones behind your back when you assign or pass a value. A copy is a word in the code,
so it can be found and questioned.

## Owning what a view shows

Cloning a view only gives another view of the same thing. To get a value of your own:

| You have | Write |
|---|---|
| `view str`, `view T` | `x.to_owned()` |
| `[T]` | `x.to_vec()` |
| An element, a field or a piece of text: `v[0]`, `u.name`, `s[0..4]` | `x.clone()` |

```blood
struct Report { title: str, rows: Vec<u64> }

fn first_rows(title: view str, rows: [u64]) -> Report {
    Report { title: title.to_owned(), rows: rows[..2].to_vec() }
}

test "keeps its own copy" {
    let all: Vec<u64> = [5, 6, 7]
    let report = first_rows("Sales", all)
    all.clear()
    assert report.title == "Sales" && report.rows == [5, 6]
}
```

## When you do not need one

Before adding `.clone()` to quiet the compiler, go through these in order:

:::steps
### Finish with the view first

If the value is only needed for a moment, move its last use above the line that changes the source.

### Borrow

If a function only reads, let it. `v[i]`, `m.get_view(k)` and a slice all read in place.

### Move

If the old owner is done with the value, hand it over with `move`.

### Swap

To take a value out of a `mut` place, put another in: `std.mem.take(mut x)` or
`v.replace(i, new)?`.

### Clone

If two places really must own the value, clone it.
:::

## Calls that copy for you

Some short names in the standard library return copies. They are convenient, and worth replacing in
a loop.

| Copies | Reads in place |
|---|---|
| `v.get(i)?` | `v[i]`, `v.get_view(i)` |
| `v.slice(a, b)` | `v[a..b]` |
| `v.filter { ... }` | `v.retain { ... }`, a `for` loop |
| `v.find { ... }` | `v.find_index { ... }` |
| `m.lookup(k)`, `m.get(k)?` | `m.get_view(k)` |
| `m.keys()`, `m.values()` | `m.keys_view()`, `m.values_view()` |
| `s.trim()` | `s.trim_view()` |

Names follow a pattern across the library: `as_` and `_view` borrow, `to_` copies, `into_` takes the
value over and reuses its storage, and `from_` builds or checks.

## What a copy costs

Text up to 23 bytes is stored inside the `str` itself, so copying it needs no allocation. Longer
text and lists get new memory, and a list copies every element.

To find the copies that matter in a running program, use
[`blood profile --alloc`](../performance/profiling.md).

## Sharing instead

When several tasks need the same large value, a clone for each is wasteful. `std.sync.Shared<T>`
counts its owners and frees the value with the last one. See
[Shared state](../concurrency/shared-state.md).
