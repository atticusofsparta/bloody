---
title: Hemadocs
description: A docs framework for Blood. Write Markdown, describe your site in a few lines of Blood, and get a fast static site with navigation, search and highlighted code.
---

Hemadocs is a library, not a site generator you configure from the outside. Your docs site is a
small Blood program: it builds a `Site` value and hands it to `hemadocs.run`. The same program
serves the site while you write and builds the static files you deploy.

```blood title="main.blood"
namespace docs

pub fn main() -> u8 needs { std.sys.Fs, std.sys.Net, std.sys.Clock, std.sys.Stdio, std.sys.Env } {
    hemadocs.run(hemadocs.Site { title: "My project" })
}
```

This site is built with it. Its source is the `docs` folder next to the library.

## What you get

:::cards
::card[Content from folders](./writing/pages.md)
Pages are Markdown files. Folders become sections, and a `meta.json` orders them.

::card[Components in Markdown](./writing/components.md)
Callouts, tabs, cards, steps, file trees and more, called by name with `:::` lines.

::card[Components written in Blood](./customize/components.md)
A component is a function from what the page wrote to HTML. Add your own in a few lines.

::card[Live views](./writing/live-views.md)
Blood's own `ui` components, running in the page: buttons, tabs and switches that work.

::card[Highlighted code](./writing/markdown.md#code)
Blood, Rust, TypeScript, Python, shell, JSON, C, SQL and diffs, lexed by Blood's own `syntax` package.

::card[Search](./writing/search.md)
An index is built with the site and searched in the browser. No service to run.

::card[A theme you can restyle](./customize/theme.md)
Light and dark, set through CSS custom properties.

::card[Your own layouts](./customize/layouts.md)
The source, the renderer and the index are plain functions. Write the HTML yourself if you want to.
:::

## How it fits together

| Part | What it does |
|---|---|
| `hemadocs.Source` | Loads Markdown files into pages and the page tree |
| `hemadocs.markdown` | Renders a page to HTML, with its table of contents and search text |
| `hemadocs.components` | The built-in components. Yours go in `Site.components` |
| `hemadocs.search` | Builds the search index |
| `hemadocs.ui` | The default theme: layout, stylesheet and scripts |
| `hemadocs.build`, `hemadocs.serve` | Write the static site, or serve it while you edit |
| `hemadocs.run` | The command line that ties those together |

Start with the [quick start](./quick-start.md).
