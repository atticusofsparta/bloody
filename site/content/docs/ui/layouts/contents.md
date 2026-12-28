---
title: Contents
description: The headings of the page beside its text, with a mark that follows the reader.
---

:::frame[Contents]{site=window page="/docs/guide/install" part=".bd-toc" height=700}
```blood deps=bloodydocs
fn beside(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    bloodydocs.theme.contents(site, src, view.spot(src))
}
```
:::

The mark covers every heading that is on the screen. Without JavaScript it is a list of links.

## Options

`Options.contents` is the shape of the mark:

| Value | What it looks like |
|---|---|
| `.Rail` | A line that steps in with each level. The usual one |
| `.Line` | A straight line |
| `.Block` | No line: the headings lie on a tint |

A page leaves the list out with `toc: false` in its frontmatter. It holds headings down to the fourth level.

## In the bar

Where there is no room beside the text, the same list is a menu in the bar. Its button names the heading being read, and its ring fills on the way
down the page.

:::frame[Contents in the bar]{site=window page="/docs/guide/install" part=".bd-strip" open=".bd-toc-menu" width=390 height=700}
```blood deps=bloodydocs
fn in_the_bar(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    bloodydocs.theme.contents_menu(site, src, view.spot(src))
}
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
| `.bd-rail` | The line. `.bd-rail-lit` for the part that is lit |
| `.bd-toc-menu` | The menu in the bar |

## Replace it

Write [a layout](./index.md#your-own-layout): `view.body.toc` holds the headings, each with a `depth`, an `id` and a `text`.
