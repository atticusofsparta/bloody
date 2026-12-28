---
title: Cards
description: Links with room for a sentence, laid out as a grid.
---

:::demo
:::cards
::card[Tabs](./tabs.md){icon=tabs}
One of several versions of the same thing.
::card[File tree](./files.md){icon=folder}
A folder, as it looks on disk.
::card[Blood on GitHub](https://github.com/anomalyco/blood){icon=github wide}
A link to another site says so with an arrow.
:::
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.cards(bloodydocs.Props {
    parts: [
        bloodydocs.Part {
            label: "Tabs",
            target: "/docs/tabs",
            attrs: [bloodydocs.Attr { name: "icon", value: "tabs" }],
            body: "<p>One of several versions of the same thing.</p>",
        },
    ],
})
```
:::

## When to use it

For places to go next, when each needs a sentence to tell it from the others: the start of a section, the
end of a guide. Links inside an explanation read better as links in the text.

## In a page

Each `::card[Title](address)` line starts a card. The address can be a page's file, a path or another site, and
[broken ones](../../(guide)/writing/components.md#mistakes) stop the build. A card without an address is a box.

### Columns

Cards fill the width they have. `cols` fixes how many stand beside each other on a wide screen, and `wide` gives one
the whole row.

:::demo
:::cards{cols=3}
::card[Write](../index.md)
::card[Style](../theme/index.md)
::card[Publish](../index.md)
:::
:::

## Settings

| Setting | On | What it does |
|---|---|---|
| `cols=3` | `:::cards` | 1 to 4 columns on wide screens. Without it, as many as fit |
| `icon=tabs` | `::card` | An [icon](./icon.md) before the title |
| `wide` | `::card` | Takes the whole row |

## Keyboard and screen readers

The title is the link, and the whole card can be clicked. So :kbd[Tab] stops once at each card, and a screen reader says
the title and not the whole text. A link to another site opens in a new tab.

## Restyle it

:::restyle{#cards}
```css
.bd-card {
  background: none;
  box-shadow: inset 0 0 0 1px var(--bd-line-strong);
}
.bd-card:hover { box-shadow: inset 0 0 0 1px var(--bd-accent); }
```
::result
:::cards
::card[Outlined](./cards.md){icon=box}
The line takes the accent under the pointer.
::card[Not filled](./cards.md){icon=layers}
The ground is the page's own.
:::
:::

| Class | What it is |
|---|---|
| `.bd-cards` | The grid |
| `.bd-card` | A card. `.bd-card-wide` for one that takes the row |
| `.bd-card-title` | The title, which holds the link |
| `.bd-card-body` | The sentence |

It draws with `--bd-raised`, `--bd-active` and `--bd-radius-card`.

## Replace it

It is given a `Part` for each card: the title in `label` and as HTML in `title`, the address in `target`, the sentence in `body`.

::replace[cards]
