---
title: Calling Blood from C
description: Build a library in Blood that C, C++, Python or any other language can load.
---

Mark the functions with `@export`, and build a library with a header.

```blood title="package.blood"
Package {
    name: "textstats"
    ffi: Ffi { symbols: ["ts_words", "ts_upper"] }
}
```

```blood title="textstats.blood" cont
namespace textstats

fn words(text: str) -> u64 {
    let count: u64 = 0
    for word in text.split(" ") { if word.len() > 0 { count += 1 } }
    count
}

@export("ts_words")
pub fn ts_words(text: [u8]) -> u64 {
    words(std.bytes.to_str(text) ?? "")
}

@export("ts_upper")
pub fn ts_upper(mut text: [u8]) {
    for i in 0..text.len() {
        if text[i] >= 'a' && text[i] <= 'z' { text[i] -= 32 }
    }
}

test "counts words" { assert words("one two  three") == 3 }
```

```c title="use.c" file=use.c cont
#include <stdio.h>
#include <string.h>
#include "textstats.h"

int main(void) {
    char text[] = "one two three";
    ts_upper((uint8_t *)text, strlen(text));
    unsigned long long n = ts_words((const uint8_t *)text, strlen(text));
    printf("%llu words in %s\n", n, text);
    return 0;
}
```

```console output
$ blood build textstats --emit staticlib --emit-header textstats.h -o libtextstats.a
ok: built textstats -> libtextstats.a
$ clang use.c libtextstats.a -lm -o use
$ ./use
3 words in ONE TWO THREE
```

For a library that is loaded when the program runs, use `--emit cdylib` and a name that ends in `.so`,
or `.dylib` on macOS.

## What an exported function may look like

- It takes numbers, `bool`, slices, pointers and `@repr(C)` structs. For text, take `[u8]` or a
  `std.ffi.CStr`, not `str`.
- A slice becomes a pointer and a length in the header.
- It cannot return a slice. Let the caller pass memory to fill, as `mut out: [u8]`, and return how much
  you wrote.
- It cannot have `fails`, or type parameters. Turn errors into a number that the caller knows.
- It cannot `need` services such as files. Supply them inside, with `provide`.

## When it goes wrong inside

A trap does not end the host program. The call returns zero, and `blood_last_trap_code()` and
`blood_last_trap_msg()`, which are in the header, say what happened. Check them where zero is not a
normal answer.
