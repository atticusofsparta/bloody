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
`ios-arm64`. For Android, see [Native UI](../ui/index.md).

## Bring the system libraries

Blood can write code for every target, but a program also needs the C library of the system it runs on.
Point Blood at a copy of it:

- `BLOOD_SYSROOT` is a folder with the libraries and headers of the other system.
- `BLOOD_MUSL_SYSROOT` is the same for musl.
- Apple targets need Xcode, and so a Mac.

If that is trouble, build on the target system instead. A [matrix in continuous
integration](./continuous-integration.md#test-on-several-systems) does it without any setup.

## Write code for one system

`@target` picks a definition by operating system:

```blood
@target(os: "windows")
fn config_folder() -> str { "AppData/Roaming" }

@target(os: "linux", os: "macos")
fn config_folder() -> str { ".config" }

test "every system has one" {
    assert config_folder().len() > 0
}
```

Keep such functions few and small. `std.sys` and `std.path` already hide most differences.
