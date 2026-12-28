---
title: Steps
description: A numbered run of headings, for what is done in order.
---

:::demo
:::steps
### Install it

Run the installer for your system.

### Create a site

```sh
bloodydocs new my-docs
```

### Open it

Run `blood run -- dev` and write the first page.
:::
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.steps(bloodydocs.Props {
    body: "<h3 id=\"install\">Install it</h3>\n<p>Run the installer.</p>\n<h3 id=\"open\">Open it</h3>\n<p>Run it.</p>",
})
```
:::

## When to use it

For things a reader does one after the other, each with more than a line to say. For short ones, a numbered list is enough. When the order
does not matter, use plain headings, because a number promises one.

## In a page

Wrap a run of `###` headings. Each one starts a step, which holds any Markdown until the next. They are ordinary headings: they have
addresses, appear in the contents, and search finds them.

Steps have no settings.

## Keyboard and screen readers

A screen reader finds headings of the third level, as in the rest of the page. The numbers are drawn by CSS.

## Restyle it

:::restyle{#steps}
```css
.bd-steps > h3::before {
  background: var(--bd-accent-fill);
  color: var(--bd-accent-ink);
}
```
::result
:::steps
### A number on the accent

It stands out more.

### And the next

It counts on.
:::
:::

| Class | What it is |
|---|---|
| `.bd-steps` | The run |
| `.bd-steps > h3::before` | A number |

It draws with `--bd-active` and `--bd-radius-control`.

## Replace it

The content is in `p.body` as HTML, headings included.

::replace[steps]
