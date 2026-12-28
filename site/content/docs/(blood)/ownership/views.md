---
title: Views
description: Look at part of a value without copying it, and return or store that look.
---

A view is a borrow you can hold in a variable. It costs nothing to make, and it keeps the value it
looks at from changing for as long as the view is used.

## Making one

Reading an element or taking a slice gives a view.

```blood
let names: Vec<str> = ["Ada", "Grace", "Alan"]
let second = names[1]
let last_two = names[1..]
assert second == "Grace"
assert last_two.len() == 2
```

| View | Looks at | Made by |
|---|---|---|
| `view T` | One value | `v[i]`, `m.get_view(k)`, a field of a borrowed value |
| `view str` | Text | `let t: view str = s[0..4]`, `s.trim_view()` |
| `[T]` | A run of elements | `v[1..3]`, `v.view_of()` |

For text, write the type. `let t = s[0..4]` makes a `str` of its own, which may copy.

## How long it lasts

A view lasts until the last line that uses it. After that, the value can change again.

```blood
let names: Vec<str> = ["Ada", "Grace"]
let first = names[0]
let size = first.len() // [!code highlight]
names.push("Alan")
assert size == 3
```

A view of one field leaves the other fields free:

```blood
struct Player { name: str, score: u64 }

test "scores while the name is on screen" {
    let p = Player { name: "Ada", score: 1 }
    let title: view str = p.name
    p.score += 10 // [!code highlight]
    assert title == "Ada" && p.score == 11
}
```

Calls are checked just as finely. The compiler knows which fields a function changes, so a view of
`p.name` survives a call that only changes `p.score`.

```blood
struct Player { name: str, score: u64 }

fn win(mut p: Player) { p.score += 100 }

fn rename(mut p: Player) { p.name = "winner" }

test "win leaves the name alone" {
    let p = Player { name: "Ada", score: 1 }
    let title: view str = p.name
    win(mut p)
    assert title == "Ada"
    rename(mut p)
    assert p.name == "winner"
}
```

## Returning a view

`-> view T` lends part of an argument back to the caller. The caller's value stays locked while it
uses the result.

```blood
/// The part of `line` before the first space.
fn first_word(line: str) -> view str {
    let end = line.find(" ") ?? line.len()
    line[0..end]
}

test "lends the first word" {
    let line = "GET /index.html"
    assert first_word(line) == "GET"
}
```

You do not say which argument the result looks at, or for how long. The compiler reads that from the
body. Here the result may look at either argument, so both stay locked:

```blood
fn longer(a: view str, b: view str) -> view str {
    if a.len() >= b.len() { a } else { b }
}

test "the longer one" {
    let left = "blue"
    let right = "green"
    assert longer(left, right) == "green"
}
```

What a function made itself cannot be lent out, because it is freed when the function ends. Return
the value instead:

```blood fails=view_escapes
fn label(n: u64) -> view str {
    let text = "row "
    text.push_u64(n)
    let result: view str = text
    result // [!code error]
}
```

## Maybe a view

`Option<view T>` is how to lend something that may not be there.

```blood
struct User { id: u64, name: str }

fn find(users: Vec<User>, id: u64) -> Option<view User> {
    for i in 0..users.len() {
        if users[i].id == id { return .Some(users[i]) }
    }
    .None
}

test "finds a user without copying" {
    let users: Vec<User> = [User { id: 4, name: "Ada" }]
    assert find(users, 4) is .Some(user) && user.name == "Ada"
    assert find(users, 5) is .None
}
```

The loop goes over indexes because the variable of a `for user in users` loop belongs to the loop. A
view of it cannot be returned, and a view of `users[i]` can.

## Keeping a view in a struct

Give the field the type `view str` or `view T`. There is no lifetime to declare on the struct.

```blood
struct Request { method: view str, path: view str }

fn parse(line: view str) -> Request {
    let space = line.find(" ") ?? line.len()
    let path_at = std.num.min(space + 1, line.len())
    Request { method: line[0..space], path: line[path_at..] }
}

test "the parts look into the line" {
    let line = "GET /index.html"
    let request = parse(line)
    assert request.method == "GET"
    assert request.path == "/index.html"
}
```

`line` cannot change while `request` is in use, also after `request` moves somewhere else. That
suits a value that lives briefly. For one that is kept, store a `str` and clone.

## Memory for a short while

`std.mem.Arena` gives memory that is freed all at once at the end of a block. Slices made in it
cannot leave.

```blood
fn sum_of_squares(count: u64) -> u64 {
    provide { std.mem.Arena } {
        let squares = std.slice.new<u64>(count, 0)
        for i in 0..count { squares[i] = i * i }
        let sum: u64 = 0
        for s in squares { sum += s }
        sum
    }
}

test "uses scratch memory" {
    assert sum_of_squares(4) == 14
}
```

Returning `squares` itself would be refused with `region_escape_return`.
