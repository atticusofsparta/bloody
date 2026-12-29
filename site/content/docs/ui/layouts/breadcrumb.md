---
title: Breadcrumb
description: The way to the page, from the part of the site it is in.
---

:::frame[Breadcrumb]{site=window page="/docs/guide/folders/downloads" part=".bd-crumbs" height=400 size=319x28 small=318x29}
```blood nocheck
bloody.ui.breadcrumb(site, src, view.spot(src))
```
:::

It is in the bar over the text, which stays while the page scrolls, and names every step down to the page itself. On small screens
it stands over the heading. In a narrow window a
long way keeps the section, the last folder and the page, with three dots for the rest.

There is nothing to set. The names are those of the sidebar: folders from `meta.json`, and the label a page stands under. A folder leads to its
own page or to its first one, and a label leads nowhere.

## Keyboard and screen readers

It is a navigation named Breadcrumb with a list of links, and the last entry is marked as the current page.

## Restyle it

| Class | What it is |
|---|---|
| `.bd-crumbs` | The list in the bar |
| `.bd-crumbs-top` | The one over the heading on small screens |
| `.bd-crumbs .bd-pill` | The part of the site |
| `.bd-crumb-here` | The page itself |

To do without it:

```css
.bd-crumbs, .bd-crumbs-top { visibility: hidden; }
```

## Replace it

`src.breadcrumb(at.url)` answers the steps before the page as values, each with a `title`, a `url` and an `icon`. Draw them over the title in
`Options.article_top`:

```blood deps=bloody title="docs/article.blood"
namespace docs

pub fn article_top(site: bloody.Site, src: bloody.Source, at: bloody.Spot) -> str {
    let way = ""
    for step in src.breadcrumb(at.url) { way.push("${bloody.html.escape(step.title)} / ") }
    "<p class=\"way\">$way</p>${bloody.ui.article_top(site, src, at)}"
}

pub fn theme() -> bloody.Theme {
    bloody.ui.with(bloody.ui.Options { article_top: .Some(docs.article_top) })
}
```
