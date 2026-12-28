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

`blood lint` looks for code that is correct but suspicious or slow. This file has two such places:

```blood title="settings.blood"
namespace app

pub fn load(path: str) -> str needs { std.sys.Fs } {
    try { std.sys.Fs.read_text(path)? } catch { _ => "" }
}

pub fn title() -> str { "Settings".clone() }
```

```console output
$ blood lint
warning[empty_catch_swallow] app.load at settings.blood:4:54: `catch` arm silently swallows failure by returning `""`
  help: propagate with `?`, re-fail, log/handle explicitly, or return a meaningful fallback
warning[needless_clone] app.title at settings.blood:7:25: copy of a `str` literal
  help: remove the copy: a literal already owns its value
summary: 2 finding(s) (2 warning, 0 advice)
fix: 1 with `blood lint --fix`
```

The name in brackets is the rule. `load` hides every failure, so a file that cannot be read looks the same
as an empty one.

There are two kinds of findings:

- **Warnings** make `blood lint` end with status 1.
- **Advice** is for you to judge. It never changes the status.

## Let Blood fix it

`--fix` removes copies that are not needed. The other findings need a decision, so they stay with you. Look
at the changes first:

```console output
$ blood lint --fix --dry-run
...
lint --fix: 1 sites
  app.title  settings.blood
    - "Settings".clone()
    + "Settings"
dry run: nothing written
lint --fix: 1 warnings left unfixed
```

Leave out `--dry-run` to write them.

## Find code nothing uses

```sh
blood lint --dead
```

After the usual findings, this lists what cannot be reached from `main`, and what only tests use. In a
project with several programs, name each start with `--entry`. Code that is dead also ends with status 1.

## Turn a rule off

Put the names in `blood-lint.json`, beside `package.blood` or `workspace.blood`:

```json title="blood-lint.json"
{ "allow": ["empty_catch_swallow"] }
```

That turns the rule off for the whole project. A name that does not exist is an error, so a typing mistake
does not go unnoticed.

## Where these run

There is no formatter. Blood does not change the layout of your files.

Run both in [continuous integration](./continuous-integration.md), and `blood test` while you work.
