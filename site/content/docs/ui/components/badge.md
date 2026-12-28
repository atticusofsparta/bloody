---
title: Badge
description: A word or two about the thing beside it, such as a version or a state.
---

:::demo{center}
Search :badge[New]{tone=tip} works offline :badge[Beta]{tone=warning},
and the old index :badge[Removed]{tone=danger icon=x} is gone. :badge[v2.1]
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.badge(bloodydocs.Props {
    label: "Beta",
    attrs: [bloodydocs.Attr { name: "tone", value: "warning" }],
})
```
:::

## When to use it

For what is true of a heading, a row or a word: since which version, how stable, how new. It is read,
not clicked. For a sentence about something, use a [callout](./callout.md).

## In a page

A badge stands anywhere text can: in a heading, a table, a link.

:::demo
| Function | Since |
|---|---|
| `load` | :badge[v1.0] |
| `load_all` :badge[Stable]{tone=tip} | :badge[v1.4] |
| `watch` :badge[Experimental]{tone=important icon=flask} | :badge[v2.0] |
:::

## Settings

| Setting | What it does |
|---|---|
| `tone=tip` | `note`, `tip`, `important`, `warning` or `danger`. Without it, gray |
| `icon=flask` | An [icon](./icon.md) before the text |

## Keyboard and screen readers

A badge is text in the line it stands in, and is read as part of it. The words carry the meaning, and the
color repeats it.

## Restyle it

:::restyle{#badge}
```css
.bd-badge {
  border-radius: 1rem;
  background: none;
  box-shadow: inset 0 0 0 1px;
}
```
::result
:badge[Stable]{tone=tip} :badge[Beta]{tone=warning} :badge[v2.1]
:::

| Class | What it is |
|---|---|
| `.bd-badge` | A badge |
| `.bd-badge-tip` | Its tone, and one for each other. It sets `--bd-tone`, which text and ground are mixed from |

It draws with `--bd-active` and `--bd-radius-chip`.

## Replace it

The text is in `p.label`, and the tone in `p.attr("tone")`.

::replace[badge]
