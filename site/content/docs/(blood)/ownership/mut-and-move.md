---
title: mut and move
description: Hand values to functions, take them back, and replace part of a value without copying it.
---

## Changing the caller's value

`mut` appears twice: in the signature, and at the call. Someone who reads the call can see what may
change.

```blood
fn apply_discount(mut cents: u64, percent: u64) {
    cents -= cents * percent / 100
}

test "changes the caller's number" {
    let price: u64 = 2000
    apply_discount(mut price, 25)
    assert price == 1500
}
```

Leaving `mut` out at the call is an error:

```blood cont fails=convention_mismatch
fn checkout() {
    let price: u64 = 2000
    apply_discount(price, 25) // [!code error]
}
```

The value before the dot in a method call is the exception: `list.push(x)` needs no `mut`, although
`push` changes `list`.

You can pass any place that holds a value: a variable, a field such as `mut order.total`, or an
element such as `mut prices[0]`.

## Handing a value over

`move` gives the value to the function. Use it for a function that keeps what it gets.

```blood
struct Inbox { messages: Vec<str> }

fn Inbox.deliver(mut b: Inbox, move message: str) {
    b.messages.push(message)
}

test "delivers without copying" {
    let inbox = Inbox { messages: [] }
    let message = "A long message that is stored on the heap"
    inbox.deliver(move message)
    assert inbox.messages.len() == 1
}
```

A function that only borrows cannot store the value or return it, because it still belongs to the
caller:

```blood fails=convention_mismatch
struct Inbox { messages: Vec<str> }

fn Inbox.deliver(mut b: Inbox, message: str) {
    b.messages.push(message) // [!code error]
}
```

Either write `move message` in the signature, or store a copy with `message.clone()`. If every
caller is done with its message anyway, `move` is the better choice.

### The word is optional at the call

`inbox.deliver(message)` compiles too, and moves `message` just the same. The signature decides, not
the call. Write `move` where a reader might be surprised that the value is gone, and leave it out
where the value is obviously finished with, such as in `return list` or `Row { names }`.

`mut` is different: leaving it out is an error.

## Giving a value back

To change a value you own and pass it on, take it with `move` and return it.

```blood
fn sorted(move names: Vec<str>) -> Vec<str> {
    names.sort()
    names
}

test "sorts and hands back" {
    let names = sorted(["Grace", "Ada"])
    assert names == ["Ada", "Grace"]
}
```

## Taking a value apart

You can move one field out of a struct you own:

```blood
struct Upload { name: str, data: Vec<u8> }

fn store(move u: Upload) -> (str, u64) {
    let data = move u.data
    (move u.name, data.len())
}

test "takes the fields" {
    let (name, size) = store(Upload { name: "a.png", data: [1, 2, 3] })
    assert name == "a.png" && size == 3
}
```

In a `mut` parameter you may move a field out too, as long as you put a new value in before the
function ends.

```blood
struct Buffer { lines: Vec<str> }

fn Buffer.flush(mut b: Buffer) -> Vec<str> {
    let lines = move b.lines
    b.lines = [] // [!code highlight]
    lines
}

test "leaves an empty buffer" {
    let b = Buffer { lines: ["one", "two"] }
    assert b.flush().len() == 2
    assert b.lines.is_empty()
}
```

Without the highlighted line the caller would be left with a hole, and the compiler says so:

```blood fails=mut_place_empty
struct Buffer { lines: Vec<str> }

fn Buffer.flush(mut b: Buffer) -> Vec<str> {
    move b.lines // [!code error]
}
```

## Taking something out of a list

A list cannot have a hole, so an element cannot be moved out by its index:

```blood fails=move_from_index
let names: Vec<str> = ["Ada", "Grace"]
let first = move names[0] // [!code error]
assert first == "Ada"
```

| To | Write |
|---|---|
| Take an element and close the gap | `names.remove(0)?` or `names.swap_remove(0)?` |
| Put another in its place, and get the old one | `names.replace(0, "Alan")?` |
| Leave an empty value there, and get the old one | `names.take(0)?` |
| Take the elements one by one | `for name in move names { ... }` |
| Only look at it | `names[0]` |

```blood
let names: Vec<str> = ["Ada", "Grace"]
let first = names.replace(0, "Alan")?
assert first == "Ada"
assert names == ["Alan", "Grace"]
```

For a variable or field instead of an element, use `std.mem.replace(mut x, new)` and
`std.mem.take(mut x)`.
