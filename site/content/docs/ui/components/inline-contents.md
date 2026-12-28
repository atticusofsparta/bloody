---
title: Inline contents
description: The headings of a page as a list in the page, for one that is read by jumping around.
---

:::demo
::toc[Contents]{open depth=2}
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.toc(bloodydocs.Props {
    headings: [
        bloodydocs.markdown.Heading { depth: 2, id: "install", text: "Install" },
        bloodydocs.markdown.Heading { depth: 2, id: "use", text: "Use" },
    ],
})
```
:::

## When to use it

At the top of a long reference, or on a page that hides the contents beside it (`toc: false` in its frontmatter). The
[contents of the layout](../layouts/index.md) are already on every other page, and follow the reader.

## In a page

It is one line, anywhere on the page. It lists the headings that Markdown and components write, in order, and needs no upkeep.
Closed, it takes one row.

:::demo
::toc[Jump to a part]
:::

## Settings

| Setting | What it does |
|---|---|
| `[Contents]` | The title. Without it, On this page |
| `depth=2` | The lowest level of heading to list, from 2 to 4. Without it, 4 |
| `open` | Starts open |

## Keyboard and screen readers

It is a navigation region named by its title, with a list of links. The row that opens it works like [details](./details.md), without
JavaScript too. In print, it is open.

## Restyle it

:::restyle{#toc}
```css
.bd-contents .bd-details { background: none; }
.bd-contents ul { columns: 2; }
```
::result
::toc[In two columns]{open depth=2}
:::

| Class | What it is |
|---|---|
| `.bd-contents` | The whole. The row in it is a `.bd-details` |
| `.bd-contents li` | An entry. `.bd-in-1` and `.bd-in-2` for the levels below the first |

## Replace it

It is called when the rest of the page is done, and is given the headings in `p.headings`, each with a `depth`, an `id` and a `text`.

::replace[toc]
