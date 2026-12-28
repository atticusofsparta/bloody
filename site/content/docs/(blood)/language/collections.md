---
title: Collections
description: Store values in lists, maps and sets, and choose between borrowing, copying and failing when you read one.
---

`Vec`, `Map` and `Set` need no import.

## Vec

A `Vec<T>` is a list that grows. `[...]` makes one.

```blood
let scores: Vec<u64> = [70, 95]
scores.push(80)
scores.sort()
assert scores == [70, 80, 95]
assert scores.len() == 3
assert scores.contains(80)
```

`[]` is an empty list. It needs a type from somewhere: an annotation, or the first thing you push.

The brackets make a `Vec` where one is expected, as after `Vec<u64>` here. Without that they make a
[fixed-size array](#arrays-and-slices), which cannot grow.

### Reading an element

There are four ways to read, and they differ in what happens when the element is missing and whether
you get a copy.

| Call | Gives | When there is none |
|---|---|---|
| `v[i]` | The element, borrowed | Traps with `bounds_check` |
| `v.get_view(i)` | An `Option` that borrows | `.None` |
| `v.get_cloned(i)` | An `Option` with a copy | `.None` |
| `v.get(i)?` | A copy | Fails with `NotFound` |

```blood
let names: Vec<str> = ["Ada", "Grace"]
assert names[0] == "Ada"
assert names.get_view(5) is .None
assert (names.get(5) ?? "nobody") == "nobody"

if names.get_view(1) is .Some(name) {
    assert name.len() == 5
}
```

Use `v[i]` when the index is right by construction, such as inside `for i in 0..v.len()`. Use
`get_view` for an index that came from outside.

There is no `first()` or `last()`. Write `v.get_view(0)`.

### Changing a list

```blood
let queue: Vec<str> = ["a", "b", "c", "d"]
assert queue.pop()? == "d"
assert queue.remove(0)? == "a"
queue.insert(1, "x")?
assert queue == ["b", "x", "c"]

queue[0] = "z"
queue.reverse()
assert queue == ["c", "x", "z"]
```

`remove` keeps the order and shifts everything after it. `swap_remove` fills the gap with the last
element, which is quicker and changes the order. `pop`, `remove` and `insert` fail with `NotFound`
when the place does not exist.

### Working with a whole list

```blood
let prices: Vec<u64> = [120, 40, 260]
assert prices.any({ p => p > 200 })
assert prices.map({ p => p / 10 }) == [12, 4, 26]
assert prices.filter({ p => p < 200 }) == [120, 40]
assert prices.fold(0u64, { sum, p => sum + p }) == 420

prices.retain { p => p >= 100 }
prices.sort_by { a, b => b.cmp(a) }
assert prices == [260, 120]
```

`filter` copies what it keeps into a new list, and `retain` drops the rest in place. The part in
braces is a [closure](./closures.md).

## Map

```blood
let ages: Map<str, u64> = Map.new()
ages.insert("Ada", 36)
ages.insert("Grace", 45)
ages.insert("Ada", 37)

assert ages.len() == 2
assert ages.contains("Ada")
assert (ages.lookup("Ada") ?? 0) == 37
assert ages.lookup("Alan") is .None
```

| Call | Gives |
|---|---|
| `m.get_view(k)` | An `Option` that borrows the value |
| `m.lookup(k)`, `m.get_cloned(k)` | An `Option` with a copy |
| `m.get(k)?` | A copy, or fails with `NotFound` |
| `m.remove(k)` | An `Option` with the value that was there |

Brackets do not work on a map: there is no `m["Ada"]`.

To change a value, or start one, in a single step:

```blood
let words: Vec<str> = ["to", "be", "or", "not", "to", "be"]
let counts: Map<str, u64> = Map.new()
for word in words {
    let _ = counts.update_or_insert(word.clone(), { => 1 }, { mut n => n += 1 })
}
assert (counts.lookup("to") ?? 0) == 2
assert (counts.lookup("or") ?? 0) == 1
```

To visit everything, use `for_each`, or loop over the keys. A `Map` cannot go in a `for` by itself.

```blood
let stock: Map<str, u64> = Map.new()
stock.insert("pens", 12)
stock.insert("ink", 3)

let total: u64 = 0
stock.for_each { name, n => total += n }
assert total == 15

let names: Vec<str> = []
for name in stock.keys_view() { names.push(name.clone()) }
assert names == ["pens", "ink"]
```

A map keeps the order you inserted in, until you remove something. `shift_remove` removes and keeps
the order. `std.OrderedMap` always keeps it.

A key needs `Eq` and `Hash`. Numbers and `str` have them. For your own type,
[derive them](./derive.md).

:::warning[Keys from strangers]
`Map` and `Set` use a fast hash with no random seed. Someone who can choose the keys can choose ones
that make lookups slow. For keys that come from users or the network, use `std.SecureMap`.
:::

## Set

```blood
let seen: Set<str> = Set.new()
assert seen.insert("a")
assert !seen.insert("a")
assert seen.contains("a") && seen.len() == 1
```

`insert` tells you whether the value was new.

## Arrays and slices

`[T; N]` is an array of a fixed length, stored in place. `[T]` is a slice: it borrows a run of
elements from an array or a `Vec`.

```blood
fn largest(numbers: [u64]) -> u64 {
    let best: u64 = 0
    for n in numbers { if n > best { best = n } }
    best
}

test "borrows part of a list" {
    let temps: Vec<u64> = [12, 31, 18, 9]
    assert largest(temps) == 31
    assert largest(temps[2..]) == 18
    let fixed: [u64; 3] = [4, 8, 6]
    assert largest(fixed) == 8
}
```

Take a slice when a function only reads a list. It then accepts all of these.

## Other collections

| Type | For |
|---|---|
| `std.VecDeque<T>` | Taking from both ends |
| `std.OrderedMap<K, V>` | A map that keeps its order after removals |
| `std.SecureMap<K, V>` | Keys that you do not control |
