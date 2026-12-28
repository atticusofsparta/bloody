---
title: Tabs
description: Show one of several panels.
icon: tabs
---

Tabs name the panels of a place and show one of them.

::ui[tabs]{height=170 title="Both looks of tabs" source}

At the top, three tabs with a line under the open one, and the sentence that belongs to it. At the bottom, three tabs drawn as pills.

## Signature

```blood
pub fn tabs<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], active: u64,
    variant: TabVariant, theme: ui.tokens.Theme, pick: |u64| -> Msg)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `labels` | The names of the panels |
| `active` | The place of the open one |
| `variant` | `.Underline` or `.Pill` |
| `theme` | `.Dark` or `.Light` |
| `pick` | Makes the message from the place of the tab that was pressed |

## When to use it

`tabs` draws the names only. Your `draw` looks at the model and draws the panel that belongs to it, as the view above does. Keep the names to a word or two.

## Keyboard

Tab moves from one name to the next, and Enter or Space opens the one in focus. The arrow keys do nothing.
