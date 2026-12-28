---
title: Site
description: Every field of bloodydocs.Site. All of them have defaults.
---

```blood
bloodydocs.Site {
    title: "My project",
    description: "What it is, in a sentence.",
}
```

:::fields
/// The site's name, shown in the sidebar and in every page's title.
pub title: str = "Docs"
/// A sentence about the site, used in `llms.txt`.
pub description: str = ""
/// The language of the content.
pub lang: str = "en"
/// The folder of Markdown files, relative to where the program runs.
pub content: str = "content/docs"
/// The address the content is served under.
pub base_url: str = "/docs"
/// A prefix for every address, for a site [served from a subpath](../deploy.md#serving-from-a-subpath).
pub root: str = ""
/// A folder copied into the built site as it is.
pub public_dir: str = "public"
/// Where `build` writes the site.
pub out: str = "out"
/// Links at the foot of the sidebar, each a `bloodydocs.Link { text, url }`.
pub links: Vec<Link> = []
/// Where pages are edited; adds an "Edit this page" link.
pub edit_url: str = ""
/// Text at the foot of every page.
pub footer: str = ""
/// CSS added after [the theme's own](../customize/theme.md).
pub style: str = ""
/// [Your own components](../customize/components.md), on top of the built-in ones.
pub components: Vec<Component> = []
/// The folder of [live views](../writing/live-views.md), one Blood file each.
pub ui: str = "ui"
/// Where the compiled views are. `scripts/ui-views.sh` writes it.
pub ui_built: str = ".bloodydocs/ui"
:::

## Methods

| Method | Gives you |
|---|---|
| `site.load()` | The content, as a `bloodydocs.Source` |
| `site.render(source, index)` | One page's rendered Markdown |
| `site.docs_url()` | The address of the first page |
| `site.asset_url(name)` | The address of a theme asset |
| `site.stylesheet()` | The theme's CSS followed by `style` |
| `site.search_index(source)` | The search index as JSON |
| `site.llms(source, full)` | The text of `llms.txt` or `llms-full.txt` |
| `site.revision()` | A number that changes when the content does |
| `site.respond(target)` | The dev server's answer to a request |
