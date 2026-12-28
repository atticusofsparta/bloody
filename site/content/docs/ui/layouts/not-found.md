---
title: Not-found page
description: What an address shows that leads nowhere, with search and a way back.
full: true
---

:::frame[Not found]{site=window page="/404.html" height=620}
:::

`build` writes it as `404.html` at the top of the site, where most hosts look for it. `dev` shows it for any
address without a page.

## Its words

They are in `Site.labels`, for each language:

```blood deps=bloody
let site = bloody.Site {
    title: "Tidy",
    theme: bloody.ui.theme(),
    labels: bloody.Labels {
        missing_title: "There is no such page",
        missing_text: "It may have moved in version 2. Search finds the new place.",
    },
}
```

## Restyle it

| Class | What it is |
|---|---|
| `.bd-missing` | The middle of the page |
| `.bd-missing-actions` | The search field and the button |

## Replace it

`Theme.not_found` answers the whole document. A layout goes around yours:

```blood deps=bloody title="docs/missing.blood"
namespace docs

pub fn missing(site: bloody.Site, src: bloody.Source, dev: bool) -> str {
    let at = bloody.Spot { url: "", dev }
    let search = bloody.ui.search_button(site, src, at)
    bloody.ui.docs_layout(site, src, at, "<main class=\"bd-panel\" id=\"content\"><h1>Nothing here</h1>$search</main>")
}

pub fn theme() -> bloody.Theme {
    bloody.Theme { not_found: docs.missing, ..bloody.ui.theme() }
}
```
