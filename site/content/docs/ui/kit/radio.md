---
title: Radio group
description: Choose exactly one of a few, all in sight.
icon: list
---

A radio group shows every choice and lets one be taken.

::ui[radio]{height=180 title="A choice of three release channels" source}

Three release channels, of which one is chosen, and a sentence below them that says what the chosen one means.

## Signature

```blood
pub fn radio_group<Msg>(mut v: ui.View<Msg>, key: str, labels: [str], selected: u64,
    theme: ui.tokens.Theme, pick: |u64| -> Msg)

pub fn radio_row<Msg>(mut v: ui.View<Msg>, key: str, label: str, selected: bool,
    move msg: Msg, theme: ui.tokens.Theme)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `labels` | The choices, from top to bottom |
| `selected` | The place of the chosen one, counted from 0 |
| `theme` | `.Dark` or `.Light` |
| `pick` | Makes the message from the place of the choice that was pressed |

## When to use it

Use it for two to five choices that are worth reading side by side. With more, or little room, use a [select](/docs/ui/kit/select). `radio_row` is one line of a group, for when something has to stand between the choices.

## Keyboard

Tab moves from one choice to the next, and Enter or Space takes the one in focus. The arrow keys do not move the choice in Blood 0.0.19, as they do in most toolkits.
