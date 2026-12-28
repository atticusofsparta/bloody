---
title: Navigation
description: Folders become sections of the sidebar. A meta.json in a folder names and orders what it holds.
---

## The default order

Without a `meta.json`, a folder lists its pages by file name, then its folders by name. In the
content folder itself, `index.md` comes first.

A folder's own `index.md` is the folder's page: clicking the folder's name in the sidebar opens
it. The folder takes its name from that page's title, or from the folder's name if there is no
index.

## meta.json

Put a `meta.json` in any folder, the content folder included.

```json title="content/docs/writing/meta.json"
{
  "title": "Writing",
  "defaultOpen": true,
  "pages": ["pages", "navigation", "---Content---", "markdown", "..."]
}
```

| Key | Meaning |
|---|---|
| `title` | The folder's name in the sidebar |
| `defaultOpen` | `true` shows the folder expanded on every page |
| `pages` | What the folder shows, in order |

## What `pages` can hold

| Entry | Meaning |
|---|---|
| `"install"` | The page `install.md`, or the folder `install` |
| `"---Guides---"` | A label between groups |
| `"..."` | Everything not named elsewhere in the list, by name |
| `"!internal"` | Keeps `internal` out of `"..."` |
| `"...api"` | The pages of the folder `api`, shown in place without the folder around them |
| `"[GitHub](https://github.com)"` | A link to another site |
| `"index"` | Lists the folder's index among its pages, instead of using it as the folder's page |

A name that matches no page or folder stops the build with a message that names it.

## Reading order

The order of the sidebar is also the reading order: the Previous and Next links at the foot
of each page follow it.
