---
title: Slider
description: Choose a number by dragging.
icon: sliders
---

A slider is for a number where the feel matters more than the digits.

::ui[slider]{height=160 title="Three sliders" source}

**Volume** goes from 0 to 100 in steps of 10. **Zoom** goes from 50% to 200% without steps. **Locked** is disabled. The value stands to the right of the first two.

## Signature

```blood
pub fn slider<Msg: std.Clone>(mut v: ui.View<Msg>, key: str, label: str, value: f32,
    spec: SliderSpec, theme: ui.tokens.Theme, on_change: |f32| -> Msg)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `label` | Its name for a screen reader. It is not drawn, so write the label beside it yourself |
| `value` | Where it stands |
| `spec.min, spec.max` | The ends, 0 and 1 unless you set them |
| `spec.step` | How far apart the values are. 0 allows any value |
| `spec.width` | How long it is, 180 points unless you set it |
| `spec.disabled` | Draws it faint and ignores it |
| `theme` | `.Dark` or `.Light` |
| `on_change` | Makes the message from the new value, on every move |

## When to use it

Use it for volume, zoom, size: a range where near enough is good enough. For an exact number, give the reader a [text field](/docs/ui/text-and-input).

## Keyboard

| Key | Does |
|---|---|
| :kbd[Left] :kbd[Down] | One step down |
| :kbd[Right] :kbd[Up] | One step up |
| :kbd[Page Down] :kbd[Page Up] | A larger step |
| :kbd[Home] :kbd[End] | To either end |

The browser host of Blood 0.0.19 does not pass these keys on. The frame around the views on this site does, so they work above. In a page of your own they need the same few lines, which [Running in the browser](/docs/ui/browser) describes.
