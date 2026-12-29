---
title: Sidebar
description: The site's title, a menu of its parts, search, and the pages of this part as a tree.
---

:::frame[Sidebar]{site=window page="/docs/guide/install" part=".bd-sidebar" height=620 ground size=264x584}
```blood nocheck
bloody.ui.sidebar(site, src, view.spot(src))
```
:::

The tree is the content folder. `badge` in a page's frontmatter puts a word at the end of its row. [Navigation](../../(guide)/writing/navigation.md) says how to order and name it.

## Its parts

| Function | What it answers |
|---|---|
| `brand` | The mark and the title, as a link to the start |
| `sidebar_top` | [The section switcher](./section-switcher.md) and [the search field](./search.md) |
| `side_links` | `Site.links`, as rows like the tree's |
| `page_tree` | The pages |
| `sidebar_end` | Links that are icons, [languages](./language-menu.md) and [the theme](./theme-switch.md) |

## Options

| Option | What it does |
|---|---|
| `open_level: 1` | Starts with the outermost folders open |
| `collapsible: false` | Takes away the button that hides it on wide screens |
| `folded: true` | Starts hidden there, until the reader shows it |

`defaultOpen` in a folder's `meta.json` opens that one, and `collapsible: false` holds it open. The folders around the page being read
are always open.

## Hiding it

On wide screens the button in the bar and :kbd[Mod+B] hide the sidebar, and it stays hidden from page to page. The pointer at the edge of the
window brings it back for a look, over the page.

The panel slides to its new width while the text is laid out once, and what the reader has in view stays at its height. Pressing again
halfway turns it around from there. Where the system asks for less motion it changes at once.

## Keyboard and screen readers

| Key | What it does |
|---|---|
| :kbd[Tab] | Goes from row to row |
| :kbd[Enter] :kbd[Space] | Opens and closes a folder |
| :kbd[Mod+B] | Hides and shows the sidebar on wide screens |
| :kbd[Esc] | Closes it on small ones |

The tree is a navigation named Pages, and the page being read is marked as the current one. Which folders are open and how far it is
scrolled is kept from page to page. On small screens it is a dialog.

## Restyle it

| Class | What it is |
|---|---|
| `.bd-sidebar` | The whole. `--bd-sidebar` is its width |
| `.bd-side-head` | The row with the title |
| `.bd-side-scroll` | What scrolls |
| `.bd-tree` | The pages |
| `.bd-sep` | A label between them |
| `.bd-side-foot` | The row at the foot |
| `:root[data-sidebar="closed"]` | The page while it is hidden. `data-sliding` is there as well while it moves |

Rows draw with `--bd-row-hover` under the pointer and `--bd-row` for the page being read.

## Replace it

`Options.sidebar_top` and `Options.sidebar_end` take functions of yours.

```blood deps=bloody title="docs/side.blood"
namespace docs

/// Search first, and under it the parts of the site.
pub fn top(site: bloody.Site, src: bloody.Source, at: bloody.Spot) -> str {
    let search = bloody.ui.search_button(site, src, at)
    let parts = bloody.ui.section_switcher(site, src, at)
    "$search$parts"
}

pub fn theme() -> bloody.Theme {
    bloody.ui.with(bloody.ui.Options { sidebar_top: .Some(docs.top) })
}
```

### Words over the pages

`Options.sidebar_notice` is a place for a few words, such as which version this is:

```blood deps=bloody title="docs/notice.blood"
namespace docs

pub fn notice(_site: bloody.Site, _src: bloody.Source, _at: bloody.Spot) -> str {
    "<p>This is version 1. <a href=\"/docs\">Read version 2</a></p>"
}

pub fn theme() -> bloody.Theme {
    bloody.ui.with(bloody.ui.Options { sidebar_notice: .Some(docs.notice) })
}
```

It draws nothing where the function answers an empty string. `.bd-notice` is its box.

### What a row says

`Options.sidebar_row` draws what is in a row: a page, a folder or a link. The link around it, the arrow and the ground of the page being read stay the
theme's.

```blood deps=bloody title="docs/row.blood"
namespace docs

/// The usual row, with a mark for links that leave the site.
pub fn row(site: bloody.Site, src: bloody.Source, node: bloody.Node) -> str {
    let usual = bloody.ui.sidebar_row(site, src, node)
    match node {
        bloody.Node.Page { external: true, .. } => "$usual${bloody.icon("external")}"
        _ => usual
    }
}

pub fn theme() -> bloody.Theme {
    bloody.ui.with(bloody.ui.Options { sidebar_row: .Some(docs.row) })
}
```

For another sidebar altogether, write [a layout](./index.md#your-own-layout). `src.sidebar(at.url)` answers the tree as values.
