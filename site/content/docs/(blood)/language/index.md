---
title: The language at a glance
description: Read a small complete program, and know which page explains each part of it.
---

This program sums up a list of expenses. It uses most of what you will write every day.

```blood title="main.blood"
namespace expenses

/// One line of the list.
@derive(Eq, Show)
struct Expense { what: str, cents: u64 }

enum LineError { NoAmount, BadAmount { text: str } }

/// Reads "coffee 350".
fn Expense.parse(line: str) -> Expense fails { LineError } {
    let at = line.find(" ") ?? { fail .NoAmount }
    let text = line[at + 1..].to_owned()
    let cents = std.num.parse_u64(text) ?? { fail .BadAmount(text) }
    Expense { what: line[..at].to_owned(), cents }
}

fn total(items: [Expense]) -> u64 {
    let sum: u64 = 0
    for item in items { sum += item.cents }
    sum
}

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError, LineError } {
    let items: Vec<Expense> = []
    for line in ["coffee 350", "train 1290"] {
        items.push(Expense.parse(line)?)
    }
    std.sys.Stdio.write_out("${items.len()} expenses, ${total(items)} cents\n")?
}

test "reads a line" {
    assert Expense.parse("tea 200")? == Expense { what: "tea", cents: 200 }
}

test "says what is wrong" {
    let result = try Expense.parse("tea two")
    assert result is .Err(.BadAmount(text)) && text == "two"
}
```

```text output
2 expenses, 1640 cents
```

## What each part is

| In the program | Explained in |
|---|---|
| `namespace expenses`, `pub` | [Namespaces and visibility](./namespaces.md) |
| `struct`, `enum`, `Expense.parse` | [Structs and enums](./structs-and-enums.md) |
| `@derive(Eq, Show)` | [Derive](./derive.md) |
| `u64`, `let` | [Values and types](./values.md) |
| `line[at + 1..]`, `find`, `"${...}"` | [Strings and bytes](./strings.md) |
| `Vec`, `push`, `[Expense]` | [Collections](./collections.md) |
| `for`, `??` with a block | [Control flow](./control-flow.md) |
| `is .Err(...)` | [Matching](./matching.md) |
| `to_owned()` | [Cloning](../ownership/cloning.md) |
| `fails`, `fail`, `?`, `try` | [Failures](../effects/failures.md) |
| `needs { std.sys.Stdio }` | [What a signature tells you](../effects/index.md) |
| `test`, `assert` | [Writing tests](../testing/index.md) |

## A few habits

- One statement per line. A line that starts with `.` continues the one before.
- The last expression of a block is its value.
- `//` starts a comment, and `///` starts one that documents what follows.
- Types start with a capital letter, and everything else is `lower_case`.
- `blood fmt` lays out the code, so there is nothing to discuss.
