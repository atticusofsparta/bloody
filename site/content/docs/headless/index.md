---
title: The headless core
description: The package `bloodydocs` turns a folder of Markdown into pages, a tree, HTML and a search index, and has no opinion on how they look.
icon: cpu
---

Bloodydocs comes in two layers:

- `bloodydocs`, the core, reads the content, renders the Markdown, builds the search index, and serves, checks and builds the site.
- [The docs UI](../ui/index.md) draws all of that: layouts, a stylesheet, and the components that pages call.

Most sites take both. This section is about the core alone, for when you want to [bring your own UI](./own-ui.md), or need the
content in a program that is not a website.

## What the core gives you

| Part | What you get |
|---|---|
| [Content source](./source.md) | A folder of files, or pages your program makes, as a list of pages with their frontmatter |
| [Page tree](./page-tree.md) | The sidebar as data, the parts of the site, and the pages before and after each |
| [Markdown engine](./markdown.md) | HTML, headings, links and search sections from a page, and the page as plain Markdown |
| [Search](./search.md) | An index made in Blood, and an engine for the browser without a dialog |
| [Languages](./languages.md) | A source for each language, and the address of each translation |
| [Head tags and files](./head.md) | Tags for search engines and link previews, the sitemap and `llms.txt` |
| [Commands](./commands.md) | `dev`, `build`, `check` and `preview`, as a command line and as functions |

## Without a site

Nothing here has to end up as HTML files. This program lists the pages of a folder:

```blood title="main.blood" deps=bloodydocs
namespace main

pub fn main() needs { std.sys.Fs, std.sys.Stdio } fails { bloodydocs.Error, std.sys.IoError } {
    let source = bloodydocs.Source.load("content/docs", "/docs")?
    for page in source.pages {
        std.sys.Stdio.write_out("${page.url}  ${page.title}\n")?
    }
}
```

The package needs only itself in `deps`: a program that depends on `bloodydocs` alone does not compile the UI.

## Without a UI

`bloodydocs.Theme.plain()` is a theme with no style and no components. It is enough to see your content, and a good thing to start
your own from:

```blood title="docs/main.blood" deps=bloodydocs
namespace docs

pub fn main() -> u8 needs { bloodydocs.System } {
    bloodydocs.run(bloodydocs.Site { title: "Tidy", theme: bloodydocs.Theme.plain() })
}
```
