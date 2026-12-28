---
title: Coming from TypeScript
description: Map the TypeScript you know to Blood, and learn what types mean when they exist at run time.
---

| In TypeScript | In Blood |
|---|---|
| `const x = 1`, `let y = 2` | `let x = 1u64`, for both |
| `number` | Pick one: `u64` for counts, `i64` for sums, `f64` for fractions |
| `string` | `str`, which is UTF-8. `s.len()` counts bytes |
| `T \| null` | `Option<T>` |
| `x?.name ?? "none"` | `if x is .Some(u) { u.name.clone() } else { "none" }` |
| `type A = { kind: "x", n: number } \| { kind: "y" }` | `enum A { X { n: u64 }, Y }` |
| `switch (a.kind)` | `match a { .X(n) => ..., .Y => ... }` |
| `interface User { name: string }` | `struct User { name: str }` |
| `{ ...user, name: "Bo" }` | `User { name: "Bo", ..user }` |
| `throw new NotFound()` | `fail NotFound { }`, listed in `fails` |
| `try { } catch (e) { }` | `try { } catch { NotFound { .. } => ... }` |
| `xs.map(x => x * 2)` | `xs.map { x => x * 2 }` |
| `xs.push(1)` | `xs.push(1)` |
| `new Map()` | `let m: Map<str, u64> = Map.new()` |
| `===` | `==`, which compares the contents |
| `` `Hi ${name}` `` | `"Hi $name"` |
| `await Promise.all([a(), b()])` | `all { a()?, b()? }` |
| `await Promise.race([a(), b()])` | `race { a()?, b()? }` |
| `import fs from "fs"` | `needs { std.sys.Fs }` |
| `export` | `pub` |
| `JSON.parse(text) as User` | `@derive(std.Json)` and a real check while decoding |
| `package.json` | `package.blood` |

## Types are what is there

A `u8` takes one byte and holds 0 to 255. `{ name: "Bo", extra: 1 }` is not a `User`: two structs
with the same fields are two types. Nothing is `any`, and a value never turns out to be something
else than its type says.

## Assigning can give away

`let b = a` for a list does not make two names for one list. It moves the list to `b`, and `a` is
gone. This is how Blood does without a garbage collector. Read
[Ownership](../ownership/index.md) early.

## Nothing is asynchronous on its own

Functions that wait look like all others. There is no `await`, and no second kind of function. To do
two things at once, ask for it, with `all` or a `scope`. See [Tasks](../concurrency/index.md).

## Closures stay where they are

You can pass `{ x => ... }` to a function, and that function can call it. You cannot store one that
uses outside variables, or return it. See [Closures](../language/closures.md).
