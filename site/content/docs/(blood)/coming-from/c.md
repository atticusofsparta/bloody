---
title: Coming from C and C++
description: Map C and C++ to Blood, and see which checks are always on.
---

| In C or C++ | In Blood |
|---|---|
| `uint64_t n = 1;` | `let n: u64 = 1` |
| `const char *s` | `s: str`, with a length and no end mark |
| `char buf[64]` | `let buf: [u8; 64] = [0; 64]` |
| `T *items, size_t n` | `items: [T]` |
| `T *out` | `mut out: T` |
| `NULL` | `Option<T>` and `.None` |
| `std::vector<T>`, `std::move(v)` | `Vec<T>`, `move v` |
| `const T &x` | `x: T`: parameters borrow by default |
| `malloc`, `free` | A value with one owner, freed for you |
| `goto cleanup;` | `defer` |
| `return -1;` and `errno` | `fail NotFound { }` |
| `switch` with `break` | `match`, which has no fall-through |
| `union` with a tag | `enum` with fields |
| `(uint8_t)n` | `n.to_u8()`, which stops the program if it does not fit |
| `a + b` that wraps | `a.wrapping_add(b)` |
| `n << 40` past the width | Stops the program |
| `static` on a function | `priv` |
| `#define`, `constexpr` | `const`, and ordinary functions run by it |
| `#include`, header files | Nothing |
| `assert(x)` that can be compiled out | `assert x`, always checked |
| `int (*f)(int)` | `f: fn(i32) -> i32` |

## What is always checked

An index past the end, arithmetic that overflows, a division by zero, and a number that does not fit
the type it is turned into all stop the program with a message. This stays on in release builds. The
compiler removes a check where it can prove that it is not needed.

[Arithmetic](../performance/arithmetic.md) shows how to ask for wrapping.

## Memory

Every value has one owner, and is freed when that owner goes out of scope. A borrow cannot outlive
what it borrows. [Ownership](../ownership/index.md) explains the rules.

Raw pointers exist for talking to C, and only packages that say so may use them.

## Calling C

Declare the functions in an `extern service`. See [Calling C](../interop/c.md).
