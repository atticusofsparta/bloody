---
title: Packages
description: Add, update and remove packages, and decide what each of them may touch.
icon: package
---

After this page you can use other people's code, know exactly what it may do, and share your own.

## Add a package

```console
$ blood pkg add csv
pkg: added csv
  Dep { name: "csv", source: .Blood }
  + csv 0.1.0 (2d107f137191)
```

That adds one line to `package.blood`, and pins the exact contents in `package.lock`. Commit both files.

There are three sources:

| Source | Command | What it is |
| --- | --- | --- |
| Blood | `blood pkg add csv` | [a first-party package](../libraries/index.md), in the version that fits your compiler |
| Git | `blood pkg add github:owner/repo@v1.0.0` | a tag or a full commit. Use `--path` for a folder inside |
| Workspace | `blood pkg add ../prices` | a package beside yours |

There is no central registry, and packages have no install scripts.

Use `--test` for a package that only your tests need.

## Approve access

A package you fetch can do nothing on its own. If it wants files, the network or the clock, Blood stops
and shows you what to approve:

```console
$ blood pkg add http
pkg: authority approval required (no files modified)
  direct dependency 'http' requires caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler]
    manifest: Dep { name: "http", source: .Blood, caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] }
    flags:    --caps Clock,Fs,Net,Process,Random,Scheduler
  transitive dependency 'schedule' (via http -> schedule) requires caps: [.Clock]
    grants:   Grant { via: ["http", "schedule"], caps: [.Clock] }
  transitive dependency 'tls' (via http -> tls) requires caps: [.Fs]
    grants:   Grant { via: ["http", "tls"], caps: [.Fs] }
  transitive dependency 'tls.io' (via http -> tls.io) requires caps: [.Fs, .Net]
    grants:   Grant { via: ["http", "tls.io"], caps: [.Fs, .Net] }
```

Read it, and copy the lines you agree with into `package.blood`:

```blood title="package.blood"
Package {
    name: "app"
    deps: [
        Dep {
            name: "http"
            source: .Blood
            caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler]
        }
    ]
    grants: [
        Grant { via: ["http", "schedule"], caps: [.Clock] }
        Grant { via: ["http", "tls"], caps: [.Fs] }
        Grant { via: ["http", "tls.io"], caps: [.Fs, .Net] }
    ]
}
```

Then run `blood pkg lock`.

- `caps` on a `Dep` is for a package you use yourself.
- A `Grant` is for a package that one of yours uses. `via` is the way to it, starting at your own.
- In a workspace, grants go into `workspace.blood`.

If a later version asks for more, Blood stops again. An update cannot take new rights in silence.

The words are `.Fs`, `.Net`, `.Process`, `.Env`, `.Stdio`, `.Tty`, `.Clock`, `.Random`, `.Db` and
`.Scheduler`.

:::warning[C code is not contained]
`allow_ffi: true` lets a package run C code. That code has all the rights of your program, and none of the
limits above apply to it. Read what the package links before you allow it.
:::

## Limit your own code

`caps` works for your package too. It lists what the package may connect to the real system. Here that is
files, and the clock in tests only:

```blood title="package.blood"
Package {
    name: "report"
    caps: [.Fs]
    test_caps: [.Clock]
}
```

```blood title="report.blood" cont fails=service_wiring
namespace report

pub fn stamp() -> std.time.Timestamp {
    provide { std.sys.Clock.Live } { std.sys.Clock.wall() }
}
```

```console output
$ blood check
[check] rejected service_wiring: cannot provide `std.sys.Clock.Live`: package does not declare capability `.Clock` (report.stamp) at report.blood:4:5 (expr 0)
...
```

A function may still say that it needs a clock. Then the caller decides which one it gets:

```blood title="report.blood" cont
pub fn stamp() -> std.time.Timestamp needs { std.sys.Clock } { std.sys.Clock.wall() }

test "it is later than 2020" {
    provide { std.sys.Clock.Live } { assert std.time.utc(stamp()).date.year > 2020 }
}
```

## Update and remove

| Command | What it does |
| --- | --- |
| `blood pkg update` | Moves every package to the newest version its source allows. Name one to move only that. |
| `blood pkg remove csv` | Removes the line and what nothing else needs. |
| `blood pkg lock` | Writes `package.lock` again after you edited a manifest by hand. |
| `blood pkg fetch` | Downloads everything in the lock file, for working offline. |
| `blood pkg why tls` | Shows which package brought another one in. |
| `blood pkg info csv` | Shows the source, version and access of a package. |

Add `--dry-run` to `add`, `remove` or `update` to see the result without changing a file.

First-party packages follow the compiler. A new compiler brings new versions of them.

## Share a package

Push it to a Git repository and give it a tag:

```sh
git tag v0.1.0
git push --tags
```

Others add it with `blood pkg add github:you/shapes@v0.1.0`. Say in the README which access it needs and
why. Fewer rights make a package easier to trust.
