---
title: Banner
description: One line of news in a page, or across the top of the site, that a reader can put away.
---

:::demo
:::banner[Release]{#banner-example icon=rocket}
Version 2 is out. [Read what changed](../index.md).
:::
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.banner(bloodydocs.Props {
    attrs: [
        bloodydocs.Attr { name: "id", value: "version-2" },
        bloodydocs.Attr { name: "icon", value: "rocket" },
    ],
    label: "Release",
    body: "Version 2 is out. <a href=\"/changes\">Read what changed</a>.",
})
```
:::

## When to use it

For something that is news today and not a part of the page: a release, a survey, a deadline. What
stays true belongs in the text or in a [callout](./callout.md).

## In a page

With an id, a banner can be dismissed, and it stays away for as long as the id is the same. New news
needs a new id. Without one, the banner stays.

:::demo
:::banner[About this page]
This page describes version 2.
:::
:::

### Dithered

`dithered` ends it in cells of the accent color.

:::demo
:::banner[New look]{#dithered-example dithered}
**Version 2** has a new look.
:::
:::

## Across the whole site

`Site.banner` is the line over every page. It is HTML, and it can be dismissed too: other text brings it back.
The theme draws it, plain or dithered.

```blood deps=bloodydocs
let site = bloodydocs.Site {
    title: "Tidy",
    banner: "Version 2 is out. <a href=\"/docs/changes\">See what is new</a>",
    theme: bloodydocs.theme.with(bloodydocs.theme.Options { banner: .Dithered }),
}
```

## Settings

| Setting | What it does |
|---|---|
| `[Release]` | What screen readers call it. Without it, Announcement |
| `#version-2` | Lets the reader dismiss it, and is what the browser remembers |
| `icon=rocket` | An [icon](./icon.md) before the text |
| `dithered` | Ends it in cells of the accent color |

## Keyboard and screen readers

A banner is a region, which screen readers list by its label. Give each its own when a page has two. Its button is called Dismiss, and is reached with :kbd[Tab] after the links in
the text. Without JavaScript there is no button, and the banner stays.

## Restyle it

:::restyle{#banner}
```css
.bd-banner {
  background: var(--bd-accent-soft);
  color: var(--bd-ink);
}
.bd-banner > .bd-icon { color: var(--bd-accent); }
```
::result
:::banner[Tinted]{icon=rocket}
On a tint of the accent.
:::
:::

| Class | What it is |
|---|---|
| `.bd-banner` | The banner |
| `.bd-banner-dithered` | One with cells at its end |
| `.bd-banner-text` | The text |
| `.bd-banner-close` | The button |

It draws with `--bd-raised`, `--bd-accent` and `--bd-radius-card`. The banner across the site is
`.bd-site-banner`.

## Replace it

The content is in `p.body` as HTML, and the id in `p.attr("id")`.

::replace[banner]
