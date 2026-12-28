---
title: Callout
description: A remark set apart from the text, in a color that says how much it matters.
---

:::demo
:::note
Blood reads the whole page before it draws anything.
:::
:::tip[Keep it short]
A callout holds any Markdown: `code`, [links](../index.md) and lists.
:::
:::important[Back up first]
The upgrade rewrites files in place.
:::
:::warning[The port may be taken]
`dev` stops when another program listens on 3000.
:::
:::danger[This cannot be undone]
Removing the folder removes the built site.
:::
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.callout(bloodydocs.Props {
    name: "tip",
    label: "Keep it short",
    body: "<p>A callout holds any HTML.</p>",
})
```
:::

## When to use it

For what a reader would regret missing. One or two on a page are seen, and ten are not. Text that is
only extra goes in [details](./details.md).

| Kind | For |
|---|---|
| `:::note` | Something good to know |
| `:::tip` | A better or shorter way |
| `:::important` | What the rest depends on |
| `:::warning` | What can go wrong |
| `:::danger` | What cannot be taken back |

`:::info`, `:::success`, `:::warn`, `:::caution` and `:::error` are other names for these, each with a
title of its own.

## In a page

### Without a title

The label is the title, and takes `code`, links and emphasis. Without one, the kind's name is the title. `notitle` hides it, for a single sentence.

:::demo
:::tip{notitle}
Press :kbd[/] to search from anywhere.
:::
:::

### In a list

Indent it as far as the text of the item. In a quote, start its lines with `>`.

:::demo
1. Stop the program.
2. Remove the folder.

   :::warning[This also removes `content`]
   Copy your pages first.
   :::
3. Start again.
:::

### Your own icon and tone

`:::callout` is the general form.

:::demo
:::callout[New in version 2]{tone=important icon=rocket}
Pages build in parallel.
:::
:::

### As GitHub writes them

Alerts from a README work as they are.

:::demo
> [!WARNING]
> The same as `:::warning`.
:::

## Settings

| Setting | On | What it does |
|---|---|---|
| `icon=rocket` | All | Another [icon](./icon.md) |
| `notitle` | All | Hides the title. Screen readers still say it |
| `tone=tip` | `:::callout` | `note`, `tip`, `important`, `warning` or `danger` |

## Keyboard and screen readers

A callout is a `note` in the page, and nothing in it takes the focus but its links. The kind is in the title's
words and in the shape of the icon, so it does not depend on the color. Text has a contrast of 5:1 or
more on every tint, in both themes.

## Restyle it

:::restyle{#callout}
```css
.bd-callout {
  padding-inline: 0;
  border-top: 2px solid var(--bd-tone);
  border-radius: 0;
  background: none;
  box-shadow: none;
}
```
::result
:::warning[Without a box]
A line over it, in the color of the tone.
:::
:::

| Class | What it is |
|---|---|
| `.bd-callout` | The box. It sets `--bd-tone`, which its icon, ground and hairline are mixed from |
| `.bd-callout-tip` | The kind, and one for each other |
| `.bd-callout-title` | The title |
| `.bd-callout-body` | The content |

To change one color everywhere, set its token: `--bd-note`, `--bd-tip`, `--bd-important`, `--bd-warning` or
`--bd-danger`. Badges and comparisons follow.

## Replace it

A component of yours with one of the names is used for that kind alone.

::replace[tip]

It is given the title in `p.label`, the same as HTML in `p.title`, and the content in `p.body`. One function can serve several kinds and
read which from `p.name`.
