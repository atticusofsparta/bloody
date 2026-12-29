---
title: Search
description: Search is built with the site and runs in the reader's browser, with nothing to set up or to host.
icon: search
---

:kbd[Mod+K] or :kbd[/] opens it. With nothing typed, it lists what the reader searched for before and the
[parts of the site](./navigation.md#parts-of-a-site).

## What it finds

- Titles, headings and the text under them. A match in a title or a heading counts for more than one in the text.
- The beginning of a word: `inst` finds "install". When nothing fits, a word one letter off does too, so `isntall` still
  gets there, and so does `nistall`.
- Pages that hold every word asked for. When none does, those that hold most of them.
- Letters without their accents, and names in code style: `readText` and `read text` find each other.

Under each page are its best sections, and a link leads right to the heading. In a site with several parts, the
reader can keep to one.

Code blocks are left out, so that a word finds the page about it and not every listing it is in. Inline code
is in.

## Help it along

| In the frontmatter | What it does |
|---|---|
| `keywords: [setup, brew]` | Finds the page by words it does not say, as if they were in its title |
| `tags: [setup, brew]` | The same, as if they were in a heading |
| `index: false` | Leaves the page [out](#hide-a-page-from-search) |
| `tags: [reference]` | Ranks the page below the others: see below |

Clear headings help the most, since that is what readers look at in a list of results. Use the words a reader would type: "Hide a page"
and not "Visibility".

### Hide a page from search

`index: false` leaves a page out of the search of the site, and tells search engines to leave it out as well. There is no setting for one of the two
alone. It stays in the sidebar, unless [you hide it there](./navigation.md#hide-a-page-from-the-sidebar).

## Large sites

The index is cut into small files, and a browser fetches only those that a question needs: at 100 pages and at 1,000, about 10 KB
for a rare word and 30 KB for one that is on many pages. Opening the dialog fetches less than 2 KB. When the reader pauses, the browser gets the
rest in the background, so that the next answers need no fetch. It leaves that out on a slow line or with data
saving on, for a site of several hundred pages on a phone, and for one of much more than a thousand pages anywhere.

### Pages that are looked up

A page with the tag `reference` is one that people look up and do not read, such as a page of an API. The index has its headings and the
first sentence under each. Its matches rank below the guides, unless someone types a whole name such as `std.vec.push`.

The pages made [from Blood code](../blood-code.md) have the tag already. Those made [from an OpenAPI
file](../openapi/index.md#keep-it-below-the-guides-in-search) get it when you ask.

### The files

A build writes `assets/search.json` and a folder `assets/search/`, with about 90 files at 100 pages and 900 at 1,000.
[What is in them](../../headless/search.md#what-is-in-the-files) matters only to those who write a search box of their own.

## Search of your own

`window.bloodySearch` is the engine without the dialog. Any script on the site can ask it:

```js
const search = bloodySearch('/assets/search.json')
for (const hit of await search.query('install', { limit: 5 })) {
  console.log(hit.page, hit.url)
}
```

The engine is fetched when a reader opens the search, or at the first call of this function if that is sooner.

A hit has the `url`, the `page`, the `heading`, the `kind` (`page`, `heading` or `text`), and `html`, the text with what
matched in `<mark>`.

To leave out the dialog and its button, set `search: false` in [the theme's options](../../ui/theme/index.md).

There is no server for search and no connection to a hosted service such as Algolia. For one of those, build your own dialog, and give the
service the site's pages: each is there [as Markdown](../language-models.md).
