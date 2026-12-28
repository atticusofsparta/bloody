---
title: Check and lint
description: Find errors without building, and let Blood point out and fix weak spots.
icon: check
---

After this page you can check your code in a moment, clean it up, and decide which advice you follow.

## Find errors

```sh
blood check                 # the whole project
blood check src/cart.blood  # one file
blood check cart.total      # one definition
```

`blood check` covers types, ownership, failures and services, for all code, also the parts no test
reaches. It prints `ok: check` when all is well. Only what changed is checked again.

Fix the first error first. Later ones are often its result, so Blood shows only some of them. Add
`--all-errors` to see them all.

## Find weak spots

`blood lint` looks for code that is correct but suspicious or slow:

```blood
pub fn load(path: str) -> str needs { std.sys.Fs } {
    try { std.sys.Fs.read_text(path)? } catch { _ => "" }
}
```

This hides every failure, so a missing file looks the same as an empty one. The linter names the rule,
`silent_catch`, and the line.

There are two kinds of findings:

- **Warnings** are about correctness and speed. With one, `blood lint` ends with status 1.
- **Advice** is about style. It never changes the status.

## Let Blood fix it

```sh
blood lint --fix --dry-run   # show the changes
blood lint --fix             # make them
```

Not every rule has a fix. What is left is listed at the end.

## Find code nothing uses

```sh
blood lint --dead
```

This starts at `main` and lists what cannot be reached from there, and what only tests use. In a project
with several programs, name each start with `--entry`.

## Turn a rule off

Put the names in `blood-lint.json`, beside `package.blood` or `workspace.blood`:

```json title="blood-lint.json"
{ "allow": ["clone_in_loop"] }
```

That turns the rule off for the whole project. A name that does not exist is an error, so a typing mistake
does not go unnoticed.

## Where these run

There is no formatter. Blood does not change the layout of your files.

Run both in [continuous integration](./continuous-integration.md), and `blood test` while you work.
