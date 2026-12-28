---
title: Search
description: Build the index in Blood, and ask it in the browser from a search box of your own.
icon: search
---

Search has two halves. Blood builds an index of the rendered pages, and a script ranks them in the browser. Neither draws
anything.

## In the browser

`bloodydocs.search.SCRIPT` defines `bloodydocsSearch`. Put it into your theme's script, before your own:

```blood deps=bloodydocs
let ui = bloodydocs.Theme.plain()
ui.script.push(bloodydocs.search.SCRIPT)
ui.script.push("/* your own */")
```

Give it the address of the index, which your page gets from `site.asset_url("search.json")`:

```js
const search = bloodydocsSearch(address)
await search.load()
const hits = search.query('install', { limit: 8 })
```

| Call | What it does |
|---|---|
| `load()` | Fetches the index, once. After it, `query` works |
| `query(text, { tag, limit })` | The hits, best first, with those of one page together. `tag` keeps to one part of the site |
| `full` | A promise for the rest: the text for excerpts, and [the pages that are looked up](../(guide)/writing/search.md#large-sites). Ask again after it |
| `tags` | The parts of the site, each with a `tag` and a `title` |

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

```blood deps=bloodydocs
test "pages are put in the index" {
    let page = bloodydocs.Page {
        url: "/docs/install", file: "install.md", title: "Install", description: "", icon: "", full: false, body: "",
    }
    let body = bloodydocs.markdown.render("Get it.\n\n## On Linux\n\nUse the script.\n", bloodydocs.markdown.Options {})
    let index = bloodydocs.search.Index.new()
    index.add(page, body)
    assert index.len() == 2
    let json = index.finish("search-text.json")
    assert json.starts_with("{")
}
```

Serve `finish` as one file and `index.text()` as the other, at the address you gave to `finish`.

To use a search service instead, send it `sections` of [each rendered page](./markdown.md): the text under every heading, with its
address.
