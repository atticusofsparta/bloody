---
title: Term
description: A word that explains itself where it is used, on hover, on focus and on a tap.
keywords: [tooltip, popover, glossary, definition]
---

:::demo{center}
A :term[draft]{def="A page that is not on the site yet."}
is not published, and its
:term[slug](../index.md){def="The last part of an address."}
is free to change.
::blood
```blood deps=bloody
let html = bloody.ui.term(bloody.Props {
    label: "draft",
    attrs: [bloody.Attr { name: "def", value: "A page that is not on the site yet." }],
})
```
:::

## When to use it

For a word that some readers know and others do not, the first time it appears. What the text depends on is said in the text, not in a
definition that has to be opened.

## In a page

The definition is one or two sentences of plain text. With an address, the word is also a link: on a touch screen the
first tap explains it, and the second follows it.

```md
:term[slug](./pages.md#addresses){def="The last part of an address."}
```

## Settings

| Setting | What it does |
|---|---|
| `def="..."` | The definition. It has to be there |

## Keyboard and screen readers

| Key | What it does |
|---|---|
| :kbd[Tab] | Goes to the word, and shows the definition |
| :kbd[Enter] :kbd[Space] | Shows and hides it. On a link, :kbd[Enter] follows it |
| :kbd[Esc] | Hides it |

The definition is the description of the word, so a screen reader says it after the word, open or not. The pointer can move onto the
definition to select its text. Without JavaScript it shows on hover and focus.

## Restyle it

The definition is drawn at the end of the page and not in the text, so its rules start at `.bd-pop`.

:::restyle{#term}
```css
.bd-term { text-decoration: none; color: var(--bd-accent); }
```
::result
A :term[draft]{def="A page that is not on the site yet."} in the color of the accent.
:::

| Class | What it is |
|---|---|
| `.bd-term` | The word |
| `.bd-pop` | The definition |

It draws with `--bd-faint`, `--bd-raised` and `--bd-radius-control`.

## Replace it

The word is in `p.label`, the definition in `p.attr("def")` and the address in `p.target`.

::replace[term]
