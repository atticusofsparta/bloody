---
title: Terminal UI
description: The same idea in a terminal, with the tui package.
icon: terminal
---

`tui` draws in a terminal. It has the same parts as `ui`, a model, messages, `draw` and `on`, but it is a package of its own: sizes are whole cells, and there is no graphics card and no C code involved.

```blood title="package.blood"
Package {
    name: "tasks"
    caps: [.Env, .Stdio]
    deps: [Dep { name: "tui", source: .Blood, caps: [.Env], allow_ffi: true }]
    grants: [Grant { via: ["tui", "terminal"], caps: [.Env], allow_ffi: true }]
}
```

`tui` builds on the package `terminal`, which calls your system. The grant allows that. `blood pkg add tui` prints both lines for you.

```blood title="main.blood"
namespace tasks

@derive(Copy)
enum Msg { Toggle(u64) }

const NAMES: [str; 3] = ["Run the tests", "Write the notes", "Set the version"]

struct Model { done: [bool; 3] = [true, false, false] }

fn draw(s: Model, mut v: tui.View<Msg>) {
    let count: u64 = 0
    for d in s.done { if d { count += 1 } }
    v.col(tui.Box { gap: 1 }) { mut v =>
        v.text("Release: $count of 3 done")
        v.col() { mut v =>
            for i in 0..NAMES.len() {
                let mark = if s.done[i] { "x" } else { " " }
                let name = NAMES[i]
                v.button("task$i", "[$mark] $name", Msg.Toggle(i))
            }
        }
    }
}

fn on(mut s: Model, msg: Msg) {
    match msg {
        Msg.Toggle(i) => s.done[i] = !s.done[i]
    }
}
```

## See it without a terminal

`tui.TestApp` is a terminal in memory. Draw into one, and `text()` is what would be on the screen. It is how you test a `tui` program, and it can print one too:

```blood title="main.blood"
pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    let s = Model {}
    let app = tui.TestApp.new<Msg>(32, 6)
    let _ = app.draw() { mut v => draw(s, mut v) }
    std.sys.Stdio.write_out(app.text())?
}
```

```console
$ blood run tasks.main
Release: 1 of 3 done

 [x] Run the tests
 [ ] Write the notes
 [ ] Set the version
```

`app.press(key, mods)` and `app.click(column, row)` hand in a key or a click. Both return the place of the message among those of the frame, or `.None` when nothing was hit:

```blood title="main_tests.blood"
namespace tasks

test "a click finds the second task" {
    let s = Model {}
    let app = tui.TestApp.new<Msg>(32, 6)
    let _ = app.draw() { mut v => draw(s, mut v) }

    assert app.contains("[ ] Write the notes")
    assert app.click(1, 3) == .Some(1)
    assert app.click(30, 0) is .None

    on(mut s, Msg.Toggle(1))
    let _ = app.draw() { mut v => draw(s, mut v) }
    assert app.row(0) == "Release: 2 of 3 done"
}
```

## Take over the terminal

`tui.run` opens the terminal, reads the keys and draws until `on` answers `tui.Action.Quit`. It switches to the other screen of the terminal and puts everything back at the end.

:::warning[Only inside Blood's repository]
`tui.run` needs the service `terminal.TermWakeCtlSys`. Blood 0.0.19 does not let a project of your own provide it, so a program with `tui.run` compiles only as a package in a checkout of [Blood's repository](https://github.com/anomalyco/blood). Drawing and testing, as above, work anywhere.
:::

| Setting of `tui.RunConfig` | Does |
|---|---|
| `alt_screen` | Uses the whole terminal. Turn it off to draw below the prompt, `inline_rows` high |
| `mouse` | Listens to the mouse |
| `tick_ms` | Wakes the program this often. 0 leaves it asleep until something happens |
| `title` | Sets the title of the terminal |

Tab moves between buttons, and Enter presses one. For text from outside, such as a file name, use `v.text_untrusted`. It keeps control characters out of the terminal.
