---
title: WebAssembly
description: Run Blood in a browser and let it talk to JavaScript.
---

You need `wasm-ld`, which is part of LLVM's `lld` package.

## A function for the browser

Any [exported library](./from-c.md) can be built for the web:

```blood title="package.blood"
Package {
    name: "textstats"
    ffi: Ffi { symbols: ["ts_words"] }
}
```

```blood title="textstats.blood" cont
namespace textstats

@export("ts_words")
pub fn ts_words(text: [u8]) -> u64 {
    let count: u64 = 0
    for word in (std.bytes.to_str(text) ?? "").split(" ") {
        if word.len() > 0 { count += 1 }
    }
    count
}
```

```console output
$ blood build textstats --target wasm32-unknown-unknown --emit cdylib -o textstats.wasm
ok: built textstats -> textstats.wasm
```

WebAssembly only knows numbers. To pass text, JavaScript puts the bytes in the module's memory and
passes where they are:

```js title="textstats.js"
const file = fetch("textstats.wasm");
const { instance } = await WebAssembly.instantiateStreaming(file);
const wasm = instance.exports;
wasm.__wasm_call_ctors(); // once, before the first call

function countWords(text) {
  const data = new TextEncoder().encode(text);
  const at = wasm.blood_alloc(data.length, 16) >>> 0;
  if (at === 0) throw new Error("out of memory");
  new Uint8Array(wasm.memory.buffer, at, data.length).set(data);
  try {
    return Number(wasm.ts_words(at, data.length));
  } finally {
    wasm.blood_free(at, data.length);
  }
}

countWords("one two three"); // 3
```

Three things to know:

- A `u64` arrives as a `BigInt`. `Number(...)` makes it an ordinary number.
- A `u32` arrives as a signed number. `x >>> 0` makes it positive again.
- The memory may move when it grows. Make the `Uint8Array` again after each call, and do not keep it.

## Calling JavaScript

Declare what the page offers as an `extern service`. The linker has to be told that these functions
come later:

```blood title="package.blood"
Package {
    name: "page"
    ffi: Ffi {
        symbols: ["set_title", "start"]
        common: Link { ld_flags: ["--allow-undefined"] }
    }
}
```

```blood title="page.blood" cont
namespace page

extern service Browser {
    fn set_title(text: [u8]) = "set_title";
}

fn greet(name: str) needs { Browser } { Browser.set_title("Hello, $name") }

@export("start")
pub fn start() { provide { Browser } { greet("Ada") } }
```

```console output
$ blood build page --target wasm32-unknown-unknown --emit cdylib -o page.wasm
ok: built page -> page.wasm
```

```js title="page.js"
let memory;
const env = {
  set_title(at, length) {
    const bytes = new Uint8Array(memory.buffer, at >>> 0, length);
    document.title = new TextDecoder().decode(bytes);
  },
};
const file = fetch("page.wasm");
const { instance } = await WebAssembly.instantiateStreaming(file, { env });
memory = instance.exports.memory;
instance.exports.start(); // the title is now "Hello, Ada"
```

Ask the page for the time and for random numbers in the same way.

:::warning[The flag hides mistakes]
Without `--allow-undefined`, a module that reads a file or asks the system for random numbers does not
build. With it, the module builds, and the browser refuses to load it, because nobody supplies `open`
or `getentropy`. `WebAssembly.Module.imports(module)` lists what a module expects.

Give code for the web a package of its own, so that the flag affects nothing else.
:::

## Whole programs and user interfaces

You do not have to write this for an app. The [native UI library](../../ui/index.md) also runs in the
browser, and brings its own JavaScript.

## What a browser cannot do

Code that uses files, random numbers, other programs or connections does not build. The clock always
reads 0, and printing fails when it is called.
[Know the limits](../tools/webassembly.md#know-the-limits) has the list, with what you see in each case.
