---
title: WebAssembly
description: Build Blood for the browser, and pass numbers and text between JavaScript and Blood.
icon: globe
---

After this page you can call a Blood function from JavaScript.

You need `wasm-ld`, which comes with LLVM. On Ubuntu and Debian it is in the package `lld`.

:::steps
### Export a function

Mark what JavaScript may call with `@export` and the name it gets there. List the same names in the
manifest. A name that is not listed is refused:

```blood title="package.blood"
Package {
    name: "mix"
    ffi: Ffi { symbols: ["add", "count_spaces"] }
}
```

Numbers go across as they are:

```blood title="lib.blood" cont
namespace mix

@export("add")
pub fn add(a: i32, b: i32) -> i32 { a + b }
```

### Build a module

```console output
$ blood build mix --target wasm32-unknown-unknown --emit cdylib -o mix.wasm
ok: built mix -> mix.wasm
```

### Call it

```js title="page.js"
const { instance } = await WebAssembly.instantiateStreaming(fetch("mix.wasm"));
const { add, __wasm_call_ctors } = instance.exports;

__wasm_call_ctors?.();
console.log(add(2, 3));
```
:::

`__wasm_call_ctors` prepares global values. Call it once, before anything else, if the module has it.

## Pass text and bytes

JavaScript and the module share one block of memory. Text goes in as an address and a length:

```blood title="lib.blood" cont file=spaces.blood
namespace mix

/// Counts the spaces in the text.
@export("count_spaces")
pub fn count_spaces(text: [u8]) -> u32 {
    let n: u32 = 0
    for i in 0..text.len {
        if text[i] == ' ' { n += 1 }
    }
    n
}
```

```js title="page.js"
const { memory, blood_alloc, blood_free, count_spaces } = instance.exports;

const bytes = new TextEncoder().encode("one two three");
const at = blood_alloc(bytes.length, 16) >>> 0;
new Uint8Array(memory.buffer).set(bytes, at);
console.log(count_spaces(at, bytes.length));
blood_free(at, bytes.length);
```

Three rules save time:

- Write `>>> 0` after a call that returns an address. JavaScript reads large ones as negative.
- Make a new `Uint8Array` after each call that may allocate. The old one can point to nothing.
- A `u64` arrives as a `BigInt`. Large ones look negative, and `BigInt.asUintN(64, value)` corrects them.

## Know the limits

- There are no files, sockets or threads. Code that reaches them does not build, and neither does
  `std.sys.MemFs`. Put what differs behind a [service](../effects/services.md) of your own, and provide a
  layer for the browser.
- `dbg` prints nothing in a release build.
- A trap, such as a division by zero, arrives as a `RuntimeError`. Throw the instance away and make a new
  one.
- `wasm32-wasip1` exists, but links only code that makes no system calls. Even printing fails.

## Make it small

`--opt z` gives the smallest module. The two functions on this page come to:

| Built with | Size | After gzip |
| --- | --- | --- |
| nothing extra | 2.7 kB | |
| `--opt z` | 2.1 kB | 1.2 kB |

Modules grow with what they use. A program that counts words with a map is 42 kB. Let your server compress
them.
