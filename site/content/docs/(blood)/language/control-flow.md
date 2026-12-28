---
title: Control flow
description: Branch with if, and loop over ranges, collections and your own state.
---

## if

`if` is an expression. It gives a value, so it also does the job of `?:` in other languages.

```blood
let stock: u64 = 3
let label = if stock == 0 { "sold out" } else if stock < 5 { "low" } else { "in stock" }
assert label == "low"
```

The condition is a `bool` and takes no parentheses. Numbers and options are not true or false by
themselves: write `n != 0` or `x is .Some(_)`.

`&&`, `||` and `!` work as in other languages, and stop as soon as the answer is known.

## for

```blood
let sum: u64 = 0
for i in 0..4 { sum += i }
assert sum == 6

for i in 1..=4 { sum += i }
assert sum == 16
```

`0..4` stops before 4, and `1..=4` includes it.

Looping over a list lends you each element:

```blood
let names: Vec<str> = ["Ada", "Grace"]
let letters: u64 = 0
for name in names { letters += name.len() }
assert letters == 8 && names.len() == 2
```

Say `mut` to change the elements where they are, or `move` to take them out of the list and keep
them:

```blood
let prices: Vec<u64> = [100, 200]
for p in mut prices { p += 5 }
assert prices == [105, 205]

let kept: Vec<str> = []
let names: Vec<str> = ["Ada", "", "Grace"]
for name in move names {
    if name.len() > 0 { kept.push(name) }
}
assert kept == ["Ada", "Grace"]
```

While a loop runs over a list, its body cannot add to or remove from that list:

```blood fails=aliased_loop_source
let queue: Vec<u64> = [1, 2]
for n in queue {
    queue.push(n) // [!code error]
}
```

To visit indexes, loop over `0..names.len()`.

## Lists from loops

A comprehension builds a list in one expression.

```blood
let squares = [n * n for n in 0..5u64 if n % 2 == 0]
assert squares == [0, 4, 16]
```

## while

```blood
let n: u64 = 40
let halvings: u64 = 0
while n > 1 {
    n /= 2
    halvings += 1
}
assert halvings == 5
```

A pattern in the condition keeps going for as long as it fits:

```blood
let stack: Vec<u64> = [1, 2, 3]
let popped: Vec<u64> = []
while stack.try_pop() is .Some(top) { popped.push(top) }
assert popped == [3, 2, 1]
```

## break, continue and a value from a loop

`break` ends the nearest loop and `continue` starts its next round. A `for` can also give a value:
`break` with the answer, and `else` for when nothing was found.

```blood
fn index_of(names: Vec<str>, wanted: str) -> Option<u64> {
    for i in 0..names.len() {
        if names[i] == wanted { break .Some(i) }
    } else {
        .None
    }
}

test "finds an index" {
    assert index_of(["a", "b"], "b") == .Some(1)
    assert index_of(["a", "b"], "z") == .None
}
```

## loop with state

`loop` names its own variables. `continue(...)` starts the next round with new values for all of
them, and `break` ends with the answer.

```blood
fn digits(n: u64) -> u64 {
    loop (left: u64 = n, count: u64 = 1) {
        if left < 10 { break count }
        continue(left / 10, count + 1)
    }
}

test "counts digits" {
    assert digits(7) == 1
    assert digits(90210) == 5
}
```

This is the way to write what would be a tail-recursive function elsewhere. Blood does not promise
to turn a last call into a jump, so deep recursion can run out of stack and this cannot.

Every path through the body must end in `continue(...)`, `break` or `return`. A plain `loop { }`
without variables needs a `break` or a `return` somewhere inside, or it is refused.
