---
title: Head tags and files
description: What search engines, link previews and language models read, from a few functions on `Site`.
icon: code
keywords: [seo]
---

## In the page

`site.head_tags(title, description, url)` answers the tags for one document. Put them in its `<head>`:

- the description, and the title, the description and the picture for link previews
- `canonical`, and `hreflang` for each translation, when the site has an `origin`
- a link to the page [as Markdown](../(guide)/language-models.md)
- `noindex`, for a page that asked for it
- the icons of `Site.favicon`, a link to each of `Site.feeds`, and the HTML of `Site.head`

You write `<title>`, the character set and the viewport yourself.

## Beside the pages

`dev` and `build` answer and write these files whichever UI you use. Each is also a function:

| Function | The file |
|---|---|
| `site.sitemap(sources)` | `sitemap.xml`. Empty without an `origin` |
| `site.robots()` | `robots.txt` |
| `site.llms(source, false)` | `llms.txt`, and with `true`, `llms-full.txt` |
| `site.atom(source, feed)`, `site.json_feed(source, feed)` | A [feed](../(guide)/writing/feeds.md), in both forms |
| `site.page_markdown(source, index)` | One page as Markdown |

## Addresses

A site can be in [a folder of its host](../(guide)/deploy.md#in-a-folder-of-a-host), and its assets have a hash in
their names. These functions know:

| Function | What it answers |
|---|---|
| `site.docs_url()` | Where the docs start, in the current language |
| `site.route_url("/")` | Where a route is served |
| `site.asset_url("bloodydocs.css")` | The stylesheet, the script or the index |
| `site.in_root("/logo.svg")` | A file of `public` |
| `site.markdown_url(url)` | A page as Markdown |
| `site.full_url(url)` | The whole address, with the `origin` |
