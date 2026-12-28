---
title: Reading ownership errors
description: Recognize each ownership message, see the kind of code that causes it, and pick the right fix.
---

An ownership error names the rule, the line that breaks it, and often the line that caused it. Here
is a whole one.

```blood title="main.blood" fails=live_view
namespace players

struct Player { name: str, score: u64 }

fn main() {
    let players: Vec<Player> = [Player { name: "Ada", score: 3 }]
    let leader = players[0]
    players.push(Player { name: "Grace", score: 5 })
    let name = leader.name.clone()
}
```

```console output
$ blood check
[access] rejected live_view: cannot mutate or move `players` while view `leader` borrows it (borrowed at expr 6) — finish using `leader` first or `.clone()` it (players:players.main) at main.blood:8:5 (expr 10)
 --> main.blood:8:5
  |
8 |     players.push(Player { name: "Grace", score: 5 })
  |     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ live_view
 at main.blood:7:18 (expr 6)
 --> main.blood:7:18
  |
7 |     let leader = players[0]
  |                  ^^^^^^^^^^ `leader` borrows `players` here
error: 1 definition(s) refused
```

Read it in this order:

1. **The code**, `live_view`, says which rule. The sections below go through them.
2. **The first excerpt** is where the rule breaks.
3. **The second excerpt** is the cause. The fix is as often there as in the first.

When several errors come at once, start with the first. Others may be echoes of it.

## live_view

*Something is being looked at while you change it.*

Find the last use of the view. Then do one of these:

- Move that use above the change.
- Clone the part you need: `let name = players[0].name.clone()`.
- Change through the place, not the view: `players[0].score += 1`.

## use_after_move

*The value was given away on an earlier line.*

```blood fails=use_after_move
fn send(move message: str) { }

fn main() {
    let message = "hello"
    send(move message)
    send(move message) // [!code error]
}
```

- If the function only reads, take `move` out of its signature.
- If it keeps the value, give it `message.clone()` the first time.
- In a loop, give the variable a new value before the next round.

A struct that was moved is gone as a whole. Assigning one of its fields does not bring it back.

## cannot_mutate_immutable_borrow

*The function changes a parameter that it only borrowed to read.*

Write `mut` on the parameter if the caller should see the change. If not, make your own value first:
`let names = names.clone()`.

## convention_mismatch

*The call and the signature disagree about `mut` or `move`.*

For a `mut` parameter, write `mut` at the call. When a parameter you only borrowed is passed to
something that keeps it, such as `push`, the borrow has to become a value: take it with `move`, or
clone it.

## moved_read_param

*The function returns or stores a parameter that it only borrowed.*

```blood fails=moved_read_param
fn or_default(name: str) -> str {
    if name.len() == 0 { return "guest" }
    name // [!code error]
}
```

- `move name: str` if callers are done with it.
- `name.clone()` if they are not.

## view_escapes

*A view would outlive what it looks at.*

```blood fails=view_escapes
struct User { name: str }

fn newest(users: Vec<User>) -> str {
    users[users.len() - 1].name // [!code error]
}
```

- Return a copy: `users[users.len() - 1].name.clone()`.
- Or lend it: change the result to `view str`.

A view of a variable that is created in the function can never be returned. Return the variable.

## move_from_index

*A move would leave a hole in a list.*

Use `remove`, `swap_remove`, `replace` or `take`. See
[Taking something out of a list](./mut-and-move.md#taking-something-out-of-a-list).

## mut_place_empty

*A field was moved out of a `mut` value, and some way out of the function does not put one back.*

Look for an early `return` or a `?` between the move and the assignment. `std.mem.take(mut x)` does
both in one step.

## aliased_loop_source

*The body of a `for` changes the list it is going over.*

Collect the changes and apply them after the loop, or loop over indexes with
`for i in 0..list.len()`.

## aliased_call_arguments and call_aliases

*Two arguments of one call reach the same value, and one of them may change it.*

```blood fails=aliased_call_arguments
fn append(mut to: Vec<u64>, from: Vec<u64>) {
    for n in from { to.push(n) }
}

fn double(mut numbers: Vec<u64>) {
    append(mut numbers, numbers) // [!code error]
}
```

Give one of them a copy: `append(mut numbers, numbers.clone())`.

## linear_not_consumed

*A value that must be closed can be forgotten on some path.*

Put `defer close(move x)` on the line after it is made. See
[Values that must be closed](./linear.md).

## region_escape_return

*A slice leaves the `provide { std.mem.Arena }` block that owns its memory.*

Return `slice.to_vec()`, or finish the work inside the block.

Other messages are on [Common errors](../errors.md).
