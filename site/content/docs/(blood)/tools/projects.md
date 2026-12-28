---
title: Projects and workspaces
description: Start a project, know what each file is for, and keep several packages in one repository.
icon: folder
---

After this page you can start a program or a library, and group several packages in one repository.

## Start a project

```console
$ blood new hello
created Blood package 'hello' in hello

Next steps:
  cd hello
  blood check
  blood test
  blood run
```

:::files
- hello/
  - package.blood  the name, the entry point and the packages it uses
  - main.blood  a small program with a test
  - AGENTS.md  short notes for coding agents
  - .gitignore
  - .gitattributes
:::

For a library, use `blood new shapes --lib`. It has no `main`, and everything else is the same.

The name of the folder becomes the name of the package, with `-` turned into `_`. Choose another with
`--name`.

## Know the manifest

`package.blood` describes the package. Only `name` is required:

```blood title="package.blood"
Package {
    name: "hello"
    version: "0.1.0"
    entry: "hello.main"
}
```

```blood title="main.blood" cont
namespace hello

pub fn greet() -> str {
    "hello from hello\n"
}

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    std.sys.Stdio.write_out(greet())?
}

test "greets" {
    assert greet() == "hello from hello\n"
}
```

`entry` is what `blood run` starts and `blood build` builds when you name nothing.

Every `.blood` file below this folder belongs to the package. There is no list of files and no import. The
`namespace` line at the top of a file decides what its names are called, and folders are free.

Files that end in `_tests.blood` are for tests and are never part of a program you build.

## Group packages in a workspace

A workspace is a folder with several packages that are checked and tested together:

```sh
blood new shop --workspace
cd shop
blood new app
blood new prices --lib
```

List them in `workspace.blood`:

```blood title="shop/workspace.blood"
Workspace {
    members: ["app", "prices"]
}
```

`"pkg/*"` takes every package one level below `pkg`, and `"pkg/**"` takes all levels.

A member uses another by its name, without a source:

```blood title="shop/app/package.blood" cont file=app/package.blood
Package {
    name: "app"
    entry: "app.main"
    deps: [Dep { name: "prices" }]
}
```

Here `prices` calculates and nothing else, so it asks for no access:

```blood title="shop/prices/package.blood" cont file=prices/package.blood
Package {
    name: "prices"
    caps: []
}
```

```blood title="shop/prices/lib.blood" cont part file=prices/lib.blood
namespace prices

pub fn with_tax(cents: u64) -> u64 { cents + cents / 5 }

test "a fifth is added" { assert with_tax(1000) == 1200 }
```

```blood title="shop/app/main.blood" cont file=app/main.blood
namespace app

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    std.sys.Stdio.write_out("${prices.with_tax(1000)}\n")?
}
```

```console output
$ blood run app.main
1200
```

`blood check`, `blood test` and `blood lint` cover all members. Name a folder to narrow them, as in
`blood test prices`. `blood run` and `blood build` need the name of the program, because there can be
several.

A workspace has one `package.lock` and one set of [access grants](./packages.md#approve-access) at its top.

## Decide when to split

Start with one package. A second one is worth it when you want to publish a part, or limit what it may
touch. With `caps: []`, nothing in a package can open files, the network or the clock by itself. See
[Limit your own code](./packages.md#limit-your-own-code).

For tidiness alone, a namespace does the job.
