---
title: Terminal interfaces
description: Build a full-screen program for the terminal with tui, with keys, mouse and tests that need no terminal.
icon: window
---

After this page you can build an interactive program that fills the terminal, and test it without one.

```add
tui
```

For a program that prints and ends, [command-line programs](./command-line.md) is the page you want.

## Describe the screen

A `tui` program has a state, a function that draws it, and a list of messages that change it. The drawing
function runs again for every frame, so it only reads the state:

```blood title="tasks.blood" deps=tui
namespace tasks

@derive(std.Eq)
pub enum Msg { Up, Down, Toggle, Quit }

pub struct Tasks {
    names: Vec<str>,
    done: Vec<bool>,
    at: u64 = 0,
}

pub fn draw(mut tasks: Tasks, mut v: tui.View<Msg>) {
    v.col_keyed("root", width: .Fill, height: .Fill, padding: .x(1)) { v =>
        v.text("Tasks", bold: true)
        for i in 0..tasks.names.len() {
            let mark = if tasks.done[i] { "x" } else { " " }
            let cursor = if i == tasks.at { ">" } else { " " }
            v.text("$cursor [$mark] ${tasks.names[i]}")
        }
        v.button("quit", "Quit", .Quit)
    }
}

pub fn update(mut tasks: Tasks, move msg: Msg) -> tui.Action {
    match msg {
        .Up => { if tasks.at > 0 { tasks.at -= 1 } },
        .Down => { if tasks.at + 1 < tasks.names.len() { tasks.at += 1 } },
        .Toggle => { tasks.done[tasks.at] = !tasks.done[tasks.at] },
        .Quit => return .Quit,
    }
    .Redraw
}
```

`row` and `col` place their children next to each other or below each other. Sizes are whole cells:
`.Hug` is as large as the content, `.Fill` takes the rest and `.fixed(20)` is exactly that. The versions
that end in `_keyed` take a name, which a part needs when it can be focused, clicked or scrolled.

`tui.kit` has larger parts: panels, tabs, tables, dialogs, a status bar and key hints.

## Turn keys into messages

Keys that no widget used arrive as terminal events:

```blood title="tasks.blood" cont
pub fn on_event(mut tasks: Tasks, event: terminal.Event, _bytes: [u8]) -> tui.Action {
    match event {
        .Key { code, kind, .. } if kind != terminal.KEY_RELEASE => {
            if code == terminal.KEY_UP { return update(mut tasks, .Up) }
            if code == terminal.KEY_DOWN { return update(mut tasks, .Down) }
            if code == ' ' { return update(mut tasks, .Toggle) }
            if code == 'q' { return update(mut tasks, .Quit) }
            .None
        },
        _ => .None,
    }
}
```

:kbd[Ctrl+C] ends the program by itself. The terminal is put back as it was, also when the program fails.

## Run it

A program that takes over the terminal needs the system's C library. Allow it with one line in the manifest:

```blood title="package.blood" cont {3}
Package {
    name: "tasks"
    ffi: Ffi {}
    // and the lines that `blood pkg add tui` wrote
}
```

`tui.run` opens the terminal and calls your three functions:

```blood title="tasks.blood" cont
pub fn main() -> u8 {
    provide {
        std.sys.Host, std.os.Libc, std.os.ExitCleanup,
        terminal.HostSys, terminal.TermWakeCtlSys,
    } {
        let config = tui.RunConfig { title: "Tasks" }
        let rt = tui.Runtime.new<Msg>(80, 24, .Dark, terminal.caps_from_env(), config)
        let tasks = Tasks {
            names: ["Write", "Test", "Ship"],
            done: [false, false, false],
        }
        let wake = terminal.WakeChannel.open()
        defer wake.close()
        let inbox = std.sync.Channel.new<Msg>(16)
        defer inbox.release()
        let status = tui.run(
            mut rt, mut tasks, config, wake, inbox, draw, update, on_event,
        )
        if status == 0 { 0 } else { 1 }
    }
}
```

The inbox is for work in the background. A task sends a message to it and wakes the screen with
`wake.waker().wake()`.

## Test without a terminal

`tui.TestApp` draws into memory. Look at the text, press keys and click:

```blood title="tasks.blood" cont
test "a task can be ticked" {
    let tasks = Tasks { names: ["Write", "Test"], done: [false, false] }
    let app = tui.TestApp.new<Msg>(30, 8)
    let _ = update(mut tasks, .Down)
    let _ = update(mut tasks, .Toggle)
    let _ = app.draw { v => draw(mut tasks, mut v) }
    assert app.contains("  [ ] Write")
    assert app.contains("> [x] Test")
}
```

`tui.lint_layout` finds parts that got no room at all. Run it in a test at the smallest size you support.

## Show text from outside safely

Text from a file, the network or another program can hold control codes that change the terminal. Draw it
with `v.text_untrusted`, or clean it with `terminal.sanitize` first.
