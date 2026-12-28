---
title: Derive
description: Let the compiler write comparison, printing, hashing, JSON and command line code from a type.
---

`@derive(...)` above a struct or enum writes code from its fields.

```blood
@derive(Eq, Ord, Show)
struct Version { major: u64, minor: u64 }

test "compares field by field" {
    let old = Version { major: 1, minor: 9 }
    let new = Version { major: 2, minor: 0 }
    assert old < new
    assert old == Version { major: 1, minor: 9 }
    assert "$new" == "Version { major: 2, minor: 0 }"
}
```

## The everyday ones

| Derive | Gives the type |
|---|---|
| `Eq` | `==` and `!=`, comparing every field |
| `Ord` | `<`, `>` and sorting, by the first field that differs. Enum variants rank in the order written |
| `Hash` | Use as a key of a `Map` or `Set`, together with `Eq` |
| `Show` | A printed form in strings |
| `Default` | A starting value: each field's own default, or zero, empty or `.None` |
| `Copy` | Copying when it is passed on, like a number. Every field must be able to do so |
| `std.Json` | Reading and writing JSON |
| `cli.Command` | Reading command line arguments |

Each field must have the ability too. Deriving `Eq` for a struct that holds a type without `Eq` is
refused, and the message names the type.

`Clone` is missing on purpose. Every type whose parts can be cloned has `.clone()` already, and
asking for it is refused:

```blood fails=derive_attr
@derive(Clone) // [!code error]
struct Tag { name: str }
```

## Keys

```blood
@derive(Eq, Hash)
struct Seat { row: u64, letter: str }

test "a struct as a key" {
    let booked: Map<Seat, str> = Map.new()
    booked.insert(Seat { row: 4, letter: "C" }, "Ada")
    assert booked.contains(Seat { row: 4, letter: "C" })
    assert !booked.contains(Seat { row: 4, letter: "D" })
}
```

## Default

```blood
@derive(Default, Eq)
struct Options { size: u64 = 25, verbose: bool, tags: Vec<str> }

test "fills in the fields" {
    let options: Options = std.Default.default()
    assert options == Options { size: 25, verbose: false, tags: [] }
}
```

## JSON

```blood
@derive(std.Json, Eq)
struct Task { title: str, done: bool = false, tags: Vec<str> = [] }

test "writes and reads JSON" {
    let task = Task { title: "Write docs", tags: ["blood"] }
    let text = std.json.encode(task)
    assert text == r#"{"title":"Write docs","done":false,"tags":["blood"]}"#
    assert std.json.decode<Task>(text)? == task
}
```

A field that is missing from the text takes its default, and an extra one is ignored. `decode` fails with
`std.json.Bad` when the text is not JSON, does not fit the type, or leaves out a field without a default.

## Command lines

`cli.Command` turns a struct into a parser for a command line. `///` comments and `@cli.Command`
attributes on the fields shape it.

```blood
@derive(cli.Command)
struct Resize {
    @cli.Command(short: "w", help: "Width in pixels", default: "800")
    width: u64
    @cli.Command(positional: true, help: "Images to resize")
    files: Vec<str>
}

test "reads arguments" {
    let args = cli.parse<Resize>(["-w", "640", "a.png", "b.png"])?
    assert args.width == 640
    assert args.files == ["a.png", "b.png"]
}
```

[A first project](../first-project.md) uses it in a whole program.

## Seeing what was written

`blood show --expanded` prints the code a derive made. When you need something else, write the
`impl` yourself, as [Generics and traits](./generics.md) shows for `Show`.
