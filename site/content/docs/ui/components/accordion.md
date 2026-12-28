---
title: Accordion
description: Questions in a row, each of which opens to its answer.
keywords: [collapsible section, collapse, faq]
---

:::demo
:::accordion{single}
::item[Does it need JavaScript?]{open #needs-javascript}
No. The items open and close without it.
::item[Can two be open at once?]
Not with `{single}`. Leave it out, and each item opens on its own.
::item[Can I link to an item?]
Give it an id. [This link](#needs-javascript) opens the first one.
:::
::blood
```blood deps=bloody
let html = bloody.ui.accordion(bloody.Props {
    attrs: [bloody.Attr { name: "single" }],
    parts: [
        bloody.Part { label: "Does it need JavaScript?", body: "<p>No.</p>" },
        bloody.Part { label: "Can two be open at once?", body: "<p>Not with single.</p>" },
    ],
})
```
:::

## When to use it

For answers of which a reader wants one or two: questions that come up often, the fixes of a
troubleshooting page. For a single thing to hide, use [details](./details.md). For versions of the
same thing, use [tabs](./tabs.md).

## In a page

Each `::item[Label]` line starts an item, which holds any Markdown until the next one.

:::demo
:::accordion
::item[The port is taken]{icon=warning #port-taken}
Another program listens on 3000. Give `dev` another port:

```sh
blood run -- dev --port 3001
```
::item[The page is empty]{icon=file-text}
Its file is not in the folder that `Site.content` names.
:::
:::

An item with an id has an address, here [`#port-taken`](#port-taken). The address in the browser follows
when a reader opens it.

## Settings

| Setting | On | What it does |
|---|---|---|
| `single` | `:::accordion` | Closes the open item when another opens |
| `name=faq` | `:::accordion` | With `single`: accordions of the same name share the one open item |
| `open` | `::item` | Starts open |
| `icon=warning` | `::item` | An [icon](./icon.md) before the label |
| `#port-taken` | `::item` | An address for the item |

## Keyboard and screen readers

| Key | What it does |
|---|---|
| :kbd[Tab] | Goes from label to label, and into what is open |
| :kbd[Enter] :kbd[Space] | Opens and closes an item |

Each item is a `details` element of the browser, so it is announced as something to expand, and it works without
JavaScript. Opening is animated, unless the reader asked for less motion. In print, everything is open.

## Restyle it

:::restyle{#accordion}
```css
.bd-accordion .bd-details {
  border-top: 1px solid var(--bd-line);
  border-radius: 0;
  background: none;
}
```
::result
:::accordion
::item[Lines between the items]
And no boxes around them.
::item[The rest is the same]
Labels, spacing and motion.
:::
:::

| Class | What it is |
|---|---|
| `.bd-accordion` | The set |
| `.bd-details` | An item |
| `.bd-summary` | Its label |
| `.bd-details-body` | Its content |

It draws with `--bd-raised`, `--bd-active` and `--bd-radius-card`.

## Replace it

A component of yours with the same name is used in its place. It is given a `Part` for each item, with its
`label`, the same as HTML in `title`, its settings, and its content in `body`.

::replace[accordion]
