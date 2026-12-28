---
title: Continuous integration
description: Check and test every change on a server, with GitHub Actions or anything else.
icon: branch
---

After this page every change is checked, linted and tested before it is merged.

## GitHub Actions

First [pin the compiler](./toolchains.md#pin-a-project) in your project. The action reads that line:

```yaml title=".github/workflows/ci.yml"
name: CI
on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: anomalyco/blood/.github/actions/setup-blood@v0.0.19
      - run: blood check
      - run: blood lint
      - run: blood test
      - run: blood build
```

The action installs that version and keeps it, and the packages you use, for the next run. The machine
needs Clang 16 or newer, which `ubuntu-latest` has.

Leave out `blood build` if the project is a library.

## Another system

Every other service needs the same three steps: install Blood as on
[the install page](../install.md), put `~/.blood/bin` on the path, and run the commands. Each ends with
a status other than 0 when it finds a problem.

To make later runs faster, keep `~/.blood/toolchains` and `~/.cache/blood/pkgs`. Use the content of
`package.lock` as the key.

## Test on several systems

```yaml title=".github/workflows/ci.yml"
jobs:
  test:
    strategy:
      matrix:
        os: [ubuntu-latest, macos-latest]
    runs-on: ${{ matrix.os }}
```

## Search longer at night

Tests that take a seed try only eight in a normal run. Give them more when nobody waits:

```yaml title=".github/workflows/nightly.yml"
name: Nightly
on:
  schedule:
    - cron: "0 3 * * *"

permissions:
  contents: read

jobs:
  fuzz:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: anomalyco/blood/.github/actions/setup-blood@v0.0.19
      - run: blood test --seeds 0:1000
      - run: blood test --release
```

If you have [property tests](../testing/properties.md), add `blood test --fuzz 60s`, which searches for a
minute per test. It ends with status 2 when there are none.

A failure prints a `bt1_` token. Use it to [repeat the failure](./testing.md#repeat-a-random-failure) on
your machine.

## Read results in a script

Add `--json` to any command. The status is the same, and the output is one JSON object with `ok` in it:

```sh
blood --json check > check.json
```

## Keep it honest

- Do not add `--frozen`. It is for running several commands on the same code, and refuses a fresh
  checkout.
- Commit `package.lock`. A lock file that does not fit the manifest is an error.
- Do not keep `.blood/` between runs of code you do not trust.
