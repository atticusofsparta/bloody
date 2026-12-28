---
title: Divider
description: A line between two things.
icon: minus
---

A divider is a line one point thick.

::ui[divider]{height=210 title="Rows of a table with lines between them" source}

Three rows, **Name**, **Version** and **License**, under the heading **Package**. Lines run between the rows and between the two columns. The checkbox takes them away.

## Signature

```blood
pub fn divider_h<Msg>(mut v: ui.View<Msg>, key: str, theme: ui.tokens.Theme)
pub fn divider_v<Msg>(mut v: ui.View<Msg>, key: str, theme: ui.tokens.Theme)

pub fn section_heading<Msg>(mut v: ui.View<Msg>, key: str, title: str,
    theme: ui.tokens.Theme)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `title` | For `section_heading`, its text |
| `theme` | `.Dark` or `.Light` |

## When to use it

Try space first. A line helps where rows are close together or columns are uneven. `divider_h` is as wide as its container, and `divider_v` as tall.

## Keyboard

Neither takes the focus.
