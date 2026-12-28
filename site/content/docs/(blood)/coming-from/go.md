---
title: Coming from Go
description: What to write in place of the Go you know, and the two ideas Go does not have.
---

| In Go | In Blood |
|---|---|
| `x := 1` | `let x = 1u64` |
| `var p *User` | `let p: Option<User> = .None` |
| `[]int{1, 2}` | `let v: Vec<i64> = [1, 2]` |
| `append(s, 3)` | `v.push(3)` |
| `map[string]int{}` | `let m: Map<str, i64> = Map.new()` |
| `v, ok := m[k]` | `if m.get_view(k) is .Some(v) { ... }` |
| `func f() (int, error)` | `fn f() -> i64 fails { NotFound }` |
| `if err != nil { return err }` | `?` after the call |
| `errors.Is(err, ErrX)` | `try { ... } catch { NotFound { .. } => ... }` |
| `panic(...)` | A trap. There is no `recover` |
| `defer f.Close()` | `defer std.sys.Fs.close_quiet(move f)` |
| `func (u User) Name()` | `fn User.name(u: User)`, called as `u.name()` |
| `interface` that a type satisfies silently | `trait` with an explicit `impl` |
| `interface` for a dependency | `service` |
| `context.Context` | The `scope` that the code runs in |
| `go f()`, then `wg.Wait()` | `let t = fork { f() }` in a `scope`, then `t.join_ok()` |
| `make(chan int, 8)` | `std.sync.Channel.new<i64>(8)` |
| `select` with a timeout | `with_timeout`, `race` |
| `fmt.Sprintf("%d", n)` | `"$n"` |
| `for i := 0; i < n; i++` | `for i in 0..n` |
| `for _, x := range xs` | `for x in xs` |
| `Name` or `name` for visibility | `pub`, no word, or `priv` |
| `go generate` | `@derive(...)` |
| `foo_test.go` | `foo_tests.blood`, or a `test` next to the code |

## Values have one owner

Blood has no garbage collector. When you give a list to something that keeps it, the old name is
gone, unless you clone it. Read [Ownership](../ownership/index.md) before you write much: it is the
one thing Go does not prepare you for.

## Zero values do not exist

`User { name: "Ada" }` is an error if another field has no default. A pointer that may be nil is an
`Option`, and you cannot use what is inside without checking.

## Tasks cannot leak

A task is always started inside a `scope`, and the scope waits for it. When one fails, the others
are cancelled. See [Tasks](../concurrency/index.md).

## Dependencies are not parameters

Where you would pass an interface, or a struct of them, write `needs { Mailer }`. The caller does
not pass it by hand. See [Services](../effects/services.md).
