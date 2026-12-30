---
title: Search
searchTitle: Headless search for a docs site - Bloody
description: Build the index in Blood, and ask it in the browser from a search box of your own.
icon: search
---

Search has two halves. Blood builds an index of the rendered pages, and a script ranks them in the browser. Neither draws
anything.

## In the browser

`bloody.search.SCRIPT` defines `bloodySearch`. Put it into your theme's script, before your own:

```blood deps=bloody
let ui = bloody.Theme.plain()
ui.script.push(bloody.search.SCRIPT)
ui.script.push("/* your own */")
```

Give it the address of the index, which your page gets from `site.asset_url("search.json")`:

```js
const search = bloodySearch(address)
const hits = await search.query('install', { limit: 8 })
```

| Call | What it does |
|---|---|
| `query(text, { tag, limit, signal })` | A promise of the hits, best first, with those of one page together. `tag` keeps to one part of the site. With the `signal` of an `AbortController`, a question that no longer matters fetches no text |
| `load()` | Fetches the directory of the index, which every question needs. Call it when a reader is about to search. Otherwise the first `query` does it |
| `tags` | The parts of the site, each with a `tag` and a `title`, once the directory is there |

Answers can come in another order than the questions: before you draw one, look whether the box still says what you asked.

A hit is an object:

| Key | Holds |
|---|---|
| `kind` | `page`, `heading` or `text`: what matched |
| `url` | Where it leads, with the heading after a `#` |
| `page` `heading` | The title of the page, and the heading in it |
| `crumbs` | The folders around the page |
| `html` | The text with what matched in `<mark>`, safe to put in a page |

[Bring your own UI](./own-ui.md) has a search box in twelve lines.

## The index

`dev` and `build` write the index for you. To make one for pages of your own:

```blood deps=bloody
test "pages are put in the index" {
    let page = bloody.Page {
        url: "/docs/install", file: "install.md", title: "Install", description: "", icon: "", full: false, body: "",
    }
    let body = bloody.markdown.render("Get it.\n\n## On Linux\n\nUse the script.\n", bloody.markdown.Options {})
    let index = bloody.search.Index.new()
    index.add(page, body)
    assert index.len() == 2
    let files = index.files()
    assert files[0].path == "search.json"
}
```

Serve each file under its `path`, all of them in one folder, and give the address of the first to `bloodySearch`.

## In a program [#in-a-program]

`bloody.search.Library` answers whole questions, for a server or a tool of your own. It is what
[the MCP server](../(guide)/language-models.md#mcp) asks:

```blood deps=bloody
test "a question finds a section" {
    let page = "[[\"/docs/install\", \"Install\", [], \"Get it.\"], [\"on-linux\", \"On Linux\", \"Run the script.\"]]"
    let library = bloody.search.Library.new(bloody.search.read_passages([page]))
    let found = library.ask("How do I install it on Linux?", 5, |_url| true)
    assert library.passages[found[0].at].anchor == "on-linux"
}
```

`read_passages` takes the files `t<n>.json` of a build, in their order.

### What is in the files

| File | Holds |
|---|---|
| `search.json` | The directory: which words are in which file, the pages by number, and the parts of the site |
| `search/<id>/<n>.json` | Words that follow each other in the alphabet, about 8 KB of them, with the places each is in |
| `search/<id>/t<n>.json` | The addresses, titles, headings and texts of some pages |
| `search/<id>/all<n>.json` | Many of the files above in one |

The browser fetches the directory, then the one or two files with the words that begin as the typed one does, then the texts of the pages
it shows. The `id` changes with the contents, so a browser may keep everything under `search/` for good. When a file is
gone because you published the site again, the engine reads the directory once more and goes on.

The files are made for `bloodySearch`, and their format changes with it: `version` in `search.json` says which it is. A script of your own
should ask the engine, or read the pages [as Markdown](../(guide)/language-models.md).

To use a search service instead, send it `sections` of [each rendered page](./markdown.md): the text under every heading, with its
address.
