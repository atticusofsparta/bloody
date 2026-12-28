---
title: How ownership works
description: Understand who frees a value, who may read it and who may change it, which is what most compiler messages are about.
---

Blood frees memory without a garbage collector and without you calling `free`. The compiler can do
that because every value has exactly one owner, and it checks who uses the value and how.

## One owner

A value belongs to the variable, field or list that holds it. When the owner goes away, so does the
value.

```blood
fn shout(name: str) -> str {
    let loud = "$name!"
    loud.push("!")
    loud
}

test "the caller owns the result" {
    let text = shout("Ada")
    assert text == "Ada!!"
}
```

`shout` owns `loud` until it returns it. From then on `text` owns it, and nothing was copied. If
`shout` returned something else, `loud` would be freed at its closing brace.

## Three ways to use what someone else owns

Every parameter says what the function does with the value it is given.

| Parameter | Meaning | Call |
|---|---|---|
| `x: T` | *Borrows* it to read | `f(x)` |
| `mut x: T` | Borrows it to change | `f(mut x)` |
| `move x: T` | Takes it over | `f(move x)`, or `f(x)` |

```blood
struct Playlist { name: str, songs: Vec<str> }

fn length(p: Playlist) -> u64 { p.songs.len() }

fn add(mut p: Playlist, song: str) { p.songs.push(song.clone()) }

fn into_songs(move p: Playlist) -> Vec<str> { p.songs }

test "read, change, take" {
    let mix = Playlist { name: "Mix", songs: ["Blue"] }
    add(mut mix, "Green")
    assert length(mix) == 2

    let songs = into_songs(move mix)
    assert songs == ["Blue", "Green"]
}
```

After `into_songs(move mix)`, `mix` is gone. Using it is an error, because its songs now belong to
someone else:

```blood fails=use_after_move
fn archive(move names: Vec<str>) { }

fn main() {
    let names: Vec<str> = ["Ada"]
    archive(move names)
    names.push("Grace") // [!code error]
}
```

## The rule about sharing

At any moment a value has either one writer or any number of readers. While a part of it is being
looked at, nobody can change that part.

```blood fails=live_view
let names: Vec<str> = ["Ada"]
let first = names[0] // [!code highlight]
names.push("Grace") // [!code error]
assert first == "Ada"
```

`first` does not hold a copy. It is a *view*: it looks at the element inside `names`. Pushing may
move the list to a new place in memory, and `first` would then point at nothing.

The view lasts only until it is last used. Swap two lines and the program is fine:

```blood
let names: Vec<str> = ["Ada"]
let first = names[0]
assert first == "Ada" // [!code highlight]
names.push("Grace")
```

## What you never write

There are no lifetimes. When a function returns a view, the compiler works out from its body what
the view looks at, and holds the caller to it. There is also no hidden reference counting: if two
places need to keep the same value, you either [clone it](./cloning.md) or use a type made for
[sharing](../concurrency/shared-state.md).

Numbers, `bool` and other small types marked `Copy` are simply copied. None of this applies to them.

## How far the check goes

:::warning[The checker has known gaps]
Blood is pre-alpha, and its ownership checker still accepts some programs that are not safe. A
crash or corrupted memory in ordinary code is a bug in Blood. Its
[security policy](https://github.com/anomalyco/blood/security/policy) says how to report one.
:::

## Next

- [mut and move](./mut-and-move.md): handing values to functions and taking them apart.
- [Views](./views.md): borrowing part of a value, and returning a borrow.
- [Cloning](./cloning.md): when to copy, and which calls copy for you.
- [Values that must be closed](./linear.md): files, tasks and locks.
- [Reading ownership errors](./errors.md): each message, and what to do.
