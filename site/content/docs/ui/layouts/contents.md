---
title: Contents
description: The table of contents beside the text, with a line that follows the reader and how far down the page they are.
---

:::frame[Contents]{site=window page="/docs/guide/install" part=".bd-toc" height=700}
```blood nocheck
bloody.ui.contents(site, src, view.spot(src))
```
:::

The bright part of the line covers every heading that is on the screen, and glides as the reader scrolls. Beside the title stands how far down
the page they are, as a number and as a ring that fills. Without JavaScript it is a list of links.

It holds headings down to the fourth level. A page leaves the list out with `toc: false` in its frontmatter.

## In the bar

Where there is no room beside the text, the same list is a menu in the bar. Its button names the heading being read, and its ring fills on the way
down the page.

:::frame[Contents in the bar]{site=window page="/docs/guide/install" part=".bd-strip" open=".bd-toc-menu" width=390 height=700}
```blood nocheck
bloody.ui.contents_menu(site, src, view.spot(src))
```
:::

For a list inside the text, there is [`::toc`](../components/inline-contents.md).

## Keyboard and screen readers

It is a navigation named On this page, and the heading at the top of the screen is marked as the current one. :kbd[Tab] goes from heading
to heading. The menu has the keys of the other menus: :kbd[Down], :kbd[Up] and :kbd[Esc].

## Restyle it

| Class | What it is |
|---|---|
| `.bd-toc` | The list beside the text. `--bd-toc` is its width |
| `.bd-toc a[data-on]` | A heading on the screen |
| `.bd-toc-head` | The row with the title. `.bd-read` in it is how far down the reader is |
| `.bd-toc-thumb` | The bright part of the line |
| `.bd-toc-menu` | The menu in the bar |

## Replace it

Write [a layout](./index.md#your-own-layout): `view.body.toc` holds the headings, each with a `depth`, an `id` and a `text`.
