---
title: Blog and feeds
description: Give pages a date, and publish the newest ones as a feed for a blog, a changelog or release notes.
icon: list
keywords: [rss, atom, news]
---

A post is a page with a `date`:

```md title="content/docs/blog/tidy-2.md"
---
title: Tidy 2
description: Undo, and folders that sort themselves.
date: 2026-12-01
---

Tidy can now take back what it did.
```

## Publish a feed

A feed lists the pages that have a date, newest first, for feed readers and other programs. State each one in `Site.feeds`:

```blood deps=bloodydocs
let site = bloodydocs.Site {
    title: "Tidy",
    theme: bloodydocs.theme.standard(),
    origin: "https://tidy.example.com",
    feeds: [bloodydocs.Feed { path: "/blog", title: "News about Tidy", folder: "blog" }],
}
```

This writes `blog.xml`, an Atom feed, and `blog.json`, a JSON Feed. Every page of the site links to both in its `<head>`, where feed readers
look. With `folder` left out, the feed holds the dated pages of the whole site.

::type[bloodydocs.Feed]

A feed needs `Site.origin`, because its addresses have to be whole. It has the title, the description and the dates of each post, in JSON its
picture too, and not its text. A site in several languages has a feed for each.

## Newest first in the sidebar

The sidebar follows file names, not dates. Begin the names with the day, as in `2026-12-01-tidy-2.md`, and reverse them:

```json title="content/docs/blog/meta.json"
{
  "title": "Blog",
  "pages": ["z...a"]
}
```

The day is then part of the address as well.

## What there is not

Nothing draws a list of posts with their dates, or shows the author. [A route](../customize/pages.md#pages-from-data) can make such a page.
