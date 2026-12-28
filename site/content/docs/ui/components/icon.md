---
title: Icons
description: The icons that every component, page and link can name, drawn on one grid.
---

::icons

A click copies an icon for a page.

## When to use it

To name something the reader has to find on a screen, or to tell rows apart at a glance. Beside a word that says the same, an icon is
decoration, and too many of them hide the few that help.

## In a page

:::demo{center}
Open the :icon[menu] menu and choose :icon[sliders]{label="Settings"}.
::blood
```blood deps=bloodydocs
let svg = bloodydocs.icon("sliders")
let html = bloodydocs.components.icon(bloodydocs.Props { label: "sliders" })
```
:::

It is as tall as the text around it, in a heading too. `size` sets it in pixels.

:::demo{center}
:icon[droplet]{size=48}
:::

The same names work wherever something takes an `icon`: other components, a page's frontmatter, a folder's `meta.json`, and
`Link` in your program.

## Settings

| Setting | What it does |
|---|---|
| `label="Settings"` | What a screen reader says. Give one when no text beside it does |
| `size=48` | The size in pixels, from 8 to 256. Without it, the size of the text |

## Keyboard and screen readers

Without a `label`, an icon is hidden from screen readers. With one, it is an image of that name.

## Restyle it

Icons take the color of the text. `bloodydocs.icon` answers an inline SVG, so CSS reaches its lines.

:::restyle{#icon}
```css
.bd-glyph { color: var(--bd-accent); }
.bd-glyph .bd-icon { stroke-width: 1; }
```
::result
:icon[rocket]{size=32} :icon[layers]{size=32} :icon[search]{size=32}
:::

| Class | What it is |
|---|---|
| `.bd-glyph` | An icon in a line of text |
| `.bd-icon` | The SVG of any icon |

## Your own icons

There is no way to add a name to the set. For another drawing in the text, write a component that answers its SVG. Draw it on a grid of
16 by 16 with lines of 1.5, and it stands well beside these.

::replace[icon]
