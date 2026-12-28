---
title: Your first window
description: Open a window with a button in it, step by step.
icon: rocket
---

You end up with a program of two files that opens a window, counts presses and closes with Escape. [Platforms](/docs/ui/platforms) says what your system needs first.

:::steps
### Name the packages

`ui` calls the graphics and window functions of your system, so the manifest has to allow that.

```blood title="package.blood"
Package {
    name: "hello"
    entry: "hello.main"
    deps: [
        Dep { name: "ui", source: .Blood, allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"] }
    ]
}
```

### Say what can change

The model holds what the program remembers, and a message is one thing that can happen to it.

```blood title="main.blood"
namespace hello

@derive(Copy)
enum Msg { Add, Quit }

struct Model { count: u64 = 0 }
```

### Draw it

`draw` describes the window. It runs again after every message.

```blood title="main.blood"
fn draw(s: Model, mut v: ui.View<Msg>) {
    let root = v.style(ui.Style { pad: ui.Insets.all(24.0) })
    v.col("root", ui.Box { h: .Fill, gap: 12.0, style: root }) { mut v =>
        v.key(.Escape, ui.Mods {}, Msg.Quit)
        v.label("Pressed ${s.count} times")
        ui.kit.button(mut v, "add", "Press me", ui.kit.ButtonStyle { kind: .Primary }, .Dark, Msg.Add)
    }
}
```

### Answer the messages

`cmds` holds what should happen once `on` is done. Closing the window is one such thing.

```blood title="main.blood"
fn on(mut s: Model, move msg: Msg, move cmds: ui.Cmds<Msg>) -> ui.Cmds<Msg> {
    match msg {
        Msg.Add => s.count += 1
        Msg.Quit => cmds.quit()
    }
    cmds
}
```

### Open the window

The two numbers are its size in points. `ui.run` returns when the window closes: 0 when all went well, 2 when the window could not be opened.

```blood title="main.blood"
pub fn main() -> u8 {
    provide { ui.WindowHost } {
        ui.run("Hello", 320.0, 160.0, Model {}, draw, on)
    }
}
```

### Run it

```console
$ blood run hello.main
```
:::

:::warning[On Linux, work inside Blood's repository]
Blood 0.0.19 does not build `ui` on Linux as a package it has fetched. It compiles the C code of such packages without inline assembly, and the Linux part of `ui` uses some. In a checkout of [Blood's repository](https://github.com/anomalyco/blood) `ui` is a local package, and the program builds. Put the two files in `pkg/hello` there, and write the dependency without `source` and `allow_callbacks`:

```blood
Dep { name: "ui", allow_ffi: true }
```
:::

## The same code in a page

A [live view](/docs/framework/writing/live-views) has the same model, messages, `draw` and `on`. Only `main` is missing, because the page opens the surface. The views in these pages can be copied into a program, and get a `main` like the one above.

A window from `ui.run` is dark. For a light one, for several windows, or for a smallest size, use `ui.Window.open` or the package `ui.app`.
