---
title: Site
description: Every setting of a site, with its default.
icon: file-code
---

A `Site` needs a `theme`. Everything else has a default.

```blood deps=bloodydocs
let site = bloodydocs.Site { title: "Tidy", theme: bloodydocs.theme.standard() }
```

::type[bloodydocs.Site]{skip="history, facts, versions, shared"}

`history`, `facts`, `versions` and `shared` are filled in by `run` and `build`, for the theme.

## Links [#link]

`links` holds these, and so does `items` in one of them.

::type[bloodydocs.Link]

## Pages drawn by Blood [#route]

[How to write one](../customize/pages.md).

::type[bloodydocs.Route]

## Files made by the program [#file]

::type[bloodydocs.File]

## Feeds [#feed]

[How to publish one](../writing/feeds.md).

::type[bloodydocs.Feed]

## Feedback [#feedback]

[What each does](../writing/pages.md#ask-for-feedback).

::type[bloodydocs.Feedback]

## Languages [#locale]

::type[bloodydocs.Locale]

## Words

The texts that the theme writes itself.

::type[bloodydocs.Labels]

## Frontmatter

What a page can state at its top. [Pages](../writing/pages.md#the-lines-at-the-top) explains the keys.

::type[bloodydocs.Frontmatter]{skip="extra"}

## A theme [#theme]

`bloodydocs.theme.standard()` and `bloodydocs.theme.with` make one. [Its options](../../ui/theme/options.md) have a page of their own.
To write the functions yourself, [bring your own UI](../../headless/own-ui.md).

::type[bloodydocs.Theme]

The functions that can be called on a `Site` are listed in [the API](/docs/api/site).
