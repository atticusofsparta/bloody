---
title: Skeleton
description: Hold the place of what is still loading.
icon: clock
---

A skeleton has the shape of what will come, so that nothing jumps when it does.

::ui[skeleton]{height=190 title="A card while it loads and after" source}

A card with a grey circle and two grey lines. **Finish loading** puts a face and two lines of text in the same places, and **Load again** goes back.

## Signature

```blood
pub fn skeleton<Msg>(mut v: ui.View<Msg>, key: str, w: ui.Sizing, h: ui.Sizing,
    radius: f32, theme: ui.tokens.Theme)

pub fn skeleton_lines<Msg>(mut v: ui.View<Msg>, key: str, count: u64, line_h: f32,
    gap: f32, theme: ui.tokens.Theme)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `w, h` | Its size: `.Fixed(points)`, `.Fill` or `.Hug` |
| `radius` | Its corners. Half its height makes a circle |
| `count, line_h, gap` | For `skeleton_lines`, how many lines, how tall, and how far apart |
| `theme` | `.Dark` or `.Light` |

## When to use it

Use it for the first load of something with a known shape. It does not move or shimmer. For an action the reader started, a [progress bar](/docs/ui/kit/progress) says more.

## Keyboard

A skeleton takes no focus, and a screen reader skips it. Say in text that something is loading.
