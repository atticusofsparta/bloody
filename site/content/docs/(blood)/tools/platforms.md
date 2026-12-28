---
title: Other platforms
description: Build for a different operating system or processor than your own.
icon: layers
---

After this page you know which systems Blood builds for, and what each one needs.

## Name the target

```sh
blood build app.main --target aarch64-unknown-linux-gnu -o app-arm64
```

| Target | For |
| --- | --- |
| `x86_64-unknown-linux-gnu` | Linux on Intel and AMD |
| `aarch64-unknown-linux-gnu` | Linux on Arm |
| `x86_64-unknown-linux-musl` | Linux without glibc, such as Alpine |
| `aarch64-apple-darwin` | macOS on Apple silicon |
| `x86_64-pc-windows-msvc` | Windows. Experimental |
| `wasm32-unknown-unknown` | [WebAssembly](./webassembly.md) |

For iPhone and other Apple devices, build a library with `--emit staticlib` and a target such as
`ios-arm64`. Xcode links it into an app.

:::note
We built for Linux and WebAssembly to write this page. What it says about Apple and Windows comes from Blood's
own documentation.
:::

## Bring the system libraries

Blood can write code for every target, but a program also needs the C library of the system it runs on.
Without it, the last step fails and says what is missing:

```console
$ blood build words.main --target x86_64-unknown-linux-musl -o words
error: native link failed for words.main -> words
link x86_64-unknown-linux-musl: exited 1
missing musl CRT or static libc for x86_64-unknown-linux-musl: install musl-dev (Debian/Ubuntu) or set BLOOD_MUSL_SYSROOT to a musl sysroot containing usr/lib/x86_64-linux-musl/crt1.o and libc.a
```

- For musl, install that package or set `BLOOD_MUSL_SYSROOT`.
- For another Linux, set `BLOOD_SYSROOT` to a folder with the libraries of that system.
- Apple targets need Xcode, and so a Mac.
- Windows programs are built on Windows.

A Linux library needs none of this. `--emit staticlib --target aarch64-unknown-linux-gnu` works anywhere,
because the C library is added later, when someone links it into a program.

If that is trouble, build on the target system instead. A [matrix in continuous
integration](./continuous-integration.md#test-on-several-systems) does it without any setup.

## Write code for one system

`std.os.target()` says what the program is built for. The compiler knows the answer, so only the matching
branch ends up in the program:

```blood
fn config_folder() -> str {
    match std.os.target() {
        .Windows => "AppData/Roaming",
        .MacOs => "Library/Application Support",
        .Linux => ".config",
        .Wasm => "",
    }
}

test "this system has one" {
    assert config_folder().len() > 0
}
```

Keep such functions few and small. `std.sys` and `std.path` already hide most differences.
