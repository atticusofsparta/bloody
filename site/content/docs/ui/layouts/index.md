---
title: Layouts
description: The two layouts of the docs, the one of the home page, and how to put your own in their place.
icon: columns
---

A layout is what stands around a page's text: the sidebar, the search, the list of headings, the
links to the next page. `Options.layout` chooses between the two for the docs.

| Value | What it looks like |
|---|---|
| `.Window` | The title, the menu of parts and search are on top of the sidebar, and the page is a panel beside it. The usual one |
| `.Notebook` | A header across the top holds them, with the parts of the site as tabs |

```blood deps=bloodydocs
let theme = bloodydocs.theme.with(bloodydocs.theme.Options { layout: .Notebook })
```

Pages drawn by Blood, such as the home page, have a layout of their own: a header, the page, and
a footer.

## Your own layout

A `Theme` holds the functions that draw. Take the standard one and put yours in place of `page`:

```blood title="docs/layout.blood" deps=bloodydocs
namespace docs

/// A page with nothing around its text.
pub fn bare_page(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    let page = src.pages[view.index]
    let title = bloodydocs.html.escape(page.title)
    let head = site.head_tags(page.title, page.description, page.url)
    let css = bloodydocs.html.escape(site.asset_url("bloodydocs.css"))
    let js = bloodydocs.html.escape(site.asset_url("bloodydocs.js"))
    let reload = if view.dev { "<script>${bloodydocs.RELOAD_SCRIPT}</script>" } else { "" }
    let out = std.bytes.Bytes.new()
    out.push_str("<!doctype html>\n<html lang=\"${site.lang}\">\n<head>\n<meta charset=\"utf-8\">\n")
    out.push_str("<title>$title</title>\n$head<link rel=\"stylesheet\" href=\"$css\">\n</head>\n<body>\n")
    out.push_str("<main class=\"bd-prose\">\n<h1>$title</h1>\n${view.body.html}</main>\n")
    out.push_str("<script src=\"$js\" defer></script>$reload\n</body>\n</html>\n")
    out.to_str() ?? ""
}

pub fn theme() -> bloodydocs.Theme {
    bloodydocs.Theme { page: docs.bare_page, ..bloodydocs.theme.standard() }
}
```

The function answers the whole document. These are what it has to work with:

| Value | Holds |
|---|---|
| `view.body.html` | The page's text as HTML |
| `view.body.toc` | Its headings, each with a `depth`, an `id` and a `text` |
| `src.sidebar(page.url)` | The tree to show beside it, as [`Node`](/docs/api/content) values |
| `src.neighbors(view.index)` | The places of the page before and the one after |
| `src.tabs(page.url)` | The parts of the site, to switch between |
| `site.head_tags(...)` | The tags for search engines and link previews |
| `page.extra` | Settings of your own from the page's frontmatter |
| `site.labels` | The words of the interface, in the current language |

`Theme` also has `route`, the document around a route, and `not_found`, the page for an address that leads nowhere.
`bloodydocs.Theme.plain()` is a theme with no style and no components, to start one from nothing.

Changing one detail of the standard layout, such as a line under the title, means writing all of `page`. There are no slots
for its parts. What CSS can do is less work: see [the theme](../theme/index.md#your-own-css).
