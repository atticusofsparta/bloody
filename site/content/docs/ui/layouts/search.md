---
title: Search dialog
description: Finds pages, headings and lines of text as you type, without a server.
---

:::frame[Search dialog]{site=window page="/docs/guide" part=".bd-search" search="undo" width=900 height=760 phone size=640x335 small=390x345}
```blood nocheck
bloody.ui.search_dialog(site, src, view.spot(src))
```
:::

The dialog above is in use: write another word. It searches the example site.

The layouts hold the dialog already. A document of your own needs it once, however many buttons open it.

## The button

:::frame[Search button]{site=window page="/docs/guide" part=".bd-sidebar .bd-search-open" height=700 size=244x34 small=244x40}
```blood nocheck
bloody.ui.search_button(site, src, view.spot(src))
```
:::

Every element with the class `bd-search-open` opens the dialog. The field shows the keys of the reader's system.

## Settings

| Setting | What it does |
|---|---|
| `Options.search: false` | Leaves out the button and the dialog |
| `keywords` in a page's frontmatter | More words that find it |
| `index: false` in it | Keeps the page out of search |

[Search](../../(guide)/writing/search.md) says what is found and how it is ordered. The words of the dialog are in `Site.labels`.

## Keyboard and screen readers

| Key | What it does |
|---|---|
| :kbd[/] :kbd[Mod+K] | Opens it from anywhere on the page |
| :kbd[Down] :kbd[Up] | Goes through what was found |
| :kbd[Enter] | Opens it. With :kbd[Mod], in a new tab |
| :kbd[Esc] | Closes the dialog |

The field is a combobox and what it finds a listbox, so that a screen reader says each result while the focus stays in the
field. When nothing matches, or the search files could not be loaded, a line says so.

## Restyle it

| Class | What it is |
|---|---|
| `.bd-search` | The dialog |
| `.bd-search-head` | The row with the field |
| `.bd-search-tags` | The parts of the site to search in |
| `.bd-hit` | A result. `aria-selected="true"` on the chosen one |
| `.bd-search-foot` | The row of keys |

## Replace it

Switch it off, and call the search itself from a dialog of your own: `bloody.search.SCRIPT` is in the page either way.
[The headless core](../../headless/index.md) describes it.
