---
title: Segmented control
description: Switch between a few views of the same thing.
icon: grid
---

A segmented control is one choice of a few, in a single row.

::ui[segments]{height=126 title="A choice of a day, a week, a month or a year" source}

Four segments, **Day**, **Week**, **Month** and **Year**, and a line that says how many days the chosen one spans.

## Signature

```blood
pub fn segments_of<C: ui.Choice, Msg>(mut v: ui.View<Msg>, key: str, choice: C,
    width: f32, theme: ui.tokens.Theme, pick: |C| -> Msg)

pub fn segments<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], choice: u64,
    width: f32, theme: ui.tokens.Theme, pick: |u64| -> Msg)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `choice` | The chosen one: a value of your enum, or its place |
| `width` | The width of the whole control, which its segments share |
| `theme` | `.Dark` or `.Light` |
| `pick` | Makes the message from the segment that was pressed |
| `labels` | For `segments`, the words on them |

## When to use it

Use it for two to five short words that change what is shown below. Prefer `segments_of`: derive `ui.Choice` on an enum without fields and the labels come from its variants, so the two cannot disagree.

## Keyboard

Tab moves from one segment to the next, and Enter or Space takes the one in focus. The arrow keys do nothing.

## The track

The track behind the segments has the color of the page, so on the page itself only the chosen segment shows. Put the control on a [card](/docs/ui/kit/card), as above, to see all of it.
