---
title: Accordion
description: Sections that open in place.
icon: chevron-right
---

An accordion shows the titles of its sections, and the text of those you open.

::ui[accordion]{height=290 title="Three questions and their answers" source}

Three questions, each with an answer that opens below it. Opening one closes the last, until you check **Allow several open sections**.

## Signature

```blood
pub fn accordion_section<Msg>(mut v: ui.View<Msg>, key: str, title: str, index: u64,
    state: AccordionState, theme: ui.tokens.Theme, move on_toggle: Msg,
    body: |mut ui.View<Msg>| -> ())

pub fn accordion<Msg>(mut v: ui.View<Msg>, key: str, title: str, expanded: bool,
    theme: ui.tokens.Theme, move on_toggle: Msg, body: |mut ui.View<Msg>| -> ())
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `title` | The line that is always there |
| `index` | The place of the section in `state` |
| `state` | Which sections are open |
| `expanded` | For `accordion`, a single section: whether it is open |
| `theme` | `.Dark` or `.Light` |
| `on_toggle` | What `on` receives when the title is pressed |
| `body` | Draws the section, and runs only while it is open |

## When to use it

Use it where a reader wants a few of many sections. What everybody needs should not be behind a press.

## Keyboard

Tab moves to it. Enter and Space press it.

## Which sections are open

`AccordionState.new(count, mode, collapsible)` starts with all of them closed. `mode` is `.Single` or `.Multiple`, and `collapsible` says whether the last open one may be closed. In `on`, call `toggle(index)`, `open(index)`, `close(index)` or `collapse_all()`; each returns whether anything changed. It keeps track of 64 sections at most.
