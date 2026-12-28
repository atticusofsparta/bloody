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

On Linux, a program uses the C library of the system it runs on, and may refuse to start on a system much
older than the one it was built on. Build on the oldest system you support.

## Make it smaller or faster

A release build already uses the highest optimization level. These options change that:

| Option | Effect |
| --- | --- |
| `--opt s`, `--opt z` | prefers small, and very small |
| `--lto thin` | optimizes across all parts. Slower to build |
| `--symbols` | keeps names and line numbers, for debuggers and profilers |
| `--dev` | does not optimize at all |

For a program that counts words, the sizes on Linux are:

| Built with | Size |
| --- | --- |
| nothing extra | 133 kB |
| `--lto thin` | 131 kB |
| `--opt s` | 102 kB |
| `--opt z` | 100 kB |
| `--symbols` | 411 kB |
| `--dev` | 293 kB, and eight times slower |

Speed depends on the program. Measure before you keep an option. See [Profile a program](./profiling.md).

### Use a recorded profile

A profile tells the compiler which parts of your program run most. Build once to record it, run it on
typical work, and build again:

```sh
blood build app.main -o app --pgo generate=profiles
./app typical-input
llvm-profdata merge -o merged.profdata profiles
blood build app.main -o app --pgo use=merged.profdata
```

`llvm-profdata` must have the same version as the Clang that Blood uses. If it reports a `raw profile version
mismatch`, try the one with a number in its name, such as `llvm-profdata-20`. Record again after large changes.

This does not help every program. Compare both builds before you ship the second one.

## Mind older processors

Programs for x86-64 use instructions that processors have had since about 2013. On an older one they stop
at once. Build for those with:

```sh
BLOOD_CPU=generic blood build app.main -o app
```

## Build a library for C

Mark each function with `@export` and list it in the manifest:

```blood title="package.blood"
Package {
    name: "shapes"
    ffi: Ffi { symbols: ["area"] }
}
```

```blood title="shapes.blood" cont
namespace shapes

/// The area of a rectangle.
@export("area")
pub fn area(width: f64, height: f64) -> f64 { width * height }
```

Then build the library and its header, and use them from C:

```console output
$ blood build shapes --emit cdylib --emit-header shapes.h -o libshapes.so
ok: built shapes -> libshapes.so
```

```c title="main.c"
#include <stdio.h>
#include "shapes.h"

int main(void) { printf("%.1f\n", area(2.0, 3.5)); }
```

```sh
clang main.c -L. -lshapes -Wl,-rpath,'$ORIGIN' -o main
```

[Calling Blood from C](../interop/from-c.md) lists what such a function may take and return. `cdylib` is a
shared library. `staticlib` is an archive to link in, for Linux and for Apple devices with an
Arm processor.

## Next

- [Other platforms](./platforms.md) builds for a different system.
- [Build for WebAssembly](./webassembly.md) makes a module for the browser.
