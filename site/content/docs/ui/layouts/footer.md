---
title: Footer
description: The foot of the pages outside the docs, with the parts of the site and its links.
---

:::frame[Footer]{site=window part=".bd-footer" width=900 height=600}
```blood deps=bloodydocs
fn bottom(site: bloodydocs.Site, src: bloodydocs.Source) -> str {
    bloodydocs.theme.footer(site, src, bloodydocs.Spot { url: "/", docs: false })
}
```
:::

It lists the parts of the site and `Site.links`, without those that are buttons or menus. `Site.footer` is the line under the title. In the docs, that line
stands alone at the end of each page.

## Keyboard and screen readers

It is the page's footer region, with a navigation named Pages.

## Restyle it

| Class | What it is |
|---|---|
| `.bd-footer` | The footer |
| `.bd-footer-in` | What is in it, as wide as the page |
| `.bd-foot` | The line at the end of a page of the docs |

## Replace it

`Options.footer` takes a function of yours:

```blood deps=bloodydocs title="docs/footer.blood"
namespace docs

pub fn footer(site: bloodydocs.Site, src: bloodydocs.Source, at: bloodydocs.Spot) -> str {
    "<footer class=\"mine\">${bloodydocs.html.escape(site.footer)}</footer>"
}

pub fn theme() -> bloodydocs.Theme {
    bloodydocs.theme.with(bloodydocs.theme.Options { footer: .Some(docs.footer) })
}
```
