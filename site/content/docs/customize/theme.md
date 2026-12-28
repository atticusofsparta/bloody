---
title: Theme
description: The default theme is one stylesheet driven by custom properties. Change the properties and the whole site follows.
---

## Set your own colours

`Site.style` is CSS added after the theme's own. Set the properties you want to change.

```blood title="main.blood"
bloodydocs.run(bloodydocs.Site {
    title: "My project",
    style: ":root { --bd-arterial: #0b6e4f; --bd-venous: #0a4d3a; }",
})
```

Dark mode has its own values, so set those as well if you change a colour:

```css
:root[data-theme="dark"] { --bd-arterial: #5fd6a8; --bd-venous: #a6e8cf; }
```

## The properties

| Property | Used for |
|---|---|
| `--bd-bg` | The page |
| `--bd-surface` | Code blocks, the search button, hovered items |
| `--bd-ink` | Text |
| `--bd-muted` | Secondary text |
| `--bd-line` | Rules and borders |
| `--bd-arterial` | The accent: the current page, the contents rail, link underlines |
| `--bd-venous` | Links |
| `--bd-font-text` | Body text |
| `--bd-font-label` | Headings, navigation and labels |
| `--bd-font-code` | Code |
| `--bd-sidebar`, `--bd-toc` | The widths of the sidebar and the contents rail |
| `--bd-tk-k`, `-s`, `-n`, `-t`, `-f` | Code: keywords, strings, numbers, types, functions |

The theme uses the fonts already on the reader's machine and makes no network requests.

## Light and dark

The theme follows the reader's system setting until they use the switch at the foot of the
sidebar; after that their choice is remembered.

## Sidebar links and the footer

```blood
bloodydocs.Site {
    links: [
        bloodydocs.Link { text: "GitHub", url: "https://github.com/you/project" },
    ],
    footer: "Released under the MIT license.",
    edit_url: "https://github.com/you/project/edit/main/docs/content/docs",
}
```

`edit_url` adds an "Edit this page" link to every page, pointing at that page's file.
