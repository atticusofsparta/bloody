---
title: Dialog
description: Ask something before anything else can happen.
icon: window
---

A dialog lies over the window until it is answered.

::ui[dialog]{height=300 title="A dialog that asks before a project is deleted" source}

**Delete project** opens a dialog with a title, a sentence and two buttons, **Cancel** and **Delete**. The page behind it goes dark and cannot be pressed.

## Signature

```blood
pub fn dialog<Msg: std.Clone>(mut v: ui.View<Msg>, key: str, open: bool, title: str,
    theme: ui.tokens.Theme, move on_close: Msg, body: |mut ui.View<Msg>| -> ())
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `open` | Whether it is there. Closed, it draws nothing |
| `title` | The line at its top. An empty one is left out |
| `theme` | `.Dark` or `.Light` |
| `on_close` | What `on` receives for Escape or a press beside the dialog |
| `body` | Draws what is below the title |

## When to use it

Use a dialog when the answer decides what happens next. To tell the reader something that needs no answer, use a [toast](/docs/ui/kit/toast). Name the buttons after what they do: **Delete**, not **OK**.

## Keyboard

Escape closes it. Tab moves between the controls inside.

## Where it goes

A dialog fills the box it is declared in, so declare it last in a `stack` that covers the window, as the view does. Its panel is 420 points wide, and the width cannot be changed.

:::note[Rows inside a dialog]
Blood 0.0.19 refuses a dialog whose body opens a block of its own, such as a `v.row`. Put the row in a function and call it, as `answers` does above. A card has no such limit.
:::
