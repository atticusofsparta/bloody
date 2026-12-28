---
title: Docs layout
description: The sidebar from the top of the window to its foot, and the page as a panel beside it.
full: true
---

:::frame[Docs layout]{site=window page="/docs/guide/install" height=680}
```blood deps=bloodydocs
let theme = bloodydocs.theme.standard()
```
:::

## When to use it

For most sites. The parts of the site are a menu on top of the sidebar, so it holds one part as well as ten.

## What is in it

| Place | Holds | Yours with |
|---|---|---|
| Sidebar, top | [Title](./sidebar.md), [section switcher](./section-switcher.md), [search](./search.md) | `Options.sidebar_top` |
| Sidebar | The links of the site and [its pages](./sidebar.md) | |
| Sidebar, foot | Links that are icons, [languages](./language-menu.md), [theme](./theme-switch.md) | `Options.sidebar_end` |
| Bar | [Breadcrumb](./breadcrumb.md), [page actions](./page-actions.md) | |
| Before the text | The title and the description | `Options.article_top` |
| After the text | [Feedback](./feedback.md), the day it changed, [the pages before and after](./neighbors.md) | `Options.article_end` |
| Beside the text | [The headings](./contents.md) | |

## Options

| Option | What it does |
|---|---|
| `collapsible: false` | Takes away the button that hides the sidebar |
| `folded: true` | Starts with the sidebar hidden, until the reader shows it |
| `open_level: 1` | Starts with the outermost folders open |
| `width: .Wide` | Sets the text wider, for pages that are mostly tables and code |

A page takes the whole panel with `full: true` in its frontmatter, as this one does. It then has no headings beside it.

## On small screens

Under 880 pixels the sidebar is a drawer behind the menu button in a bar at the top, and the headings are a menu in
the bar over the text. Press Phone in the frame to see it.

## Keyboard and screen readers

| Key | What it does |
|---|---|
| :kbd[Tab], first | Offers to skip to the text |
| :kbd[/] :kbd[Mod+K] | Opens search |
| :kbd[Mod+B] | Hides and shows the sidebar |
| :kbd[Esc] | Closes the drawer or a menu |

The text is the `main` region of the page, and the sidebar a region named Menu. While the drawer is open, the
rest cannot be reached. In a language that is written from right to left, the layout is mirrored.

## Restyle it

| Token | What it measures |
|---|---|
| `--bd-gap` | The space around the panel. With `0px` it touches the window |
| `--bd-sidebar` | The width of the sidebar |
| `--bd-article` | The width of the text |
| `--bd-toc` | The width of the headings |
| `--bd-radius-panel` | The panel's corners |

[Tokens](../theme/tokens.md) has all of them.

## From Blood

`docs_layout` answers a whole document with what you hand it in the place of the panel. `docs_page` is that panel for a
page.

```blood deps=bloodydocs
fn page(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    let panel = bloodydocs.theme.docs_page(site, src, view)
    bloodydocs.theme.docs_layout(site, src, view.spot(src), panel)
}
```

To put your own in its place, see [Your own layout](./index.md#your-own-layout).
