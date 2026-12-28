---
title: Floating layout
description: The page fills the window, and the sidebar and the bar float over it.
full: true
---

:::frame[Floating layout]{site=floating page="/docs/guide/install" height=680}
```blood deps=bloodydocs
let theme = bloodydocs.theme.with(bloodydocs.theme.Options { layout: .Floating })
```
:::

## When to use it

For pages with wide pictures or drawings, which run on under the bar as the page scrolls. The sidebar holds what it holds in
[the docs layout](./docs.md), and the options, the keys and the parts that can be replaced are the same.

## What is different

The sidebar and the bar are panes that let a little of the page through, blurred. What is behind them never makes their text hard to
read. For readers who asked their system for less transparency they are solid, as they are in browsers that cannot blur.

On small screens the bar with the title and the one with the headings are one pane at the top.

## Restyle it

| Token | What it is |
|---|---|
| `--bd-pane` | The color of the panes, mixed with what is behind them |
| `--bd-gap` | Their distance from the window's edge |
| `--bd-lift` | Their shadow |

## From Blood

```blood deps=bloodydocs
fn page(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    let panel = bloodydocs.theme.docs_page(site, src, view)
    bloodydocs.theme.floating_layout(site, src, view.spot(src), panel)
}
```

A site whose `Options.layout` is another one needs the [styles of this one](./index.md#more-than-one-layout) too.
