---
title: Graph
description: The pages of the site and the links between them, to look around in.
---

:::demo
::graph[This site]{height=440}
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.graph(bloodydocs.Props {
    label: "This site",
    attrs: [bloodydocs.Attr { name: "height", value: "440" }],
})
```
:::

Drag a page to move it, or follow it with a click. On a site with more pages than fit, a folder is a block of small squares,
and a click opens it. The folders around the page you are on start open.

## When to use it

On a page that is about the site as a whole, or at the end of one to show what is near. To find a page, [search](../../(guide)/writing/search.md) and the
sidebar are faster. For a drawing of your own, use [Mermaid](./mermaid.md), and for the headings of one page, [inline contents](./inline-contents.md).

## In a page

`near` keeps what is close to the page it is on.

:::demo
::graph[Around this page]{height=260 near=1}
:::

## Settings

| Setting | What it does |
|---|---|
| `height=440` | The height in pixels, from 160 to 1200. Without it, 400 |
| `near=1` | Keeps the pages within that many links of this one, up to 6 |
| `under="/docs/ui"` | Keeps the pages whose address starts that way |
| `all` | Draws every page, with no folders |

## Keyboard and screen readers

A drawing cannot be walked through with the keyboard, so there is a second view. The List button shows the same pages as
links, by folder, with the number of links of each. Both buttons are reached with :kbd[Tab]. For a reader who asked for less motion,
the graph is drawn still.

## Where the pages come from

The build writes `assets/graph.json`, and the browser reads it when the graph comes near the screen. Links count when they are
in a page's text. The sidebar's do not.

## Restyle it

The drawing takes its colors from the tokens: `--bd-muted` for a page, `--bd-accent` for the one you are on, `--bd-line-strong` for a link.

| Class | What it is |
|---|---|
| `.bd-graph` | The whole |
| `.bd-graph-stage` | The drawing |
| `.bd-graph-list` | The list |

## Replace it

A component of yours can read the same `assets/graph.json`: `nodes` have a `url`, a `title` and a `trail` of folders, and `links` are pairs of
places in `nodes`.

::replace[graph]
