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

```blood deps=bloodydocs
let site = bloodydocs.Site {
    title: "Tidy",
    theme: bloodydocs.theme.standard(),
    labels: bloodydocs.Labels {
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

```blood deps=bloodydocs title="docs/missing.blood"
namespace docs

pub fn missing(site: bloodydocs.Site, src: bloodydocs.Source, dev: bool) -> str {
    let at = bloodydocs.Spot { url: "", dev }
    let search = bloodydocs.theme.search_button(site, src, at)
    bloodydocs.theme.docs_layout(site, src, at, "<main class=\"bd-panel\" id=\"content\"><h1>Nothing here</h1>$search</main>")
}

pub fn theme() -> bloodydocs.Theme {
    bloodydocs.Theme { not_found: docs.missing, ..bloodydocs.theme.standard() }
}
```
