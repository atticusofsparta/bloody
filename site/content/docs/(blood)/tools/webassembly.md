---
title: Build for WebAssembly
description: Build a module for the browser or Node, keep it small, and know what it cannot do.
icon: globe
---

You need `wasm-ld`, which comes with LLVM. On Ubuntu and Debian it is in the package `lld`.

Building is half of it. [WebAssembly](../interop/webassembly.md) explains how to pass text back and
forth, and how to call JavaScript from Blood.

:::steps
### Export a function

Mark what JavaScript may call with `@export` and the name it gets there. List the same names in the
manifest. A name that is not listed is refused:

```blood title="package.blood"
Package {
    name: "mix"
    ffi: Ffi { symbols: ["add"] }
}
```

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

In a browser:

```js title="page.js"
const { instance } = await WebAssembly.instantiateStreaming(fetch("mix.wasm"));
const { add, __wasm_call_ctors } = instance.exports;

__wasm_call_ctors?.();
console.log(add(2, 3));
```

In Node, read the file instead:

```js title="try.mjs"
import { readFileSync } from "node:fs";

const { instance } = await WebAssembly.instantiate(readFileSync("mix.wasm"));
instance.exports.__wasm_call_ctors?.();
console.log(instance.exports.add(2, 3));
```

```console
$ node try.mjs
5
```
:::

`__wasm_call_ctors` prepares global values. Call it once, before anything else, if the module has it.

## Make it small

`--opt z` gives the smallest module. One with `add` and a function that counts spaces comes to:

| Built with | Size | After gzip |
| --- | --- | --- |
| nothing extra | 2.7 kB | |
| `--opt z` | 2.1 kB | 1.2 kB |

Modules grow with what they use. A program that counts words with a map is 42 kB. Let your server compress
them.

## Know the limits

- Code that uses files or random numbers does not link. The build ends with `undefined symbol` and the name
  of the missing function.
- Code that starts a program or connects to a server does not build either. The message is `rejected emit`
  and names a function such as `pthread_self`. The same goes for `std.sys.MemFs`.
- The clock builds, but always reads 0.
- Printing builds, but fails with an `IoError`, and nothing appears. A `main` that passes the error on with
  `?` ends in a `RuntimeError`. `dbg` prints nothing in a release build.
- A trap, such as a division by zero, arrives as a `RuntimeError`. Throw the instance away and make a new
  one.
- `wasm32-wasip1` exists, but links only code that makes no system calls. Even printing fails.

Put what the browser does differently behind a [service](../effects/services.md) of your own, and provide a
layer for the browser.
