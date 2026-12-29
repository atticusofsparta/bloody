---
title: Header
description: The row across the window, with the site's title, its links, search and the switches.
---

:::frame[Header]{site=window part=".bd-header" width=960 height=400 ground size=960x57}
```blood nocheck
bloody.ui.header(site, src, bloody.Spot { url: "/", docs: false })
```
:::

It stands over the pages of [the home layout](./home.md) and, with the parts of the site as tabs in it, over all of
[the notebook layout](./notebook.md):

:::frame[Header of the notebook layout]{site=notebook page="/docs/guide/install" part=".bd-header" width=960 height=400 ground size=960x57}
:::

## Settings

| Field of `Site` | What it adds |
|---|---|
| `title` `logo` | The name and an inline SVG before it |
| `links` | Words, menus, icons and buttons |
| `github` | The mark, as a link to the repository. Where [the page actions](./page-actions.md) have that button it is left out here |
| `locales` | [The language menu](./language-menu.md), when there are two or more |

A link takes its shape from its fields:

```blood deps=bloody
let links = [
    bloody.Link { text: "Changes", url: "/docs/changes" },
    bloody.Link { text: "Learn", items: [
        bloody.Link { text: "Guide", url: "/docs/guide", icon: "book", description: "From the start" },
        bloody.Link { text: "Examples", url: "/docs/examples", icon: "code", description: "To copy from" },
    ] },
    bloody.Link { text: "Chat", url: "https://chat.example.com", icon: "globe", icon_only: true },
    bloody.Link { text: "Start", url: "/docs", button: true },
]
```

## Keyboard and screen readers

It is the page's banner region, and the links in it a navigation named Links. In a menu, :kbd[Down] and :kbd[Up] go through the
rows, and :kbd[Esc] closes it.

## Restyle it

| Class | What it is |
|---|---|
| `.bd-header` | The row. `--bd-header` is its height |
| `.bd-brand` | The title |
| `.bd-header-tabs` | The parts of the site |
| `.bd-links` | The links |
| `.bd-header-end` | Search, icons, switches and buttons |

## Replace it

`Options.header` takes a function of yours, which can call this one:

```blood deps=bloody title="docs/header.blood"
namespace docs

pub fn header(site: bloody.Site, src: bloody.Source, at: bloody.Spot) -> str {
    let brand = bloody.ui.brand(site, src, at)
    let search = bloody.ui.search_button(site, src, at)
    let theme = bloody.ui.theme_switch(site, src, at)
    "<header class=\"mine\">$brand$search$theme</header>"
}

pub fn theme() -> bloody.Theme {
    bloody.ui.with(bloody.ui.Options { header: .Some(docs.header) })
}
```

On small screens the bar with the menu button takes its place.
