---
title: The blood command
description: Everything the one blood program does, and which part to reach for.
icon: terminal
---

After this page you know which `blood` command does what. One program checks, tests, builds, runs, measures
and explains your code. Each command works out what changed by itself, so there is nothing to clean or
rebuild.

## Every day

| Command | What it does |
| --- | --- |
| `blood check` | Finds errors without building. |
| `blood test` | Checks and runs the tests that your change can affect. |
| `blood run` | Builds and starts the program, or a single file. |
| `blood build app.main -o app` | Writes a program you can copy elsewhere. |
| `blood lint` | Points out code that works but could be better. |

While you work, `blood test` is usually enough, because it checks what the tests reach. Run
`blood check` and `blood lint` before you commit. See [Check and lint](./check-and-lint.md),
[Run tests](./testing.md) and [Build and run](./building.md).

## Read code

| Command | What it does |
| --- | --- |
| `blood map 'std.path.*'` | Lists what a file, folder or pattern contains. |
| `blood show std.path.join` | Prints one definition, with its documentation. |
| `blood guide effects` | Explains a part of the language in the terminal. |

They cover your code, `std` and every package you added. See [Read code](./reading-code.md).

## Measure

| Command | What it does |
| --- | --- |
| `blood profile app.main` | Shows where a program spends its time or memory. |
| `blood bench` | Runs small benchmarks and compares them. |

See [Profile a program](./profiling.md) and [Benchmarks](./benchmarks.md).

## Manage a project

| Command | What it does |
| --- | --- |
| `blood new hello` | Starts a project. |
| `blood pkg add csv` | Adds a package. |
| `blood toolchain list` | Shows the compiler versions you have. |
| `blood update` | Installs the newest compiler. |
| `blood cache prune` | Frees disk space. |

See [Projects and workspaces](./projects.md), [Packages](./packages.md) and [Toolchains](./toolchains.md).

## Name what you mean

Most commands take a file, a folder or a name, such as `app.main` or `std.path.join`. Without one, they
cover the whole project. Names are the same everywhere, in code, in errors and here.

## Options that work everywhere

| Option | Use it to |
| --- | --- |
| `--json` | read the answer in a script |
| `--no-color` | keep color codes out of a log |
| `--all-errors` | see every error and not only the first ones |
| `--frozen` | refuse to take in edits, so that several commands look at the same code |
| `--self-profile` | see which stage of the command takes the time |

`blood check -h` shows the options of one command, and `blood --help-all` shows all of them.

## Where things are kept

Blood keeps what it knows about a project in `.blood/`. It is only a cache. Do not commit it, and delete it
whenever you like. Compiled code shared between projects is in `~/.cache/blood`.

:::warning
Do not use a `.blood/` folder that came with somebody else's code. Delete it first and let Blood make
its own.
:::
