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

```blood nocheck title="package.blood"
Package {
    name: "hello"
    version: "0.1.0"
    entry: "hello.main"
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

```blood nocheck title="shop/workspace.blood"
Workspace {
    members: ["app", "prices"]
}
```

`"pkg/*"` takes every package one level below `pkg`, and `"pkg/**"` takes all levels.

A member uses another by its name, without a source:

```blood nocheck title="shop/app/package.blood"
Package {
    name: "app"
    entry: "app.main"
    deps: [Dep { name: "prices" }]
}
```

Now every command at the top covers all members. Name a folder to narrow it: `blood test prices`.

A workspace has one `package.lock` and one set of [access grants](./packages.md#approve-access) at its top.

## Decide when to split

Start with one package. A second one is worth it when you want to publish a part, or limit what it may
touch. `caps: []` in a package makes sure that nothing in it reads files, the network or the clock:

```blood nocheck title="shop/prices/package.blood"
Package {
    name: "prices"
    caps: []
}
```

For tidiness alone, a namespace does the job.
