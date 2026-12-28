---
title: Common errors
description: Find the message you got, what it means, and the usual fix.
icon: bug
---

A compiler message has the stage that found the problem, a code, an explanation, and the place:

```blood title="main.blood" fails=untyped_literal
namespace ex

fn main() {
    let count = 3
}
```

```console output
$ blood check
[check] rejected untyped_literal: ... at main.blood:4:17 (expr 1)
...
```

Search this page for the code, here `untyped_literal`. Fix the first error first: later ones are
often caused by it.

## Names and types

### untyped_literal

*A number has no type yet.* Nothing says whether `3` is a `u64` or something else.

```blood
let count: u64 = 3
let size = 3u64
assert count == size
```

### unbound_name

*Nothing has this name here.* Usually it is one of these:

- A typing mistake. The message suggests names that are close.
- A name from another namespace, written without its full path: `std.num.min`, not `min`.
- Something `priv` in another namespace.
- A variant without its dot: write `.Some(x)`, not `Some(x)`.

### dot_call

*The type has no such method.* The message lists some that it has. Find others with
`blood map --sig 'std.Vec.*'`. Methods from other languages often have another name here:

| You wrote | Write |
|---|---|
| `s.length`, `s.size()` | `s.len()` |
| `v.append(x)`, `v.add(x)` | `v.push(x)` |
| `v.first()` | `v.get_view(0)` |
| `v.iter().map(f)` | `v.map { x => f(x) }` |
| `m.set(k, v)`, `m.put(k, v)` | `m.insert(k, v)` |
| `s.to_string()`, `s.to_owned()` on a `str` | `s.clone()` |
| `o.unwrap()` | `o ?? other`, `o.get()?`, or `if o is .Some(x)` |

### type_mismatch

*Two sides that must have one type do not.* Numbers never convert by themselves:

```blood fails=type_mismatch
fn total(count: u32, price: u64) -> u64 {
    count * price // [!code error]
}
```

Convert one side: `count.to_u64() * price`.

Another cause is a function whose last line has a value although it should return nothing. Put `()`
on a line of its own at the end.

### trait_impl

*The type lacks something that this line needs.* Comparing with `==` needs `Eq`, `"$x"` needs `Show`,
and a map key needs `Eq` and `Hash`. Add them with [`@derive`](./language/derive.md):

```blood fails=trait_impl
struct Point { x: u64 }

fn same(a: Point, b: Point) -> bool {
    a == b // [!code error]
}
```

It also appears when you loop over something that is not a list or a range, such as a `Map`.

### A type is still open

*Nothing says what a generic value holds.* The message has a name such as `?0` in it, or the code
`type_argument`. Give the variable a type:

```blood fails=type_mismatch
let names = Vec.new() // [!code error]
```

```blood
let names: Vec<str> = Vec.new()
assert names.is_empty()
```

### duplicate_definition

*Two things in a namespace have one name.* A test counts too: `test "total"` next to `fn total` is
refused.

### syntax_error on a normal word

Some words are taken, among them `region`, `recur`, `self` and `test`. Choose another name, or write
`r#region`.

### unsupported ... and not_built_yet

*Blood reads this, and cannot compile it yet.* It is not your mistake. The common ones are brackets on
a map, `m[key]`, and calling a function in a field directly, `(x.f)(1)`. Use `m.get_view(key)`, and
`let f = x.f` first.

## Choices

### non_exhaustive_match

*A `match` or `catch` leaves a case out.* Add an arm for it. `_ => ...` covers the rest, and gives up
the reminder when a new case is added.

### refutable_let

*A `let` pattern may not fit.* Say what to do then:

```blood
fn first_word(words: Vec<str>) -> str {
    let .Some(word) = words.get_view(0) else { return "" }
    word.clone()
}

test "first word" {
    assert first_word(["a", "b"]) == "a" && first_word([]) == ""
}
```

## Effects

### service_wiring

*The code uses something from outside, and nobody said it may.* In a function, add it to `needs`. In
a test, supply it with `provide`.

```blood fails=service_wiring
fn greet() {
    std.sys.Stdio.eprintln("hello") // [!code error]
}
```

### unhandled_failure

*A call can fail, or a `fail` names an error, and nothing deals with that.* List the error in `fails`
and put `?` after the call. Or handle it here with `??` or `try`. See
[Failures](./effects/failures.md).

### missing_provider

*A layer in your `provide` needs another service.* Add a layer for that one to the same `provide`.

## Ownership

These have a page of their own: [Reading ownership errors](./ownership/errors.md).

| Code | In short |
|---|---|
| `live_view` | You change a value while something still looks at it |
| `use_after_move` | You gave the value away earlier |
| `moved_read_param` | You return a value that you only borrowed |
| `view_escapes` | You keep a view longer than what it looks at |
| `convention_mismatch` | `mut` or `move` is missing |
| `linear_not_consumed` | Something is never closed |

### unsupported closure

*A closure is stored in a variable or a field, and uses outside variables.* Pass it directly to the
call that needs it. See [Closures](./language/closures.md).

## When the program stops

A *trap* stops the program and names its reason. It means a mistake in the code, so there is nothing
to catch.

| Message | Meaning | Usual fix |
|---|---|---|
| `bounds_check` | An index past the end | `v.get_view(i)`, and handle `.None` |
| `integer_overflow` | A result does not fit its type | A larger type, or `checked_add` |
| `division_by_zero` | | Check the divisor first |
| `requires_violation` | A caller broke the function's rule | Fix the caller that the message names |
| `ensures_violation` | The function broke its own promise | Fix the function |
| `assertion_failed`, `assert failed` | An `assert` was false | |
| `utf8_boundary` | A slice cuts a character in half | Slice at a position that `find` gave |

```blood traps=bounds_check
let numbers: Vec<u64> = [1, 2, 3]
let at = numbers.len()
assert numbers[at] == 3 // [!code error]
```

`u64` cannot go below zero, so `a - b` traps with `integer_overflow` when `b` is larger. That is the
most common one.

A program that traps ends with status 101, and one that `fail`s out of `main` with status 1.

## The project itself

| Message | Do |
|---|---|
| `no Blood workspace or package found` | Run the command inside the project's folder |
| `no matching tests` | Check the name after `-k`, or that the file ends in `.blood` |
| A package needs a grant | Read what it asks for, then add the line that the message shows |
| `store_error`, or a complaint about `.blood/` | Delete the `.blood` folder. Blood makes it again |
| `internal_error` | A bug in Blood. Report it with the code that causes it |

## Still stuck

- `blood show --docs NAME` explains one function or type.
- `blood guide TOPIC` prints a short guide. `blood guide` lists the topics.
- The tests in Blood's own repository use nearly every feature. Search them for the name you are
  fighting with.
