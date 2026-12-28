---
title: What Blood is
description: Decide whether Blood suits your project, and find where to start.
icon: droplet
---

Blood is a programming language for fast programs that you can trust to do what they say. It compiles
to native code and to WebAssembly, has no garbage collector, and tells you in each function's first
line what the function touches and how it can fail.

```blood
/// Rows on a page, from a settings file. 25 when there is none.
fn page_size() -> u64 needs { std.sys.Fs } {
    let text = std.sys.Fs.read_text("page_size.txt") ?? ""
    std.num.parse_u64(text.trim()) ?? 25
}

test "reads the page size" {
    provide { std.sys.MemFs } {
        std.sys.write_text("page_size.txt", "50\n")?
        assert page_size() == 50
    }
}
```

`needs { std.sys.Fs }` says that this function uses files, and nothing else from outside. The test
gives it a file system in memory. The function stays as it is, and you need no framework for it.

:::cards
::card[Install Blood](./install.md){icon=download}
::card[Build a first project](./first-project.md){icon=rocket}
::card[Tour the language](./language/index.md){icon=book}
::card[Find a library](./libraries/index.md){icon=package}
:::

## What it is good at

- **Code that others will read and change.** Reading files, using the network and failing are all
  visible in the signature, and the compiler holds the function to it.
- **Testing.** Fakes for files, time and output are part of the standard library. So are tests that
  make up their own input, and tasks that run in the same order every time.
- **Speed.** Values are laid out as in C or Rust. You choose when to copy and when to allocate.
- **Quick answers.** Blood keeps the results of earlier checks and tests, and repeats only what your
  change affects.
- **Self-contained programs.** JSON, HTTP, SQL, compression and user interfaces come from the same
  project, written in Blood.

## Before you depend on it

:::warning[Blood is early pre-alpha]
The language changes often, and nothing is kept compatible before 1.0. Do not use it in production.
:::

- **The ownership checker has gaps.** It refuses most programs that would misuse memory, and still
  accepts some.
- **The cryptography and TLS have not been audited.** Do not protect anything with them that
  matters.
- **Contracts are checked while the program runs.** `requires` and `ensures` stop a program that
  breaks them. They do not prove that it never will.
- **Windows is experimental.** macOS on Apple Silicon and Linux are the supported systems.
- **There is little around it yet.** Expect few answers on the web, and read the source when these
  pages fall short.

## Which version this is

These pages describe Blood 0.0.19. Their examples are compiled and run with that version. Run
`blood --version` to see yours.

If you know Rust, Go, TypeScript or C, [Coming from another language](./coming-from/index.md) maps
what you know to what Blood wants.
