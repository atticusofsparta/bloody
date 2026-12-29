---
title: Contents
description: The table of contents beside the text, which follows the reader and says how far down the page is.
---

:::frame[Contents]{site=window page="/docs/guide/install" part=".bd-toc" height=700 size=228x164}
```blood nocheck
bloody.ui.contents(site, src, view.spot(src))
```
:::

A thumb on the line covers every heading that is on the screen, and glides along as the page scrolls. The ring fills on the way down,
with the share of the page beside it, and is left out on a page that fits the screen. Without JavaScript it is a list of links.

The list holds headings down to the fourth level. A page leaves it out with `toc: false` in its frontmatter.

## In the bar

Where there is no room beside the text, the same list is a menu in the bar. Its button has the ring, and names the heading
being read.

:::frame[Contents in the bar]{site=window page="/docs/guide/install" part=".bd-strip" open=".bd-toc-menu" width=390 height=700 size=422x310 small=374x310}
```blood nocheck
bloody.ui.contents_menu(site, src, view.spot(src))
```
:::

For a list inside the text, there is [`::toc`](../components/inline-contents.md).

## Keyboard and screen readers

It is a navigation named On this page, and the first heading on the screen is marked as the current one. The ring and the share
are for the eye alone. :kbd[Tab] goes from heading
to heading. The menu has the keys of the other menus: :kbd[Down], :kbd[Up] and :kbd[Esc].

## Restyle it

| Class | What it is |
|---|---|
| `.bd-toc` | The list beside the text. `--bd-toc` is its width |
| `.bd-toc-head` | The row over it |
| `.bd-read` | How far down the page is: `.bd-read-amount` and `.bd-ring` |
| `.bd-toc-list` | The headings, here and in the menu |
| `.bd-toc-list a[data-on]` | A heading on the screen |
| `.bd-toc-thumb` | The thumb on the line. It is one pixel high and stretched with `transform` |
| `.bd-toc-menu` | The menu in the bar |

## Replace it

Write [a layout](./index.md#your-own-layout): `view.body.toc` holds the headings, each with a `depth`, an `id` and a `text`.
