---
title: Read code
description: List what a package offers, read one definition with its documentation, and find who uses it.
icon: search
---

After this page you can find your way in a library or a project without opening files.

Two commands do it. `blood map` lists many things briefly, and `blood show` prints one thing in full. Both
know your code, `std` and the packages you added, in exactly the versions you use.

## See what there is

Give `map` a pattern:

```console
$ blood map --sig 'std.sys.*text*'
std/sys/fs.blood:
  pub fn std.sys.Fs.read_text_os(path: std.path.OsPath) -> str needs { std.sys.Fs } fails { std.sys.IoError, std.Malformed }
  pub fn std.sys.write_text(path: str, text: str) needs { std.sys.Fs } fails { std.sys.IoError }
...
```

Put quotes around the pattern, or your shell may replace the `*`.

| Command | Lists |
| --- | --- |
| `blood map 'csv.*' --docs` | a package, with the first line of its documentation |
| `blood map src/cart.blood` | one file |
| `blood map --kind type 'std.time.*'` | only types. Also `fn`, `trait`, `impl` and `test` |
| `blood map --outline` | the shape of the project |
| `blood map --deps` | which folder uses which, and how often |

## Read one definition

```console
$ blood show std.sys.DirEntry
// std.sys.DirEntry  std/sys/fs.blood
1 | namespace std;
2 | /// One entry in a directory listing (`std.sys.Fs.list`): its leaf `name`, kind, and OS hidden
3 | /// flag (`FILE_ATTRIBUTE_HIDDEN` on Windows; `false` on POSIX/virtual layers).
4 | @derive(std.Eq, std.Show)
5 | pub struct std.sys.DirEntry {
6 |     name: str,
7 |     kind: std.sys.FileKind,
8 |     hidden: bool = false,
9 | }
```

For a function you want to call, the signature and the documentation are enough:

```console
$ blood show --docs std.sys.write_text
pub fn std.sys.write_text(path: str, text: str) needs { std.sys.Fs } fails { std.sys.IoError }
Atomically writes UTF-8 `text` to `path` through `std.sys.Fs.write`.
```

You can ask for several names at once.

If you do not know the exact name, guess. Blood suggests similar ones:

```console
$ blood show std.sys.Meta
error: not found: definition `std.sys.Meta` — branch main has no such definition; did you mean: std.sys.Net, std.sys.CStat, std.sys.MemFs, std.sim.MemTreeCopyStage, std.sys.Eq_for_WinPollMeta (and 2 more)?
```

## Find who uses something

Take this small file:

```blood title="cart.blood"
namespace cart

@derive(std.Eq)
pub struct Item { name: str, cents: u64 }

pub fn total(items: [Item]) -> u64 {
    let sum: u64 = 0
    for item in items { sum += item.cents }
    sum
}

pub fn receipt(items: [Item]) -> str { "${items.len()} items, ${total(items)} cents" }
```

```console output
$ blood show --callers cart.total
callers of cart.total (1 direct):
  cart.receipt  cart.blood:12
```

Run this before you change a function. With `--kind types` you get the places that use a type:

```console output
$ blood show --callers --kind types cart.Item
callers of cart.Item (2 direct, types):
  cart.total  cart.blood:6
  cart.receipt  cart.blood:12
```

## See generated code

`@derive` writes code for you. This prints it:

```console output
$ blood show --expanded cart.Item
// @derive cart.Eq_for_Item
namespace cart;

impl std.Eq for Item {
    fn eq(v0: Item, v1: Item) -> bool {
        std.Eq.eq(v0.name, v1.name) && std.Eq.eq(v0.cents, v1.cents)
    }
}
```

## Read about the language

`blood guide` has short texts that work offline: `language`, `ownership`, `effects`, `bytes`, `packages`,
`concurrency`, `testing`, `ui`, `perf`, `ffi`, `style`, `naming` and `traps`. `blood guide std` lists the
everyday functions of the standard library.
