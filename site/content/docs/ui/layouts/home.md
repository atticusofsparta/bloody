---
title: Home layout
description: A header, your page, and a footer, for what your program draws itself.
full: true
---

:::frame[Home layout]{site=window page="" height=680}
```blood deps=bloodydocs title="docs/home.blood"
namespace docs

pub fn home(site: bloodydocs.Site, src: bloodydocs.Source) -> str {
    "<section class=\"hero\"><h1>Every file where it belongs</h1><a class=\"bd-button\" href=\"/docs\">Read the guide</a></section>"
}

pub fn site() -> bloodydocs.Site {
    bloodydocs.Site {
        title: "Tidy",
        theme: bloodydocs.theme.standard(),
        routes: [bloodydocs.Route { url: "/", title: "Tidy", render: docs.home }],
    }
}
```
:::

## When to use it

It stands around every `Route`: the start of the site, a page of prices, a list of releases. The function answers the
HTML between the header and the footer, and is given the site and its pages to draw from.

## Settings

| Setting | What it does |
|---|---|
| `Route.bare` | Leaves out the header and the footer |
| `Site.links` | The links in the header. One with `items` is a menu, and one with `button: true` a button at the end |
| `Site.footer` | A line of text in the footer |
| `Options.header` `Options.footer` | [Your own header](./header.md) and [footer](./footer.md) |

`Link { on: .Home, .. }` shows a link on these pages and not in the docs, and `.Docs` the other way around.

## On small screens

The header is the bar with the title, search and the menu button, and the links are in the drawer.

## Restyle it

What you draw is yours to style, in `Site.style`. Use [the tokens](../theme/tokens.md), and it follows the theme.
`.bd-button` is the main button of the theme.

## From Blood

`home_layout` is the same document around any HTML.

```blood deps=bloodydocs
fn around(site: bloodydocs.Site, src: bloodydocs.Source, inside: str) -> str {
    bloodydocs.theme.home_layout(site, src, bloodydocs.Spot { url: "/", docs: false }, inside)
}
```

For another document around routes, set `Theme.route`.
