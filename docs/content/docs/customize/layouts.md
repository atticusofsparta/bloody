---
title: Your own layouts
description: The theme is one consumer of the library. The parts under it are plain functions you can call yourself.
---

`hemadocs.run` is a convenience. Underneath, a build is four steps, and each one is yours to
replace.

## Load the content

```blood
let site = hemadocs.Site { title: "My project" }
let source = site.load()?
```

`source.pages` is every page in reading order. `source.tree` is the sidebar: a list of
`hemadocs.Node` values.

```blood
match node {
    hemadocs.Node.Page { name, url, icon, external } => ..
    hemadocs.Node.Folder { name, url, icon, open, children } => ..
    hemadocs.Node.Separator(name) => ..
}
```

## Render a page

```blood
let body = site.render(source, index)
```

| Field | Holds |
|---|---|
| `body.html` | The page's HTML |
| `body.toc` | Its headings: `depth`, `id` and `text` |
| `body.sections` | The text under each heading, for search |
| `body.problems` | What is wrong with the page's [components](./components.md), if anything |

To render Markdown that is not a page, call `hemadocs.markdown.render` directly.

## Write the document

This is the step a custom layout replaces. The default is `hemadocs.ui.page`; yours is any
function that returns a `str`.

```blood title="A page with no sidebar"
fn bare_page(site: hemadocs.Site, page: hemadocs.Page, body: hemadocs.markdown.Rendered) -> str {
    let out = std.bytes.Bytes.new()
    out.push_str("<!doctype html><title>")
    hemadocs.html.push_escaped(mut out, page.title)
    out.push_str("</title><link rel=\"stylesheet\" href=\"/assets/hemadocs.css\"><main class=\"hd-prose\">")
    out.push_str(body.html)
    out.push_str("</main>")
    out.to_str() ?? ""
}
```

The theme's stylesheet and script are the constants `hemadocs.ui.STYLE` and
`hemadocs.ui.SCRIPT`. Use them, extend them, or ship your own.

## Useful helpers

| Function | Gives you |
|---|---|
| `source.find(url)` | The position of the page at an address |
| `source.trail(url)` | The folders above a page, for breadcrumbs |
| `site.search_index(source)` | The search index as JSON |
| `site.llms(source, full)` | `llms.txt`, or the whole site as Markdown |
| `hemadocs.highlight.lines(code, lang)` | Highlighted HTML for a piece of code |
| `site.respond(target)` | What the dev server would answer for a request |

:::note
`site.respond` reads from `std.sys.Fs`, so a test can drive a whole site in memory with
`provide { std.sys.MemFs }`.
:::
