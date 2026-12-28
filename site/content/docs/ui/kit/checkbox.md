---
title: Checkbox
description: Choose any number of things from a list.
icon: check
---

A checkbox is on, off, or in between.

::ui[checkbox]{height=190 title="A checkbox that sums up three others" source}

**Install everything** sums up the three below it. It shows a tick when all are chosen, a dash when some are, and nothing when none are. Pressing it chooses all three, or clears them when all were chosen.

## Signature

```blood
pub fn checkbox<Msg>(mut v: ui.View<Msg>, key: str, label: str, state: CheckState,
    move msg: Msg, theme: ui.tokens.Theme)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `label` | The text on it, which is also its name for a screen reader |
| `state` | `.Unchecked`, `.Checked` or `.Indeterminate` |
| `msg` | What `on` receives when it is pressed |
| `theme` | `.Dark` or `.Light` |

## When to use it

Use checkboxes where any number of choices is fine, including none. For exactly one of several, use a [radio group](/docs/ui/kit/radio).

## Keyboard

Tab moves to it. Enter and Space press it.
