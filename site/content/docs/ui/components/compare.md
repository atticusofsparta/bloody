---
title: Comparison
description: Two things side by side, before and after, or two pictures under one handle.
---

:::demo
:::compare
::side[Avoid]{tone=danger}
```blood nocheck
let name = user.name.clone()
greet(name)
```
::side[Prefer]{tone=tip}
```blood nocheck
greet(user.name)
```
:::
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.compare(bloodydocs.Props {
    parts: [
        bloodydocs.Part {
            label: "Avoid",
            attrs: [bloodydocs.Attr { name: "tone", value: "danger" }],
            body: "<p>A copy that nothing needs.</p>",
        },
        bloodydocs.Part {
            label: "Prefer",
            attrs: [bloodydocs.Attr { name: "tone", value: "tip" }],
            body: "<p>The value itself.</p>",
        },
    ],
})
```
:::

## When to use it

For a difference that is seen best with both sides in view: a right way and a wrong one, a change, two renderings. For more than
two, use [tabs](./tabs.md). For a change of a few lines, [marks in one code block](./code-block.md#changes) are shorter.

## In a page

There are always two `::side[Label]` lines. Without labels, the sides are Before and After. On a phone they stand under each
other.

:::demo
:::compare
::side
Every page asks the server.
::side
Pages are files, and the server only sends them.
:::
:::

### Pictures

With `slider`, two pictures of one size lie on top of each other, and a handle uncovers one or the other.

:::demo
:::compare{slider}
::side[Smooth]
![A red disc with a smooth shadow](/img/cell-smooth.png)
::side[Dithered]
![The same disc drawn in two colors of square pixels](/img/cell-dithered.png)
:::
:::

## Settings

| Setting | On | What it does |
|---|---|---|
| `slider` | `:::compare` | Lays two pictures over each other |
| `tone=tip` | `::side` | Colors the icon: a check for `tip`, a cross for `danger` |
| `icon=eye` | `::side` | Another [icon](./icon.md) |

## Keyboard and screen readers

Side by side, it is text with a title over each half. The slider is a range: :kbd[Tab] goes to it, the arrow keys move the
handle, and it says how much of which picture shows. Without JavaScript, the pictures stand beside each other.

## Restyle it

:::restyle{#compare}
```css
.bd-compare { background: none; }
.bd-side { border-top: 2px solid var(--bd-tone); }
```
::result
:::compare
::side[Avoid]{tone=danger}
A red line over it.
::side[Prefer]{tone=tip}
A green line over it.
:::
:::

| Class | What it is |
|---|---|
| `.bd-compare` | The whole. `.bd-compare-slider` for pictures under a handle |
| `.bd-side` | A side. `.bd-side-tip` and one for each other tone set `--bd-tone` |
| `.bd-side-title` | Its label |
| `.bd-side-body` | Its content |
| `.bd-compare-handle` | The handle |

It draws with `--bd-raised`, `--bd-panel` and `--bd-radius-card`.

## Replace it

It is given two parts, with a `label`, the same as HTML in `title`, settings and a `body` each.

::replace[compare]
