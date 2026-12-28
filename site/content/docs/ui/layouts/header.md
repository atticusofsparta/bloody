---
title: Header
description: The row across the window, with the site's title, its links, search and the switches.
---

:::frame[Header]{site=window part=".bd-header" width=1000 height=400}
```blood deps=bloodydocs
fn top(site: bloodydocs.Site, src: bloodydocs.Source) -> str {
    bloodydocs.theme.header(site, src, bloodydocs.Spot { url: "/", docs: false })
}
```
:::

It stands over the pages of [the home layout](./home.md) and, with the parts of the site as tabs in it, over all of
[the notebook layout](./notebook.md):

:::frame[Header of the notebook layout]{site=notebook page="/docs/guide/install" part=".bd-header" width=1000 height=400}
:::

## Settings

| Field of `Site` | What it adds |
|---|---|
| `title` `logo` | The name and an inline SVG before it |
| `links` | Words, menus, icons and buttons |
| `github` | The mark, as a link to the repository |
| `locales` | [The language menu](./language-menu.md), when there are two or more |

A link takes its shape from its fields:

```blood deps=bloodydocs
let links = [
    bloodydocs.Link { text: "Changes", url: "/docs/changes" },
    bloodydocs.Link { text: "Learn", items: [
        bloodydocs.Link { text: "Guide", url: "/docs/guide", icon: "book", description: "From the start" },
        bloodydocs.Link { text: "Examples", url: "/docs/examples", icon: "code", description: "To copy from" },
    ] },
    bloodydocs.Link { text: "Chat", url: "https://chat.example.com", icon: "globe", icon_only: true },
    bloodydocs.Link { text: "Start", url: "/docs", button: true },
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

```blood deps=bloodydocs title="docs/header.blood"
namespace docs

pub fn header(site: bloodydocs.Site, src: bloodydocs.Source, at: bloodydocs.Spot) -> str {
    let brand = bloodydocs.theme.brand(site, src, at)
    let search = bloodydocs.theme.search_button(site, src, at)
    let theme = bloodydocs.theme.theme_switch(site, src, at)
    "<header class=\"mine\">$brand$search$theme</header>"
}

pub fn theme() -> bloodydocs.Theme {
    bloodydocs.theme.with(bloodydocs.theme.Options { header: .Some(docs.header) })
}
```

On small screens the bar with the menu button takes its place.
