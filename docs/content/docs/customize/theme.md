---
title: Theme
description: The default theme is one stylesheet driven by custom properties. Change the properties and the whole site follows.
---

## Set your own colours

`Site.style` is CSS added after the theme's own. Set the properties you want to change.

```blood title="main.blood"
hemadocs.run(hemadocs.Site {
    title: "My project",
    style: ":root { --hd-arterial: #0b6e4f; --hd-venous: #0a4d3a; }",
})
```

Dark mode has its own values, so set those as well if you change a colour:

```css
:root[data-theme="dark"] { --hd-arterial: #5fd6a8; --hd-venous: #a6e8cf; }
```

## The properties

| Property | Used for |
|---|---|
| `--hd-bg` | The page |
| `--hd-surface` | Code blocks, the search button, hovered items |
| `--hd-ink` | Text |
| `--hd-muted` | Secondary text |
| `--hd-line` | Rules and borders |
| `--hd-arterial` | The accent: the current page, the contents rail, link underlines |
| `--hd-venous` | Links |
| `--hd-font-text` | Body text |
| `--hd-font-label` | Headings, navigation and labels |
| `--hd-font-code` | Code |
| `--hd-sidebar`, `--hd-toc` | The widths of the sidebar and the contents rail |
| `--hd-tk-k`, `-s`, `-n`, `-t`, `-f` | Code: keywords, strings, numbers, types, functions |

The theme uses the fonts already on the reader's machine and makes no network requests.

## Light and dark

The theme follows the reader's system setting until they use the switch at the foot of the
sidebar; after that their choice is remembered.

## Sidebar links and the footer

```blood
hemadocs.Site {
    links: [
        hemadocs.Link { text: "GitHub", url: "https://github.com/you/project" },
    ],
    footer: "Released under the MIT license.",
    edit_url: "https://github.com/you/project/edit/main/docs/content/docs",
}
```

`edit_url` adds an "Edit this page" link to every page, pointing at that page's file.
