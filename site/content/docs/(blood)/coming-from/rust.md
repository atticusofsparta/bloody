---
title: Coming from Rust
description: Map the Rust you know to Blood, and see what has no equivalent.
---

Ownership works the way you expect. Most of the difference is in what you no longer write.

| In Rust | In Blood |
|---|---|
| `let mut x = 1;` | `let x = 1u64` |
| `fn f(s: &str)` | `fn f(s: str)`: parameters borrow by default |
| `fn f(v: &mut Vec<u64>)`, `f(&mut v)` | `fn f(mut v: Vec<u64>)`, `f(mut v)` |
| `fn f(v: Vec<u64>)` | `fn f(move v: Vec<u64>)` |
| `&'a str` in a struct or a result | `view str`, without a lifetime |
| `String`, `&str` | `str`, `view str` |
| `vec![1, 2]` | `let v: Vec<u64> = [1, 2]` |
| `&v[1..3]` | `v[1..3]` |
| `x as u32` | `x.to_u32()`, which stops the program if it does not fit |
| `Result<T, E>` as a return type | `-> T fails { E }` |
| `return Err(e)` | `fail e` |
| `enum Error { Io(..), Parse(..) }` with `From` | `fails { IoError, ParseError }` |
| `.unwrap_or(d)` | `?? d` |
| `if let Some(x) = o` | `if o is .Some(x)` |
| `match x { A \| B if c => 1, _ => 2 }` | `match x { .A \| .B if c => 1, _ => 2 }` |
| `\|x\| x + 1` | `{ x => x + 1 }` |
| `impl Trait for T` | `impl Trait for T`, with `self` spelled as a named parameter of type `Self` |
| `Box<dyn Trait>` | A generic, an enum or a function pointer |
| `Drop` | `defer`, or a `linear` type |
| `#[derive(Clone, Debug)]` | Nothing for `Clone`; `@derive(Show)` |
| `Arc<Mutex<T>>` | `Shared<Mutex<T>>`, or a borrow inside a `scope` |
| `async fn`, `.await` | An ordinary function in a `scope` |
| `format!("{x}")` | `"$x"` or `"${x + 1}"` |
| `use std::fs;` | Nothing: write the full name |
| `mod`, `pub(crate)` | `namespace`, `pub`, no word, `priv` |

## No lifetimes to write

The compiler works out from a function's body which argument a view comes from. You get the same
errors as in Rust, at the caller, without naming anything. See [Views](../ownership/views.md).

## Failures are sets

A function lists each error type it can fail with, and `?` needs only that the list includes them.
There is no error enum to maintain for every module, and no `From` to write.

## What is missing

- Trait objects, macros and a `build.rs`. [Derives](../language/derive.md) cover much of the second.
- Closures that you store in a struct or return. Pass them down, or use a function pointer.
- Destructors. A value that needs closing is [linear](../ownership/linear.md): forgetting it is a
  compile error.
- A borrow checker that you can lean on fully. Blood's still accepts some wrong programs.
