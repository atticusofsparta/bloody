---
title: GitHub card
description: A link to a repository, with what it is and, if you like, its stars.
---

:::demo
::github[anomalyco/blood]{description="A systems language"}
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.github(bloodydocs.Props {
    label: "anomalyco/blood",
    attrs: [bloodydocs.Attr { name: "description", value: "A systems language" }],
})
```
:::

## When to use it

Once, where a reader decides whether to look at the source. For a link in a sentence, a link is enough.

## In a page

The label is the owner and the repository. The card is a plain link, and showing it asks nothing of GitHub.

With `live`, the reader's browser asks GitHub for the stars, the forks and, when you gave none, the description. It does so once per
visit. If GitHub does not answer, the card stays as it is. So a reader's address reaches GitHub without a click: use it if that is
fine for your site.

```md
::github[anomalyco/blood]{live}
```

## Settings

| Setting | What it does |
|---|---|
| `description="..."` | A sentence under the name |
| `live` | Loads the numbers from `api.github.com` |

## Keyboard and screen readers

It is one link, named by the owner and the repository, and opens in a new tab.

## Restyle it

It is a [card](./cards.md), so what restyles cards restyles it.

| Class | What it is |
|---|---|
| `.bd-github` | The card, beside `.bd-card` |
| `.bd-github-owner` | The part of the name before the slash |
| `.bd-github-numbers` | The stars and forks |

## Replace it

The repository is in `p.label`.

::replace[github]
