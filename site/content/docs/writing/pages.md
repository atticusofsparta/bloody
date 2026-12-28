---
title: Pages
description: A page is a Markdown file. Its address comes from where it sits in the content folder.
---

## Files and addresses

Every `.md` file under the content folder is a page. With the default `base_url` of `/docs`:

| File | Address |
|---|---|
| `content/docs/index.md` | `/docs` |
| `content/docs/quick-start.md` | `/docs/quick-start` |
| `content/docs/writing/index.md` | `/docs/writing` |
| `content/docs/writing/pages.md` | `/docs/writing/pages` |

Files and folders whose names start with `.` or `_` are skipped.

## Frontmatter

A page can open with a block of `key: value` lines between two `---` lines.

```md
---
title: Pages
description: A page is a Markdown file.
full: true
---
```

| Key | Meaning |
|---|---|
| `title` | The page's title, shown as its heading and in the sidebar |
| `description` | A sentence under the title, also used by search and `llms.txt` |
| `icon` | A name your own layout can use. The default theme does not show icons |
| `full` | `true` gives the page the full width and drops the contents rail |
| `draft` | `true` leaves the page out of the site |

## Titles

A page without a `title` takes it from a first-line heading, and that heading is not repeated
in the body:

```md
# Release notes

The body starts here.
```

A page with neither is named after its file: `getting-started.md` becomes "Getting Started".

## Links between pages

Link to another page by its file, relative to the page you are writing. Bloodydocs turns the
link into the page's address, so the same link works on GitHub and on the site.

```md
See [navigation](./navigation.md) or the [quick start](../quick-start.md#run-it).
```
