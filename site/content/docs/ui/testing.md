---
title: Test a view
description: Press buttons and check the result, without a window.
icon: flask
---

`draw` and `on` are plain functions, so the simplest test calls `on` and looks at the model.

```blood title="main_tests.blood"
namespace hello

test "a press is counted" {
    let s = Model {}
    let _ = on(mut s, Msg.Add, ui.Cmds.new<Msg>())
    assert s.count == 1
}
```

## Go through the window

A `ui.Scene` lays a program out and routes input to it. With a headless window and measured text it needs neither a screen nor a graphics card.

```blood title="main_tests.blood"
test "the button sends its message" {
    let app = Model {}
    let scene = ui.Scene.open<Msg>(64, 320.0, 160.0)
    let window = ui.Window.headless(.Dark)
    let _ = scene.step_with(app, mut window, ui.OutlineText {}, draw)

    let add = ui.key("root").child("add")
    scene.input_with(mut app, .Activate { id: add }, draw, on)
    assert app.count == 1
}
```

`step_with` draws one frame. `input_with` hands in an event, runs `on` and draws again.

| Event | Is |
|---|---|
| `.Activate { id }` | A press by way of a screen reader. It needs no position |
| `.Down { x, y }`, `.Up { x, y }` | The mouse button |

`ui.key("root").child("add")` is the id of a control: the keys of the containers it is in, and its own.

Run both tests with `blood test`. They are compiled together with the window code of your system, so what [your first window](/docs/ui/first-window) says about Linux goes for them too.

## What this does not show

The test knows where things are and what they answer. It does not know how they look, and its letters are all equally wide. Look at a window too, and at the browser if you publish there.
