---
title: Details
description: A row that opens in place, for what most readers can skip.
keywords: [collapsible section, collapse, expand, toggle, spoiler]
---

:::demo
:::details[Why is the first build slower?]
It fetches and compiles the packages. They are kept, so the next one takes a second.
:::
::blood
```blood deps=bloody
let html = bloody.ui.details(bloody.Props {
    label: "Why is the first build slower?",
    body: "<p>It fetches and compiles the packages.</p>",
})
```
:::

## When to use it

For what is true and useful to a few: a long output, a reason, an exception. The label has to say what is in it, since many
readers will only see that. For several that belong together, use an [accordion](./accordion.md).

## In a page

It holds any Markdown, and other components.

:::demo
:::details[The whole output]{icon=terminal open #whole-output}
```console
$ blood run -- build
wrote 31 pages and 413 search records to out/ in 143 ms
```

The time is for a site of this size.
:::
:::

With an id, it has an address, and a link to it or to anything inside opens it.

### As HTML

`<details>` from a README works as it is and looks the same.

:::demo
<details>
<summary>What it prints</summary>

Two lines, and then `ok`.

</details>
:::

## Settings

| Setting | What it does |
|---|---|
| `open` | Starts open |
| `icon=terminal` | An [icon](./icon.md) before the label |
| `#whole-output` | An address |

## Keyboard and screen readers

:kbd[Tab] goes to the label, and :kbd[Enter] or :kbd[Space] opens and closes it. It is the browser's own `details` element, which
works without JavaScript, and the browser's search on the page finds text in a closed one where it can. In print, it is
open.

## Restyle it

:::restyle{#details}
```css
.bd-details { background: none; }
.bd-details > summary { padding-inline: 0; color: var(--bd-muted); }
.bd-details[open] > summary { color: var(--bd-ink); }
```
::result
:::details[Only a label]
And what it opens to.
:::
:::

| Class | What it is |
|---|---|
| `.bd-details` | The row. The browser puts `open` on an open one |
| `.bd-summary` | The label |
| `.bd-details-body` | The content |

It draws with `--bd-raised`, `--bd-active` and `--bd-radius-card`.

## Replace it

The label is in `p.label`, the same as HTML in `p.title`, and the content in `p.body`.

::replace[details]
