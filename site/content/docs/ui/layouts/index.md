---
title: Layouts
description: The page around the text, as whole documents and as the parts they are made of.
icon: columns
---

A layout is what stands around a page's text: the sidebar, the search, the list of headings, the links to the next page.
Each picture is a page of a real site, small but whole, and on
the pages of this section you can click in it.

:::showcase
::piece[Docs](./docs.md)
:::frame[Docs layout]{site=window page="/docs/guide/install" bare}
:::
::piece[Notebook](./notebook.md)
:::frame[Notebook layout]{site=notebook page="/docs/guide/install" bare}
:::
::piece[Floating](./floating.md)
:::frame[Floating layout]{site=floating page="/docs/guide/install" bare}
:::
::piece[Dock](./dock.md)
:::frame[Dock layout]{site=dock page="/docs/guide/install" bare}
:::
::piece[Home](./home.md)
:::frame[Home layout]{site=window page="" bare}
:::
::piece[Not found](./not-found.md)
:::frame[Not found layout]{site=window page="/404.html" bare}
:::
:::

| Layout | For |
|---|---|
| [Docs](./docs.md) | Most sites. The sidebar holds everything |
| [Notebook](./notebook.md) | Three to six parts, as tabs in a header |
| [Floating](./floating.md) | Pages with wide pictures. The sidebar floats over them |
| [Dock](./dock.md) | Reading from page to page. One bar at the foot of the window |
| [Home](./home.md) | Pages your program draws, such as the start of the site |
| [Not found](./not-found.md) | An address that leads nowhere |

`Options.layout` chooses among the first four. The other two are there in every site.

```blood deps=bloodydocs
let theme = bloodydocs.theme.with(bloodydocs.theme.Options { layout: .Notebook })
```

## The parts

Every part is a function of its own, with a page here.

| Part | Function |
|---|---|
| [Header](./header.md) | `header` |
| [Sidebar](./sidebar.md) | `sidebar`, `sidebar_top`, `sidebar_end`, `page_tree`, `sidebar_row`, `side_links`, `brand` |
| [Dock](./dock.md) | `dock` |
| [Section switcher](./section-switcher.md) | `section_switcher` |
| [Search dialog](./search.md) | `search_button`, `search_dialog` |
| [Breadcrumb](./breadcrumb.md) | `breadcrumb` |
| [Page actions](./page-actions.md) | `page_actions` |
| [Contents](./contents.md) | `contents`, `contents_menu` |
| [Previous and next](./neighbors.md) | `neighbors`, `last_updated`, `edit_link` |
| [Feedback](./feedback.md) | `feedback` |
| [Footer](./footer.md) | `footer` |
| [Theme switch](./theme-switch.md) | `theme_switch` |
| [Language menu](./language-menu.md) | `language_menu` |
| [Banner](../components/banner.md#across-the-whole-site) | `banner` |

### Call a part

But for `sidebar_row`, they take the same three things and answer HTML. A part that has nothing to show answers an empty
string. A page of the docs is drawn with a `View`, which knows its `Spot`.

```blood deps=bloodydocs with=parts
fn way_here(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    bloodydocs.theme.breadcrumb(site, src, view.spot(src))
}
```

| Argument | What it is |
|---|---|
| `site` | The `Site`, with its title, links and words |
| `src` | Its content: pages, tree and languages |
| `at` | A `Spot`: where on the site the part is drawn. `view.spot(src)` is the one of a page, and `Spot { url: "/", docs: false }` one outside the docs |

### Replace a part

These fields of `Options` take a function of yours, which can call the usual one and add to it:

| Option | The place |
|---|---|
| `header` `footer` | [Over](./header.md) and [under](./footer.md) the pages outside the docs. The header is also the notebook layout's |
| `sidebar_top` `sidebar_end` | [Over and under the pages](./sidebar.md#replace-it) in the sidebar |
| `sidebar_notice` | A few words over the pages. There are none without it |
| `sidebar_row` | What a row of the pages says |
| `article_top` `article_end` | [Before](./breadcrumb.md#replace-it) and [after](./neighbors.md#replace-it) the text |

```blood deps=bloodydocs title="docs/theme.blood"
namespace docs

/// A line over the usual foot of the sidebar.
pub fn sidebar_end(site: bloodydocs.Site, src: bloodydocs.Source, at: bloodydocs.Spot) -> str {
    let usual = bloodydocs.theme.sidebar_end(site, src, at)
    "<p class=\"ask\">Questions? <a href=\"/chat\">Ask us</a></p>$usual"
}

pub fn theme() -> bloodydocs.Theme {
    bloodydocs.theme.with(bloodydocs.theme.Options { sidebar_end: .Some(docs.sidebar_end) })
}
```

To replace a smaller part, build the place it is in from the others. To replace all of it, write a layout.

## More than one layout

A page can be drawn in another layout than the site's, with that layout's function. The floating and the dock layout need their styles as well,
which `layout_style` answers:

```blood deps=bloodydocs title="docs/book.blood"
namespace docs

/// The pages of the book have a dock, and the others the usual sidebar.
pub fn page(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    let usual = bloodydocs.theme.docs_page(site, src, view)
    let at = view.spot(src)
    if at.url.starts_with("/docs/book") { return bloodydocs.theme.dock_layout(site, src, at, usual) }
    bloodydocs.theme.docs_layout(site, src, at, usual)
}

pub fn site() -> bloodydocs.Site {
    bloodydocs.Site {
        title: "Tidy",
        theme: bloodydocs.Theme { page: docs.page, ..bloodydocs.theme.standard() },
        style: bloodydocs.theme.layout_style(.Dock),
    }
}
```

## Your own layout

`Theme.page` is the function that draws a page of the docs. Take the standard theme, and put yours in it.

### Around the usual page

`docs_page` is the panel with the article. `docs_layout` puts a document around what you hand it.

```blood deps=bloodydocs title="docs/layout.blood"
namespace docs

/// The usual page, with a column of news beside the article.
pub fn page(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    let panel = bloodydocs.theme.docs_page(site, src, view)
    bloodydocs.theme.docs_layout(site, src, view.spot(src), "$panel<aside class=\"news\">Version 2 is out.</aside>")
}

pub fn theme() -> bloodydocs.Theme {
    bloodydocs.Theme { page: docs.page, ..bloodydocs.theme.standard() }
}
```

### From nothing

The function answers the whole document, so it can also write all of it.

```blood title="docs/bare.blood" deps=bloodydocs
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

These are what it has to work with:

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

`Theme` also has `route`, the document around a route, and `not_found`. `bloodydocs.Theme.plain()` is a theme with no
style and no components, to start one from nothing.
