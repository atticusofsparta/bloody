---
title: Progress and meter
description: How far along, how full, or just busy.
icon: clock
---

A bar shows how much is done, and a meter how much is used.

::ui[progress]{height=150 title="A download and a disk" source}

**Download** fills the wide bar in a few seconds and counts the percentage. As it does, the meter beside **Disk used** goes from green to amber and red.

## Signature

```blood
pub fn progress_bar<Msg>(mut v: ui.View<Msg>, key: str, value: f32, width: f32,
    theme: ui.tokens.Theme)

pub fn meter<Msg>(mut v: ui.View<Msg>, key: str, value: f32, warn_at: f32,
    danger_at: f32, width: f32, theme: ui.tokens.Theme)

pub fn spinner<Msg>(mut v: ui.View<Msg>, key: str, size_pt: f32, color: ui.Color)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `value` | How much, from 0 to 1 |
| `width` | How long it is. 0 or less fills the container |
| `warn_at, danger_at` | Where a meter turns amber, and where red |
| `size_pt, color` | For `spinner`, how large it is and its color |
| `theme` | `.Dark` or `.Light` |

## When to use it

Use a bar when you know how much there is to do, and the spinner when you do not. For something that is over in a moment, show neither.

## Keyboard

None of them takes the focus.

:::warning[The spinner does not show in the browser]
There is a gap beside **Downloading** where the spinner should turn. It is drawn on a `ui` canvas, and the browser host of Blood 0.0.19 does not draw canvases. It is there to be seen in a window.
:::
