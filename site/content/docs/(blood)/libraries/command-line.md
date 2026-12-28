---
title: Command-line programs
description: Turn a struct into a parser for options, flags and subcommands, write output, and return an exit code.
icon: terminal
---

After this page you can write a command-line program that parses its arguments, prints help, and exits
with the right status.

The parser is part of `std`: `@derive(cli.Command)` reads a struct's fields and builds the options,
the help text and the error messages from them. There is nothing to add to `package.blood`.

## Describe the arguments as a struct

```blood title="main.blood"
namespace greet

/// Greets people by name.
@derive(cli.Command)
pub struct Args {
    @cli.Command(short: "n", help: "How many times to greet", default: "1")
    count: u64,
    @cli.Command(help: "Greet in capital letters")
    loud: bool,
    @cli.Command(positional: true, help: "Who to greet")
    names: Vec<str>,
}

pub fn main() -> u8 needs { std.sys.Env, std.sys.Process, std.sys.Stdio } {
    cli.run<Args>() { args =>
        for name in args.names {
            let line = if args.loud { "HELLO, ${std.text.ascii_upper_str(name)}\n" } else { "hello, $name\n" }
            for _ in 0..args.count {
                std.sys.Stdio.write_out(line) catch { std.sys.IoError { .. } => return 1 }
            }
        }
        0
    }
}
```

How a field appears on the command line follows from its type:

| Field | On the command line |
|---|---|
| `count: u64` | `--count <COUNT>`, and `-n` because of `short` |
| `loud: bool` | `--loud`, a flag that takes no value |
| `out: Option<str>` | `--out <OUT>`, which may be left out |
| `tag: Vec<str>` | `--tag <TAG>`, which may be repeated |
| `positional: true` | A bare argument; a `Vec` takes all of them |

When you run a program with `blood run`, put its own arguments after `--`:

```console output
$ blood run greet.main -- -n 2 ana bob
hello, ana
hello, ana
hello, bob
hello, bob
```

`cli.run` answers `--help` for you. It reports a mistake on standard error, and `main` returns 2:

```console
$ blood build greet.main -o greet
ok: built greet.main -> greet
$ ./greet --help
Greets people by name.

Usage: greet [OPTIONS] [NAMES]...

Arguments:
  [NAMES]...  Who to greet

Options:
  -n, --count <COUNT>  How many times to greet [default: 1]
      --loud           Greet in capital letters
  -h, --help           Print help
$ ./greet --cont 3 ana
error: unexpected argument '--cont' found

  tip: a similar argument exists: '--count'

Usage: greet [OPTIONS] [NAMES]...

For more information, try '--help'.
```

## Add subcommands

Derive `cli.Command` on an enum and each variant is a subcommand, named in kebab case. Its fields are
that subcommand's options.

```blood title="main.blood"
namespace notes

/// Keeps short notes.
@derive(cli.Command)
pub enum Notes {
    /// Add a note.
    Add {
        @cli.Command(positional: true, help: "The text of the note")
        text: str,
        @cli.Command(short: "t", help: "Tag it; repeat for more tags")
        tag: Vec<str>,
    },
    /// List every note.
    List {
        @cli.Command(help: "Only this many, newest first")
        limit: Option<u64>,
    },
}

/// What the program prints for `command`.
pub fn answer(command: Notes) -> str {
    match command {
        .Add { text, tag } => "added \"$text\" with ${tag.len()} tags\n",
        .List { limit } => if limit is .Some(n) { "the last $n notes\n" } else { "all notes\n" },
    }
}

pub fn main() -> u8 needs { std.sys.Env, std.sys.Process, std.sys.Stdio } {
    cli.run<Notes>() { command =>
        std.sys.Stdio.write_out(answer(command)) catch { std.sys.IoError { .. } => return 1 }
        0
    }
}

test "subcommands and repeated options" {
    let add = cli.parse<Notes>(["add", "buy milk", "-t", "home", "--tag", "food"])?
    assert answer(add) == "added \"buy milk\" with 2 tags\n"
    let list = cli.parse<Notes>(["list", "--limit", "5"])?
    assert answer(list) == "the last 5 notes\n"
}

test "a wrong option is refused" {
    let refused = try cli.parse<Notes>(["list", "--limt", "5"])
    assert refused is .Err(usage) && usage.code == 2
}
```

`cli.parse` takes the arguments as a list, so tests need no process. Keep the work in functions that
take the parsed struct, as `answer` does, and test those.

## Restrict a value to a set

Derive `cli.Value` on an enum without fields. The help lists the choices, and anything else is refused.

```blood title="format.blood"
namespace convert

@derive(cli.Value, Copy, Eq)
pub enum Format { Json, Toml, @cli.Value(alias: "yml") Yaml }

@derive(cli.Command)
pub struct Convert {
    @cli.Command(short: "f", help: "Output format", default: "json")
    format: Format,
    @cli.Command(help: "Read the token from here", env: "CONVERT_TOKEN")
    token: Option<str>,
}

test "choices and aliases" {
    assert cli.parse<Convert>([])?.format == .Json
    assert cli.parse<Convert>(["-f", "yml"])?.format == .Yaml
    assert (try cli.parse<Convert>(["-f", "ini"])) is .Err(_)
}
```

`env` names a variable to read when the option is missing.

## Read input, write output

`std.sys.Stdio` is the service for the three standard streams. Write results with `write_out` and
messages for people with `eprintln`, so that piping the output into another program stays clean.

```blood title="main.blood"
namespace count

/// Counts the words in `text`.
pub fn words(text: str) -> u64 {
    let count: u64 = 0
    for line in text.lines() {
        for word in line.split(" ") {
            if !word.is_empty() { count += 1 }
        }
    }
    count
}

pub fn main() -> u8 needs { std.sys.Stdio } {
    try {
        let input = std.bytes.Bytes.new()
        while std.sys.Stdio.read_in(mut input)? > 0 {}
        let total = words(input.to_str()?)
        std.sys.Stdio.write_out("$total\n")?
        0
    } catch {
        std.Malformed { .. } => {
            std.sys.Stdio.eprintln("count: the input is not UTF-8")
            2
        },
        std.sys.IoError { .. } => 1,
    }
}

test "counts words across lines" { assert words("one two\nthree") == 3 }
```

```console output
$ printf 'one two\nthree\n' | blood run count.main
3
```

`main` may return `()` or a `u8`. The `u8` is the exit status. A failure that `main` lets through prints
`blood failure:` with the error and exits 1.

:::tip[Shell completions]
Every program that uses `cli.run` also understands `--completions bash`, `zsh` and `fish`, and
`--version` once you give it one with `@cli.Command(version: "1.0.0")` on the struct.
:::

For a program that takes over the screen, see [terminal interfaces](./terminal-interfaces.md). For
settings from files and the environment, see [configuration](./configuration.md).
