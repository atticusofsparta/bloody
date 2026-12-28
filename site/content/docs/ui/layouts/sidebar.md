---
title: Sidebar
description: The site's title, a menu of its parts, search, and the pages of this part as a tree.
---

:::frame[Sidebar]{site=window page="/docs/guide/install" part=".bd-sidebar" height=620 ground}
```blood nocheck
bloodydocs.theme.sidebar(site, src, view.spot(src))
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

Rows draw with `--bd-row-hover` under the pointer and `--bd-row` for the page being read.

## Replace it

`Options.sidebar_top` and `Options.sidebar_end` take functions of yours.

```blood deps=bloodydocs title="docs/side.blood"
namespace docs

/// Search first, and under it the parts of the site.
pub fn top(site: bloodydocs.Site, src: bloodydocs.Source, at: bloodydocs.Spot) -> str {
    let search = bloodydocs.theme.search_button(site, src, at)
    let parts = bloodydocs.theme.section_switcher(site, src, at)
    "$search$parts"
}

pub fn theme() -> bloodydocs.Theme {
    bloodydocs.theme.with(bloodydocs.theme.Options { sidebar_top: .Some(docs.top) })
}
```

### Words over the pages

`Options.sidebar_notice` is a place for a few words, such as which version this is:

```blood deps=bloodydocs title="docs/notice.blood"
namespace docs

pub fn notice(_site: bloodydocs.Site, _src: bloodydocs.Source, _at: bloodydocs.Spot) -> str {
    "<p>This is version 1. <a href=\"/docs\">Read version 2</a></p>"
}

pub fn theme() -> bloodydocs.Theme {
    bloodydocs.theme.with(bloodydocs.theme.Options { sidebar_notice: .Some(docs.notice) })
}
```

It draws nothing where the function answers an empty string. `.bd-notice` is its box.

### What a row says

`Options.sidebar_row` draws what is in a row: a page, a folder or a link. The link around it, the arrow and the mark of the current page stay the
theme's.

```blood deps=bloodydocs title="docs/row.blood"
namespace docs

/// The usual row, with a mark for links that leave the site.
pub fn row(site: bloodydocs.Site, src: bloodydocs.Source, node: bloodydocs.Node) -> str {
    let usual = bloodydocs.theme.sidebar_row(site, src, node)
    match node {
        bloodydocs.Node.Page { external: true, .. } => "$usual${bloodydocs.icon("external")}"
        _ => usual
    }
}

pub fn theme() -> bloodydocs.Theme {
    bloodydocs.theme.with(bloodydocs.theme.Options { sidebar_row: .Some(docs.row) })
}
```

For another sidebar altogether, write [a layout](./index.md#your-own-layout). `src.sidebar(at.url)` answers the tree as values.
