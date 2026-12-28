---
title: Switch
description: Turn a setting on or off, at once.
icon: sliders
---

A switch is a setting that takes effect the moment it changes.

::ui[switch]{height=200 title="Three switches" source}

Two settings, each a row with its label on the left and the switch at the far right. Below the line is the compact switch, whose label says **Online** or **Offline**.

## Signature

```blood
pub fn switch<Msg>(mut v: ui.View<Msg>, key: str, label: str, checked: bool,
    move msg: Msg, theme: ui.tokens.Theme)

pub fn switch_compact<Msg>(mut v: ui.View<Msg>, key: str, label: str, checked: bool,
    move msg: Msg, theme: ui.tokens.Theme)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `label` | The text on it, which is also its name for a screen reader |
| `checked` | Whether it is on |
| `msg` | What `on` receives when it is pressed. The view above sends the new value, `Msg.Reports(!s.reports)` |
| `theme` | `.Dark` or `.Light` |

## When to use it

Use a switch for a setting that needs no button to save it. In a form that is sent as a whole, use a [checkbox](/docs/ui/kit/checkbox).

## Keyboard

Tab moves to it. Enter and Space press it.

Both forms fill the width of their container. Put one in a column with a fixed width to keep the switch near its label.
