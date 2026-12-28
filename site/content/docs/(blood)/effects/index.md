---
title: What a signature tells you
description: Read from a function's first line what it touches outside the program and how it can fail.
---

A Blood signature has two parts that most languages leave out. `needs` lists what the function uses
from outside the program, and `fails` lists how it can fail. Together they are called its *effects*.

```blood
/// How many rows a page shows, from the settings file.
fn page_size(path: str) -> u64
    needs { std.sys.Fs }
    fails { std.sys.IoError, std.Malformed }
{
    let text = std.sys.Fs.read_text(path)?
    std.num.parse_u64(text.trim()) ?? 25
}

test "reads the file" {
    provide { std.sys.MemFs } {
        std.sys.write_text("page_size.txt", "50\n")?
        assert page_size("page_size.txt")? == 50
    }
}
```

From the first lines you know that `page_size` reads files, that it does not use the network or the
clock, and that reading may fail in two ways. The body cannot do anything else: the compiler checks
it against the signature.

## Why this helps

**A function with no `needs` depends only on its arguments.** It gives the same answer every time,
so you can test it by calling it, and Blood can skip its test when nothing it depends on has
changed.

**A function with `needs` can be given something else.** The test above never touches your disk.
`provide { std.sys.MemFs }` supplies a file system that lives in memory, and `page_size` cannot tell
the difference. There is no mocking library and no extra parameter.

**Failures cannot be overlooked.** A call that can fail has a `?`, a `??` or a `try` on it. There are
no exceptions that pass through code without a mark.

## Where outside things come from

A function that needs the file system passes that need on to its callers, who pass it on to theirs.
It ends in one of two places:

- **A test** supplies each service with `provide`.
- **`main`** lists what the program needs, and gets the real ones.

```blood
fn announce(text: str) needs { std.sys.Stdio } fails { std.sys.IoError } {
    std.sys.Stdio.write_out("$text\n")?
}

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    announce("ready")?
}
```

```text output
ready
```

Forget to say what you need and the compiler tells you:

```blood fails=service_wiring
fn started_at() -> u64 {
    std.sys.Clock.now() // [!code error]
}
```

## The services that come with Blood

| Service | For |
|---|---|
| `std.sys.Fs` | Files and folders |
| `std.sys.Stdio` | Standard input, output and error |
| `std.sys.Env` | Environment variables and arguments |
| `std.sys.Clock` | The time, and sleeping |
| `std.sys.Net` | Sockets |
| `std.sys.Process` | Running other programs |
| `std.sys.Random` | Random bytes from the system |
| `std.tasks.Tasks` | [Tasks that run side by side](../concurrency/index.md) |

`std.sys.Host` names all of the system's services at once.

## Next

- [Failures](./failures.md): `fail`, `?`, `??` and `try`.
- [Handling and translating errors](./handling-errors.md): deciding what a caller sees.
- [Cleaning up](./cleanup.md): `defer` and `errdefer`.
- [Services](./services.md): describing your own outside things.
- [Layers](./layers.md): supplying them, in programs and in tests.
