---
title: Theme switch
description: Light, dark, or whatever the reader's system says.
---

:::frame[Theme switch]{site=window page="/docs/guide/install" part=".bd-sidebar .bd-theme" height=500}
```blood deps=bloodydocs
fn switch_(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    bloodydocs.theme.theme_switch(site, src, view.spot(src))
}
```
:::

It works on this page too: the example shares the choice. It is kept for the next visit, in every open tab at once, and is there
before the page is painted.

## One theme only

There is no option for it. Two rules in `Site.style` hold the site to one and hide the switch:

```css
:root, :root[data-theme] { color-scheme: dark; }
.bd-theme { display: none; }
```

## Ask for the theme

`data-theme` on the root of the page is `light` or `dark`, whichever is shown, for scripts and styles that need to know. Styles
with [tokens](../theme/tokens.md) do not: they follow by themselves.

## Keyboard and screen readers

It is a group of three radio buttons named Theme. :kbd[Tab] goes to the chosen one, and the arrow keys choose. Without JavaScript it is
not shown, and the page follows the system.

## Restyle it

| Class | What it is |
|---|---|
| `.bd-theme` | The switch |
| `.bd-seg` | Its shape: a row of choices in one frame |

## Replace it

It is a part of `sidebar_end` and of `header`: hand `Options` a function of yours for the place, and draw another there. A script that sets
`localStorage['bd-theme']` to `light` or `dark` and loads the page again does what the switch does.
