---
title: Build and run
description: Start a program while you work, build one to ship, and make it smaller or faster.
icon: rocket
---

After this page you can run a program, build one that others can use, and choose between size and speed.

## Run while you work

```sh
blood run                       # the entry in package.blood
blood run app.import -- a.csv   # another one, with arguments
```

What comes after `--` goes to your program. `blood run` builds without optimization, which is quick to
build and slow to run. Add `--release` when speed matters.

## Run a single file

A file needs no project:

```blood nocheck title="hello.blood"
#!/usr/bin/env blood
pub fn main() {
    provide { std.sys.Host } { std.sys.Stdio.eprintln("hello") }
}
```

```sh
blood run hello.blood
chmod +x hello.blood && ./hello.blood
```

It can use `std`, but no packages.

## Build a program

```console
$ blood build app.main -o app
ok: built app.main -> app
```

`blood build` makes an optimized program. Copy it to another machine with the same system and it runs. It
needs no Blood and no other files.

A program built on Linux needs a C library at least as new as yours. Build on the oldest system you
support.

## Make it faster or smaller

| Option | Effect |
| --- | --- |
| `--opt 3` | tries harder to be fast |
| `--opt s`, `--opt z` | prefers small, and very small |
| `--lto thin` | optimizes across all parts. Slower to build |
| `--dev` | does not optimize at all |
| `--symbols` | keeps names and line numbers, for debuggers and profilers |

Measure before you keep one of them. See [Profile a program](./profiling.md).

A profile tells the compiler what your program really does. Build once to record it, run it on typical
work, and build again:

```sh
blood build app.main -o app --pgo generate=profiles
./app typical-input
llvm-profdata merge -o merged.profdata profiles
blood build app.main -o app --pgo use=merged.profdata
```

`llvm-profdata` comes with Clang. Record again after large changes.

## Mind older processors

Programs for x86-64 use instructions that processors have had since about 2013. On an older one they stop
at once. Build for those with:

```sh
BLOOD_CPU=generic blood build app.main -o app
```

## Build a library for C

```sh
blood build shapes --emit cdylib --emit-header shapes.h -o libshapes.so
```

`cdylib` is a shared library. `staticlib` is an archive to link in, for Linux and for Apple devices with an
Arm processor. The header has every function marked `@export`. Such functions must also be listed in the
manifest, as the first step of [WebAssembly](./webassembly.md) shows.

## Next

- [Other platforms](./platforms.md) builds for a different system.
- [WebAssembly](./webassembly.md) runs Blood in a browser.
