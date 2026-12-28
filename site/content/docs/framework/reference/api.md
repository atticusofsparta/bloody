---
title: Library
description: The public functions and types of the bloodydocs package, by namespace.
---

## bloodydocs

| Item | What it is |
|---|---|
| `run(site) -> u8` | The command line: `dev`, `build`, `help`. Answers the exit status |
| `build(site) -> Built` | Writes the static site. `Built` has `pages`, `records` and `out` |
| `serve(site, port)` | Serves the site until the program is stopped |
| `Site` | [The site's settings](./site.md) |
| `Source` | The loaded content: `base_url`, `pages`, `tree` |
| `Source.load(dir, base_url)` | Loads a content folder |
| `Page` | One page: `url`, `file`, `title`, `description`, `icon`, `full`, `body` |
| `Node` | One sidebar entry: `Page`, `Folder` or `Separator` |
| `Frontmatter`, `split_frontmatter(text)` | A page's frontmatter, and the function that reads it |
| `Error` | Why content could not be loaded or written: `path` and `message` |
| `Component` | [A component](../customize/components.md): `name`, `render`, `part`, `raw`, `inline` |
| `Props` | What a component is given: `name`, `label`, `target`, `attrs`, `body`, `source`, `parts` |
| `Part`, `Attr` | One part of a component's content, and one `key=value` from its braces |
| `props.attr(name)`, `props.has(name)` | The value written for `name` in the braces, and whether it was written |
| `problem(message) -> str` | What a component returns when a page calls it wrongly |
| `View` | A [live view](../writing/live-views.md): `name`, `source`, `built` |
| `site.views()` | The site's live views: every Blood file in its `ui` folder |

Functions that read or write files need `std.sys.Fs` and fail with `bloodydocs.Error`.

## bloodydocs.markdown

| Item | What it is |
|---|---|
| `render(src, opts) -> Rendered` | Markdown to HTML, with `toc`, `sections` and `problems` |
| `Options` | `base_url` and `file`, so relative links can be resolved, the `components` a page can call, and the site's live `views` |
| `to_html(src) -> str` | Plain Markdown to HTML, with no components, for a component that renders text of its own |
| `resolve_link(href, file, base_url)` | The address a link in a page points to |
| `Heading`, `Section` | An entry of the table of contents, and the text under a heading |

## bloodydocs.components

The [built-in components](../writing/components.md), each a `fn(Props) -> str`: `callout`,
`tabs`, `cards`, `steps`, `details`, `accordion`, `gallery`, `files`, `fields`, `diagram`, `graph`,
`badge`, `kbd`, `ui` and more.

| Item | What it is |
|---|---|
| `all() -> Vec<Component>` | All of them, by the names pages call them by |
| `files_from(dirs) -> Component` | The `files` component with real folders for `::files{from="..."}`. Add it to `Site.components` |
| `Field`, `Param`, `TypeLink` | One row of `fields`, with its parameters and the links of its types |

## bloodydocs.highlight

| Item | What it is |
|---|---|
| `lines(code, lang) -> str` | Highlighted HTML, one `bd-line` span for each line |
| `push_block(mut out, code, lang, title)` | A whole code block, appended to a buffer |

## bloodydocs.search

| Item | What it is |
|---|---|
| `Index.new()` | An empty index |
| `index.add(page, body)` | Adds a page and its headings |
| `index.finish() -> str` | The index as JSON |

## bloodydocs.theme

| Item | What it is |
|---|---|
| `page(site, source, index, body, dev) -> str` | The default layout for a page |
| `not_found(site, source, dev) -> str` | The page for an address that matches nothing |
| `redirect(url) -> str` | A document that sends the reader on to `url` |
| `STYLE`, `SCRIPT` | The theme's stylesheet and script |

## bloodydocs.html

Small helpers: `escape`, `unescape`, `push_escaped`, `strip_tags`, `squash`, `push_json`
and `title_case`.

To read a signature or its doc comment from the source, ask Blood:

```sh
blood show --docs bloodydocs.markdown.render
blood map --sig 'bloodydocs.*'
```
