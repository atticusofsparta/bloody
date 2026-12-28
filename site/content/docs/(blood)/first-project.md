---
title: Build a first project
description: Write a small command line program with tests, step by step, and turn it into one file you can give away.
icon: rocket
---

You are going to build `spend`. It reads a list of what you paid for, and prints how much went to
each category. It takes about 20 minutes, and uses the parts of Blood you will need every day.

:::steps
### Create the project

```sh
blood new spend
cd spend
blood test
```

You get a folder with `package.blood`, which names the package and its starting point, and
`main.blood`, with a greeting and a test for it. Everything you write in this folder belongs to the
package. There is no list of files to keep.

### Write one function and its tests

Amounts are written like `12.50`. Fractions of money do not belong in floating point, so the program
counts cents. Make a new file:

```blood title="ledger.blood" traps=assert
namespace spend

struct BadAmount { text: str }

/// "12.50" is 1250 cents, and "12" is 1200.
fn parse_cents(text: str) -> u64 fails { BadAmount } {
    let dot = text.find(".") ?? text.len()
    let whole = std.num.parse_u64(text[..dot]) ?? {
        fail BadAmount { text: text.clone() }
    }
    if dot == text.len() { return whole * 100 }
    let part = std.num.parse_u64(text[dot + 1..]) ?? {
        fail BadAmount { text: text.clone() }
    }
    whole * 100 + part
}

test "reads whole and split amounts" {
    assert parse_cents("12")? == 1200
    assert parse_cents("12.50")? == 1250
    assert parse_cents("0.5")? == 50
}
```

A few things to notice:

- `fails { BadAmount }` says how the function can go wrong. `fail` does it.
- `??` gives another value when something is missing or fails. Here the other value is to give up.
- `let` needs no type when the value makes it clear.

Run `blood test`. The first two lines pass and the third does not:

```text
5 != 50
```

The two numbers are what `parse_cents` gave and what you expected. "0.5" is fifty cents, and the
function took the 5 as it stood.

### Fix it

An amount has two digits after the dot, or one, which then counts tens. Anything else is a mistake
in the file. Change the end of the function, and add a test for the mistakes:

```blood title="ledger.blood"
namespace spend

struct BadAmount { text: str }

/// "12.50" is 1250 cents, "12.5" is too, and "12" is 1200.
fn parse_cents(text: str) -> u64 fails { BadAmount } {
    let dot = text.find(".") ?? text.len()
    let whole = std.num.parse_u64(text[..dot]) ?? {
        fail BadAmount { text: text.clone() }
    }
    if dot == text.len() { return whole * 100 }
    let part = std.num.parse_u64(text[dot + 1..]) ?? {
        fail BadAmount { text: text.clone() }
    }
    match text.len() - dot - 1 { // [!code highlight:5]
        1 => whole * 100 + part * 10
        2 => whole * 100 + part
        _ => fail BadAmount { text: text.clone() }
    }
}

test "reads whole and split amounts" {
    assert parse_cents("12")? == 1200
    assert parse_cents("12.50")? == 1250
    assert parse_cents("0.5")? == 50
}

test "refuses what is not an amount" {
    for text in ["", "x", "1.234", "-3"] {
        let result = try parse_cents(text)
        assert result is .Err(_)
    }
}
```

Run `blood test` again. `blood check` is quicker when you only want to know whether the code is
right, and not yet whether it works.

### Read a line

A line has a date, a category and an amount: `2026-03-02 food 12.50`. Add this to `ledger.blood`:

```blood title="ledger.blood" cont
@derive(Eq, Show)
struct Entry { date: str, category: str, cents: u64 }

enum LineError { WrongShape { line: str }, WrongAmount { text: str } }

fn parse_line(line: str) -> Entry fails { LineError } {
    let words = line.split(" ")
    if words.len() != 3 { fail .WrongShape(line.clone()) }
    let cents = try { parse_cents(words[2])? } catch {
        BadAmount { text } => fail .WrongAmount(text)
    }
    Entry { date: words[0].clone(), category: words[1].clone(), cents }
}

test "reads a line" {
    let entry = parse_line("2026-03-02 food 12.50")?
    let wanted = Entry { date: "2026-03-02", category: "food", cents: 1250 }
    assert entry == wanted
}

test "says what is wrong with a line" {
    let result = try parse_line("2026-03-02 food lots")
    assert result is .Err(.WrongAmount(text)) && text == "lots"
}
```

`parse_line` turns the small error into one of its own, so that its callers have one type to deal
with. `@derive(Eq, Show)` lets the test compare entries, and print them when they differ.

`words[0].clone()` makes a copy. Without it, the entry would only look into `words`, which is gone
when the function ends, and the compiler would refuse it.

### Add it all up

```blood title="ledger.blood" cont
/// The sum for each category, largest first.
fn totals(entries: [Entry]) -> Vec<(str, u64)> {
    let sums: Map<str, u64> = Map.new()
    for entry in entries {
        sums.update_or_insert(
            entry.category.clone(),
            { => entry.cents },
            { mut sum => sum += entry.cents },
        )
    }
    let rows: Vec<(str, u64)> = []
    sums.for_each { name, sum => rows.push((name.clone(), sum)) }
    rows.sort_by { a, b => b.1.cmp(a.1) }
    rows
}

test "adds up each category" {
    let entries = [
        parse_line("d food 2")?,
        parse_line("d train 9")?,
        parse_line("d food 3")?,
    ]
    assert totals(entries) == [("train", 900), ("food", 500)]
}
```

`{ => entry.cents }` and `{ mut sum => ... }` are closures: blocks of code that `update_or_insert`
runs for you. It runs the first for a new category, and the second for one it already has.

### Read the file

Reading a file reaches outside the program, so the signature says so. The test brings its own files,
which live in memory:

```blood title="ledger.blood" cont
fn load(path: str) -> Vec<Entry>
    needs { std.sys.Fs }
    fails { std.sys.IoError, std.Malformed, LineError }
{
    let entries: Vec<Entry> = []
    for line in std.sys.Fs.read_text(path)?.lines() {
        if line.trim().len() > 0 { entries.push(parse_line(line)?) }
    }
    entries
}

test "loads a file and skips empty lines" {
    provide { std.sys.MemFs } {
        let text = "2026-03-02 food 12.50\n\n2026-03-04 train 30\n"
        std.sys.write_text("march.txt", text)?
        assert load("march.txt")?.len() == 2
    }
}
```

### Make it a program

Replace what `blood new` put in `main.blood`:

```blood title="main.blood" cont
namespace spend

fn money(cents: u64) -> str {
    let rest = cents % 100
    if rest < 10 { "${cents / 100}.0$rest" } else { "${cents / 100}.$rest" }
}

pub fn main() -> u8 needs { std.sys.Fs, std.sys.Env, std.sys.Stdio } {
    let path = std.sys.Env.arg(0) ?? {
        std.sys.Stdio.eprintln("usage: spend FILE")
        return 2
    }
    try {
        for (category, cents) in totals(load(path)?) {
            std.sys.Stdio.write_out("${money(cents)}  $category\n")?
        }
        0
    } catch {
        LineError.WrongShape(line) =>
            complain("expected DATE CATEGORY AMOUNT: $line")
        LineError.WrongAmount(text) => complain("not an amount: $text")
        std.sys.IoError { .. } => complain("cannot read $path")
        std.Malformed { .. } => complain("$path is not text")
    }
}

fn complain(message: str) -> u8 needs { std.sys.Stdio } {
    std.sys.Stdio.eprintln(message)
    1
}

test "writes money with two digits" {
    assert money(1205) == "12.05" && money(990) == "9.90"
}
```

`main` returns the program's exit status. The `catch` has an arm for every way `load` can fail. Leave
one out and the program does not compile.

### Run it

Save a few lines as `march.txt`:

```text title="march.txt" file=march.txt cont
2026-03-02 food 12.50
2026-03-03 books 24
2026-03-04 train 30
2026-03-09 food 8.75
```

What comes after `--` goes to your program:

```console output
$ blood run -- march.txt
30.00  train
24.00  books
21.25  food
$ blood run -- april.txt
cannot read april.txt
```

### Give it away

```console output
$ blood build spend.main --release -o spend
ok: built spend.main -> spend
$ ./spend march.txt
30.00  train
24.00  books
21.25  food
```

`spend` is one file. It needs nothing else to run on a computer of the same kind.
:::

## Where to go from here

- [Property tests](./testing/properties.md): let Blood look for an amount that `parse_cents` gets
  wrong.
- [Command line programs](./libraries/command-line.md): options such as `--month`, and a help text.
- [The language at a glance](./language/index.md): which page explains what you just used.
- [Common errors](./errors.md): when the compiler says something you do not understand.
