---
title: Site
description: Every setting of a site, with its default.
icon: file-code
---

A `Site` needs a `theme`. Everything else has a default.

```blood deps=bloody
let site = bloody.Site { title: "Tidy", theme: bloody.ui.theme() }
```

::type[bloody.Site]{skip="history, facts, versions, shared, described, picture_sizes, previews"}

`history`, `facts`, `versions`, `shared`, `picture_sizes` and `previews` are filled in by `run` and `build`, for the theme. `described` is for a site that is made of a
settings file and not of code.

## Links [#link]

`links` holds these, and so does `items` in one of them.

::type[bloody.Link]

## Pages drawn by Blood [#route]

[How to write one](../customize/pages.md).

::type[bloody.Route]

## Files made by the program [#file]

::type[bloody.File]

## Feeds [#feed]

[How to publish one](../writing/feeds.md).

::type[bloody.Feed]

## Serve [#serve]

[What it is for](../deploy.md#serve-it-yourself).

::type[bloody.Serve]

## Publisher [#publisher]

::type[bloody.Publisher]

## Crawlers [#crawlers]

[What they are for](../seo.md#crawlers).

::type[bloody.Crawlers]

::type[bloody.CrawlerRule]

## Redirects [#redirects]

[Who answers with them](../seo.md#redirects).

::type[bloody.Redirect]

## Pictures in link previews [#cards]

[What is on them](../seo.md#pictures), and how to draw your own.

::type[bloody.Cards]

::type[bloody.CardText]

## Feedback [#feedback]

[What each does](../writing/pages.md#ask-for-feedback).

::type[bloody.Feedback]

## Languages [#locale]

::type[bloody.Locale]

## Words

The texts that the theme writes itself.

::type[bloody.Labels]

## Frontmatter

What a page can state at its top. [Pages](../writing/pages.md#the-lines-at-the-top) explains the keys.

::type[bloody.Frontmatter]{skip="extra"}

## A theme [#theme]

`bloody.ui.theme()` and `bloody.ui.with` make one. [Its options](../../ui/theme/options.md) have a page of their own.
To write the functions yourself, [bring your own UI](../../headless/own-ui.md).

::type[bloody.Theme]

The functions that can be called on a `Site` are listed in [the API](/docs/api/site).
