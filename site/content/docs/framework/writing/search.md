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
  gets there.
- Pages that hold every word asked for. When none does, those that hold most of them.
- Letters without their accents, and names in code style: `readText` and `read text` find each other.

Under each page are its best sections, and a link leads right to the heading. In a site with several parts, the
reader can keep to one.

Code blocks are left out, so that a word finds the page about it and not every listing it is in. Inline code
is in.

## Help it along

| In the frontmatter | What it does |
|---|---|
| `tags: [setup, brew]` | Finds the page by words it does not say |
| `index: false` | Leaves the page out, and out of search engines too |
| `tags: [reference]` | Puts the page in a second index: see below |

Clear headings help the most, since that is what readers look at in a list of results.

## Large sites

A page with the tag `reference` is one that people look up and do not read, such as a page of an API. These have an
index of their own, with their headings and the first sentence under each. The browser fetches it after the first search has
answered, and their matches rank below the guides, unless someone types a whole name such as `std.vec.push`.

The [API pages](../customize/api-reference.md) that Bloodydocs makes have the tag already.

A build writes the index to `assets/search.json`, and the text for the excerpts to
`assets/search-text.json`, which arrives after it. The browser fetches both when the reader first opens search, and keeps them.

## Search of your own

`window.bloodydocsSearch` is the engine without the dialog. Any script on the site can ask it:

```js
const search = bloodydocsSearch('/assets/search.json')
await search.load()
for (const hit of search.query('install', { limit: 5 })) {
  console.log(hit.page, hit.url)
}
```

A hit has the `url`, the `page`, the `heading`, the `kind` (`page`, `heading` or `text`), and `html`, the text with what
matched in `<mark>`. The text arrives a little after the rest: `await search.full` waits for it.

To leave out the dialog and its button, set `search: false` in [the theme's options](../customize/theme.md).

There is no server for search and no connection to a hosted service. For one of those, build your own dialog, and give the
service the site's pages: each is there [as Markdown](../language-models.md).
