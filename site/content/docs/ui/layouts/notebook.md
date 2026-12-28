---
title: Notebook layout
description: A header across the window with the parts of the site as tabs, and the sidebar for the pages alone.
full: true
---

:::frame[Notebook layout]{site=notebook page="/docs/guide/install" height=680}
```blood deps=bloodydocs
let theme = bloodydocs.theme.with(bloodydocs.theme.Options.notebook())
```
:::

## When to use it

For a site of three to six parts that readers go back and forth between: guides, an API, a changelog. All of them are in
sight, one click away. With more, the [docs layout](./docs.md) is calmer.

`Options.notebook()` also makes the corners smaller. For the layout alone, write `Options { layout: .Notebook }`.

## What is different

The header holds the title, the tabs, the site's links, search, the languages and the theme. The sidebar keeps the
tree of pages. Everything else is as in [the docs layout](./docs.md): the options, the drawer on small screens, the keys.

`Options.header` puts a function of yours in the place of [the header](./header.md).

## From Blood

```blood deps=bloodydocs
fn page(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    let panel = bloodydocs.theme.docs_page(site, src, view)
    bloodydocs.theme.notebook_layout(site, src, view.spot(src), panel)
}
```
