---
title: Tooltip
description: A few words about the control under the pointer.
icon: info
---

A tooltip says what a control does, for as long as the pointer rests on it.

::ui[tooltip]{height=150 title="Three buttons with tooltips" source}

Three buttons, **Build**, **Test** and **Publish**. Rest the pointer on one to read what it does. The line below says which was pressed last.

## Signature

```blood
pub fn tooltip_with<Msg>(mut v: ui.View<Msg>, key: str, visible: bool, text: str,
    theme: ui.tokens.Theme, config: TooltipConfig)

pub fn tooltip<Msg>(mut v: ui.View<Msg>, key: str, text: str, theme: ui.tokens.Theme)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `visible` | Whether it is there |
| `text` | What it says. It wraps at `config.max_width`, 240 points unless you set it |
| `theme` | `.Dark` or `.Light` |
| `config.open_delay_ms, config.cooldown_ms` | The times `TooltipState` works with, 450 and 300 milliseconds |

## When to use it

Use it to explain a button that shows only a symbol, or to name a shortcut. Nothing a reader needs should be in a tooltip alone: it is not there on a touch screen or for the keyboard.

## Keyboard

A tooltip takes no focus, and moving focus to a button does not show it.

## Showing it

`v.is_hovered(id)` says whether the pointer is on a control. The id of a control is the scope it is in and its key, `v.scope_id().child("button")`. The tooltip is laid out where you declare it, so give it a place of its own, or it moves what is around it.

`TooltipState` adds the usual delay: `on_enter`, `on_leave` and `tick` take it from hidden to visible and back. `ui` sends no message when the pointer enters a control, so a program that wants the delay has to notice the change itself.
