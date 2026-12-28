---
title: Model, messages and draw
description: How a ui program holds its state, draws it and changes it.
icon: file-code
---

A `ui` program has four parts. The model is all it remembers. A message is one thing that can happen. `draw` describes the window for a model, and `on` changes the model when a message arrives.

::ui[checklist]{height=290 title="A release checklist" source}

The view shows two tabs, **Checklist** and **Status**. The first has a switch for each of three tasks, the second a bar with how many are done. **Publish** can be pressed when all three are.

## Follow one press

:::steps
### The reader presses a switch
`draw` had passed it a message, `Msg.Toggle(1)`. `ui` hands that message to `on`.

### `on` changes the model
It flips the second entry of `done` and returns. It does not touch the window, and could not: it has only the model.

### `ui` calls `draw` again
`draw` reads the new model and describes the whole window anew. `ui` compares that with the last description, and draws what is different.
:::

So there is no code that keeps the badge at the top in step with the switches. `draw` counts them each time.

## Rules worth knowing

- `draw` only reads. It gets the model on loan and cannot change it.
- `draw` can run at any time and more than once for a frame. Do nothing in it that must happen exactly once.
- Give every control a key that stays the same. It is how `ui` knows that the button in this frame is the one from the last.
- Put `@derive(Copy)` on `Msg` when its variants allow it. A message that owns memory, such as an edit of a text field, cannot be copied.

## Do something later

`on` also gets `cmds`, which collects what should happen after it returns.

| Call | Does |
|---|---|
| `cmds.send(msg)` | Sends another message right away |
| `cmds.after(delay, msg)` | Sends one after a time, such as `std.time.millis(250)` |
| `cmds.focus(id)` | Moves the keyboard focus |
| `cmds.quit()` | Closes the program |

A clock is a message that asks for itself again. The [toasts](/docs/ui/kit/toast) and the [progress bar](/docs/ui/kit/progress) work this way, and both stop asking when there is nothing left to do.
