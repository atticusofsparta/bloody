---
title: Previous and next
description: What stands under the text, from the day it changed to the pages before and after.
---

:::frame[Previous and next]{site=window page="/docs/guide/install" part=".bd-pager" height=600}
```blood deps=bloodydocs
fn onward(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    bloodydocs.theme.neighbors(site, src, view.spot(src))
}
```
:::

The order is the sidebar's, inside one part of the site.

## When it changed, and where to edit it

:::frame[Last updated and edit link]{site=window page="/docs/guide/install" part=".bd-meta" height=600}
```blood deps=bloodydocs
fn about(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    let at = view.spot(src)
    "${bloodydocs.theme.last_updated(site, src, at)}${bloodydocs.theme.edit_link(site, src, at)}"
}
```
:::

| Setting | What it does |
|---|---|
| `updated` in the frontmatter | The day. Without it, the day of the last commit that touched the file |
| `Site.edit_url` | The address of the folder the pages are edited in. The file's path goes after it |

## Keyboard and screen readers

The two links are a navigation, and each says Previous or Next before the page's title. The day is a `time` element, written
the way of the page's language.

## Restyle it

| Class | What it is |
|---|---|
| `.bd-end` | Everything under the text |
| `.bd-pager` | The two links |
| `.bd-prev` `.bd-next` | One of them |
| `.bd-meta` | The line with the day and the link |

## Replace it

`Options.article_end` takes what goes under the text. This one keeps the links and leaves out the rest:

```blood deps=bloodydocs title="docs/end.blood"
namespace docs

pub fn article_end(site: bloodydocs.Site, src: bloodydocs.Source, at: bloodydocs.Spot) -> str {
    bloodydocs.theme.neighbors(site, src, at)
}

pub fn theme() -> bloodydocs.Theme {
    bloodydocs.theme.with(bloodydocs.theme.Options { article_end: .Some(docs.article_end) })
}
```
