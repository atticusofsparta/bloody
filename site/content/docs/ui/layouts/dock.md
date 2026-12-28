---
title: Dock layout
description: Nothing beside the text. One bar at the foot of the window holds the way around.
full: true
---

:::frame[Dock layout]{site=dock page="/docs/guide/install" height=680}
```blood deps=bloodydocs
let theme = bloodydocs.theme.with(bloodydocs.theme.Options { layout: .Dock })
```
:::

## When to use it

For documentation that is read from page to page, like a book, and for sites that are mostly read on phones: the dock is
where the thumb is.

## What is in the dock

From the start of the row:

1. the mark, as a link to the start of the site
2. the name of the page, which opens [the sidebar](./sidebar.md) over the text
3. [the headings](./contents.md), with a ring that fills on the way down
4. arrows to the pages before and after
5. [search](./search.md)

On narrow phones the arrows are left out. [The links under the text](./neighbors.md) lead on there too.

## Keyboard and screen readers

| Key | What it does |
|---|---|
| :kbd[Mod+B] | Opens and closes the sidebar, at any width |
| :kbd[Esc] | Closes it |
| :kbd[/] :kbd[Mod+K] | Opens search |

While the sidebar is open it is a dialog, and the page behind it cannot be reached. Without JavaScript its button is a link that
opens it too.

`Options.collapsible` and `folded` say nothing here: the sidebar is always closed at first.

## Restyle it

| Class | What it is |
|---|---|
| `.bd-dock` | The bar. `--bd-dock` is its height and `--bd-foot` its distance from the edge |
| `.bd-dock .bd-well` | The button with the page's name |
| `.bd-dock-turn` | The two arrows |

## From Blood

`dock` is the bar alone. `dock_layout` is the whole document.

```blood deps=bloodydocs
fn page(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    let panel = bloodydocs.theme.docs_page(site, src, view)
    bloodydocs.theme.dock_layout(site, src, view.spot(src), panel)
}
```

A site whose `Options.layout` is another one needs the [styles of this one](./index.md#more-than-one-layout) too.
