---
title: Your own pages and layouts
description: Draw a home page in Blood, change how every page is laid out, or use the parts of the framework without its theme.
icon: columns
---

## A page drawn by Blood

A route is an address whose HTML comes from a function, not from Markdown. A home page is one.

```blood title="docs/home.blood" deps=bloodydocs
namespace docs

/// The page at `/`.
pub fn home(site: bloodydocs.Site, src: bloodydocs.Source) -> str {
    let docs = site.docs_url()
    let out = std.bytes.Bytes.new()
    out.push_str("<section class=\"home\">\n<h1>Sort any folder in one command</h1>\n")
    out.push_str("<a class=\"bd-button\" href=\"$docs\">Read the docs</a>\n<ul>\n")
    for page in src.pages {
        out.push_str("<li><a href=\"")
        bloodydocs.html.push_escaped(mut out, page.url)
        out.push_str("\">")
        bloodydocs.html.push_escaped(mut out, page.title)
        out.push_str("</a></li>\n")
    }
    out.push_str("</ul>\n</section>\n")
    out.to_str() ?? ""
}
```

```blood title="docs/main.blood" cont
namespace docs

pub fn main() -> u8 needs { bloodydocs.System } {
    bloodydocs.run(bloodydocs.Site {
        title: "Tidy",
        theme: bloodydocs.theme.standard(),
        routes: [bloodydocs.Route {
            url: "/",
            title: "Tidy",
            description: "Sorts folders.",
            render: docs.home,
        }],
        style: ".home { max-width: 60rem; margin: 4rem auto; padding: 0 1rem; }",
    })
}
```

The theme puts the site's header and footer around it. `bare: true` leaves both out, for a page that is all yours. Without
a route for `/`, that address leads to the docs.

The function is given the site and every loaded page, so the page can list or count them. Its links are checked
like those of any page. [This site's home page](/) is a route.

To write a part of it in Markdown, call `bloodydocs.markdown.render` and use the `html` it answers.

## Your own layout for the docs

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
| `src.sidebar(page.url)` | The tree to show beside it, as [`Node`](/docs/framework/reference/api/content) values |
| `src.neighbors(view.index)` | The places of the page before and the one after |
| `src.tabs(page.url)` | The parts of the site, to switch between |
| `site.head_tags(...)` | The tags for search engines and link previews |
| `page.extra` | Settings of your own from the page's frontmatter |
| `site.labels` | The words of the interface, in the current language |

`Theme` also has `route`, the document around a route, and `not_found`, the page for an address that leads nowhere.
`bloodydocs.Theme.plain()` is a theme with no style and no components, to start one from nothing.

Changing one detail of the standard layout, such as a line under the title, means writing all of `page`. There are no slots
for its parts. What CSS can do is less work: see [the theme](./theme.md#your-own-css).

## Without the command line

`bloodydocs.run` reads the command and calls functions that your program can call itself:

| Function | What it does |
|---|---|
| `site.load()` | Reads the content, and answers a `Source` |
| `site.render(source, index)` | Renders one page: `html`, `toc`, `sections` for search, `problems` and `links` |
| `bloodydocs.build(site)` | Checks everything and writes the site |
| `bloodydocs.serve(site, at)` | Serves it as `dev` does |
| `site.respond(path)` | The answer of the dev server for one address |
| `bloodydocs.highlight.lines(code, lang)` | Code as highlighted HTML |

[The API](/docs/framework/reference/api) has the rest. Files are read through `std.sys.Fs`, so a test can run
a whole site in memory:

```blood deps=bloodydocs
test "the first page is there" {
    provide { std.sys.MemFs } {
        std.sys.Fs.make_dir_all("/site")?
        std.sys.Fs.write_atomic("/site/index.md", std.bytes.of_str("# Hello\n\nWelcome.\n"))?
        let site = bloodydocs.Site { theme: bloodydocs.theme.standard(), content: "/site" }
        assert site.respond("/docs").status == 200
        assert site.respond("/docs/nowhere").status == 404
    }
}
```
