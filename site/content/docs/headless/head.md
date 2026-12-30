---
title: Head tags and files
description: What search engines, link previews and language models read, from a few functions on `Site`.
icon: code
keywords: [seo]
---

## In the page

`site.head_tags(title, description, url)` answers the tags for one document. Put them in its `<head>`:

- the description as you hand it over, and what link previews show: the title, the description, the languages, the days of a page, and the picture with its size and words
- `canonical`, and `hreflang` for each translation, when the site has an `origin`
- a link to the page [as Markdown](../(guide)/language-models.md)
- the robots tag, for a page, a folder or a site that [has rules for search engines](../(guide)/seo.md#noindex)
- structured data: a `TechArticle` for a page, and a `WebSite` with its publisher for the home page
- the icons of `Site.favicon`, a link to each of `Site.feeds`, and the HTML of `Site.head`

You write `<title>`, the character set and the viewport yourself. `site.window_title(page.title)` answers the text for the first, by the
site's template. A page with a `search_title` wants that instead. For the description, `page.summary()` is what the page says for search
engines, and `view.spot(source).opening` the start of its text when it says nothing.

`site.page_data(source, url)` answers the way to a page as a `BreadcrumbList`, in a `<script>` that can be anywhere in the document. Write it
where you show the same way to readers.

## Beside the pages

`dev` and `build` answer and write these files whichever UI you use. Each is also a function:

| Function | The file |
|---|---|
| `site.sitemaps(sources)` | `sitemap.xml`, and the files it names when one is not enough. None without an `origin` |
| `site.robots()` | `robots.txt` |
| `site.llms(source, false)` | `llms.txt`, and with `true`, `llms-full.txt` |
| `site.atom(source, feed)`, `site.json_feed(source, feed)` | A [feed](../(guide)/writing/feeds.md), in both forms |
| `site.page_markdown(source, index)` | One page as Markdown |

The [pictures of link previews](../(guide)/seo.md#pictures) are drawn for any UI. `Theme.card_font` and `Theme.card_colors` say in which typeface and
colors, or else `Site.cards` does. [`bloody.card`](/docs/api/search-engines) draws one for you.

`site.advice(sources, rendered)` lists what `check` would tell search engines lack.

## Addresses

A site can be in [a folder of its host](../(guide)/deploy.md#in-a-folder-of-a-host), and its assets have a hash in
their names. These functions know:

| Function | What it answers |
|---|---|
| `site.docs_url()` | Where the docs start, in the current language |
| `site.route_url("/")` | Where a route is served |
| `site.asset_url("bloody.css")` | The stylesheet, the script or the index |
| `site.in_root("/logo.svg")` | A file of `public` |
| `site.markdown_url(url)` | A page as Markdown |
| `site.full_url(url)` | The whole address, with the `origin` |
