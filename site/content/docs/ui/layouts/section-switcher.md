---
title: Section switcher
description: A menu of the parts of the site, each with a sidebar of its own.
---

:::frame[Section switcher]{site=window page="/docs/guide/install" part=".bd-switch-main" open=".bd-switch-main" height=520}
```blood nocheck
bloodydocs.theme.section_switcher(site, src, view.spot(src))
```
:::

## When it shows

It lists the folders with `"root": true` in their `meta.json`, and shows once there are two. The title, the icon and the
description come from there too:

```json title="content/docs/guide/meta.json"
{
  "title": "Guide",
  "description": "Install it and sort a folder",
  "icon": "book",
  "root": true
}
```

A root folder of another `kind`, such as a version, gets a menu of its own under the first.
[Navigation](../../(guide)/writing/navigation.md) has the details.

### Sections that are not folders

`Site.tabs` states them instead. A section holds the page at its address and every page under that:

```blood deps=bloodydocs
let site = bloodydocs.Site {
    title: "Tidy",
    theme: bloodydocs.theme.standard(),
    tabs: [
        bloodydocs.Tab { title: "Guide", url: "/docs/guide", icon: "book", description: "Install it and sort a folder" },
        bloodydocs.Tab { title: "Reference", url: "/docs/reference", icon: "code" },
    ],
}
```

In [the notebook layout](./notebook.md) the parts are tabs in the header, and the menu is in the drawer of small screens alone.

## Keyboard and screen readers

| Key | What it does |
|---|---|
| :kbd[Enter] :kbd[Space] | Opens and closes the menu |
| :kbd[Down] :kbd[Up] | Goes through the parts, and opens the menu |
| :kbd[Home] :kbd[End] | Goes to the first or the last |
| :kbd[Esc] | Closes it |

It is a `details` element with links in it, and works without JavaScript. The part the reader is in is marked as the current one.

## Restyle it

| Class | What it is |
|---|---|
| `.bd-switch` | A menu. `.bd-switch-main` for the first |
| `.bd-switch .bd-well` | The button |
| `.bd-sheet` | The list, as in every menu of the theme |
| `.bd-option` | A row of it |

## Replace it

It is a part of `sidebar_top`: hand `Options.sidebar_top` a function that leaves it out or draws another. `src.tabs(at.url)` answers
the parts as values, each with a `title`, a `url` and whether it is `active`.
[The sidebar's page](./sidebar.md#replace-it) shows such a function.
