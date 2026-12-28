---
title: Coming from another language
description: Find the short list of what differs from the language you know.
---

:::cards
::card[Rust](./rust.md){icon=box}
::card[Go](./go.md){icon=box}
::card[TypeScript](./typescript.md){icon=box}
::card[C and C++](./c.md){icon=box}
:::

## What surprises everyone

- **`let` variables can change.** The same word declares what changes and what stays, so forget
  `let mut` and `const` inside a function.
- **Functions say what they use.** Reading a file needs `needs { std.sys.Fs }` in the signature, and
  so does every function that calls it.
- **Errors are part of the signature too.** `fails { NotFound }`, passed on with `?`.
- **Names are written in full.** `std.sys.Fs.read_text` works in every file, without an import.
- **The last expression is the result.** `return` is for leaving early.
- **Overflow stops the program.** `255u8 + 1` is a mistake, not 0. See
  [Arithmetic](../performance/arithmetic.md).
- **Newlines end statements.** Semicolons are needed only between two statements on one line.
