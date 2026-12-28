---
title: Calling C
description: Use a C library from Blood, with its functions typed and its access written down.
---

Say which C functions you use, declare them as a service, and call them. There is no glue code to
write in C.

:::steps
### Name the functions in the manifest

`symbols` lists every C function the package may call. `common` says what to build and link on every
system.

```blood title="package.blood"
Package {
    name: "imaging"
    entry: "imaging.main"
    ffi: Ffi {
        symbols: ["average", "divide_all"]
        common: Link { c_sources: ["average.c"] }
    }
}
```

This is the C code. A library that is already installed goes in `libs: ["m"]` instead.

```c title="average.c" file=average.c cont
#include <errno.h>
#include <stddef.h>
#include <stdint.h>

double average(const uint8_t *values, size_t count) {
    uint64_t sum = 0;
    for (size_t i = 0; i < count; i++) sum += values[i];
    return count ? (double)sum / (double)count : 0.0;
}

int32_t divide_all(uint8_t *values, size_t count, uint32_t by) {
    if (by == 0) { errno = EINVAL; return -1; }
    for (size_t i = 0; i < count; i++) values[i] = (uint8_t)(values[i] / by);
    return 0;
}
```

### Declare them

```blood title="main.blood" cont
namespace imaging

extern service Native {
    fn average(values: [u8]) -> f64 = "average";
    fn divide_all(mut values: [u8], by: u32) -> i32 fails { std.os.Errno } = "divide_all";
}
```

A slice becomes a pointer and a length, which is how most C functions take data. With
`fails { std.os.Errno }`, a negative result turns into a failure that holds `errno`.

### Call them

An `extern service` is a service like any other, so callers need it, and it is its own layer:

```blood title="main.blood" cont
/// How bright an image is, from 0 to 255.
fn brightness(pixels: [u8]) -> f64 needs { Native } { Native.average(pixels) }

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    provide { Native } {
        std.sys.Stdio.write_out("${brightness([10, 20, 60])}\n")?
    }
}

test "changes the values in place" {
    provide { Native } {
        let pixels: Vec<u8> = [10, 20]
        let _ = Native.divide_all(mut pixels, 2)?
        assert pixels == [5, 10]

        let result = try Native.divide_all(mut pixels, 0)
        assert result is .Err(_)
    }
}
```

```text output
30.0
```
:::

Wrap the service in ordinary functions such as `brightness`, and let the rest of the program use
those. A test can then supply another layer and run without the library.

## How types map

| In Blood | In C |
|---|---|
| `i32`, `u64`, `f64`, `bool` | `int32_t`, `uint64_t`, `double`, `bool` |
| `x: [T]` | `const T *x, size_t n` |
| `mut x: [T]` | `T *x, size_t n` |
| `std.ffi.CStr` | `const char *`, ending in a zero |
| `std.ffi.CSize` | `size_t` |
| `std.ffi.Ptr<T>`, `std.ffi.MutPtr<T>` | `const T *`, `T *` |
| A struct with `@repr(C)` | The same struct |

## Text

C text ends with a zero, and `str` does not. Write `c"..."` for a fixed text. To pass one that is
made at run time, copy it into an arena:

```blood title="package.blood"
Package {
    name: "greeter"
    ffi: Ffi { symbols: ["strlen"] }
}
```

```blood title="greeter.blood" cont
namespace greeter

extern service Libc { fn strlen(text: std.ffi.CStr) -> u64 = "strlen"; }

fn length(text: str) -> u64 needs { Libc } fails { std.Malformed } {
    provide { std.mem.Arena } {
        Libc.strlen(std.ffi.CStr.from_str(text)?)
    }
}

test "both kinds of text" {
    provide { Libc } {
        assert Libc.strlen(c"fixed") == 5
        assert length("made at run time")? == 16
    }
}
```

`from_str` fails with `Malformed` when the text has a zero in it.

## What you take on

Blood cannot check C code. A C function that keeps a pointer after it returns, or writes past the
length it got, breaks things that Blood otherwise protects.

So the permission is visible. A package that calls C has `ffi` in its manifest, and whoever uses that
package must write `allow_ffi: true` on the dependency.
