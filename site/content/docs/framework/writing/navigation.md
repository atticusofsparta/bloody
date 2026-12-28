---
title: Navigation
description: Folders become the sidebar. A meta.json names a folder, orders it, and can make it a part of the site of its own.
icon: list
---

## Without any settings

The sidebar lists the content folder's `index.md`, then its pages by file name, then its folders. A folder opens and
closes, and shows what is in it in the same order.

A folder's own `index.md` is the folder's page: its name in the sidebar leads there. A folder with an
`index.md` and nothing else is shown as a page.

## Name and order a folder

Put a `meta.json` in the folder.

```json title="content/docs/guides/meta.json"
{
  "title": "Guides",
  "icon": "book",
  "pages": ["first", "---Going further---", "sorting", "..."]
}
```

| Key | What it does |
|---|---|
| `title` | The folder's name. Without it, the title of its `index.md`, or the folder's own name |
| `description` | A sentence about it, shown where [parts of the site](#parts-of-a-site) are listed |
| `icon` | An [icon](./components.md#icons) before the name |
| `pages` | What it shows, in order |
| `pagesIndex` | The page or link its name leads to, in place of `index.md` |
| `defaultOpen` | `true` starts it open |
| `collapsible` | `false` keeps it open |
| `root` | `true` makes it a [part of the site](#parts-of-a-site) |

## What `pages` can hold

| Entry | Shows |
|---|---|
| `"first"` | The page `first.md`, or the folder `first` |
| `"../install"` | A page or folder from elsewhere. Its own folder then leaves it out |
| `"index"` | The folder's own page, as a row among the others |
| `"..."` | Everything the list does not name, by file name |
| `"z...a"` | The same in reverse, for release notes named by date |
| `"!internal"` | Nothing. It keeps `internal` out of `"..."` |
| `"...commands"` | What the folder `commands` holds, without the folder around it |
| `"---Going further---"` | A label between groups. `"---[rocket]Label---"` adds an icon |
| `"[Releases](https://example.com)"` | A link. `"[tag][Releases](https://example.com)"` adds an icon |
| `"external:[Demo](/demo/)"` | A link that is marked, and opens, as one to another site |

A name that leads to nothing stops the build:

```console
$ ./docs check
bloodydocs: content/docs/meta.json: lists `instal` in `pages`, but there is no such page or folder; did you mean `install`?
```

A page that the list does not name, in a list without `"..."`, is not in the sidebar. It still has its address, and
search finds it.

## The order of reading

The links to the previous and the next page, at the foot of each page, follow the sidebar from top to bottom.

## Parts of a site

`"root": true` makes a folder a part of the site with a sidebar of its own. With two or more, the
reader switches between them at the top of the sidebar, and search can keep to one. This site has four: Blood,
Native UI, Bloodydocs and the API reference.

```json title="content/docs/api/meta.json"
{
  "title": "API",
  "description": "Every function, by package",
  "icon": "code",
  "root": true
}
```

If one part is the main one and should have short addresses, put it in a folder in parentheses. Blood's
own pages here are in `content/docs/(blood)`, and their addresses start at `/docs`.

### Versions

A root folder can name the kind of choice it is, as `"root": "version"`. Folders of one kind get a menu of their own:

:::files
content/docs/
  v2/
    meta.json     "Version 2", root: version
    install.md
  v1/
    meta.json     "Version 1", root: version
    install.md
:::

The menu leads to the same page of the other version, when it has one: from `v2/install` to `v1/install`. The
kinds can be nested, versions inside a part of the site for example.

## Links around the docs

`Site.links` are the links of the header and, on a docs page, above the tree of the sidebar.

```blood deps=bloodydocs
let site = bloodydocs.Site {
    title: "Tidy",
    theme: bloodydocs.theme.standard(),
    github: "https://github.com/you/tidy",
    links: [
        bloodydocs.Link { text: "Docs", url: "/docs", icon: "book" },
        bloodydocs.Link { text: "Community", items: [
            bloodydocs.Link { text: "Chat", url: "https://example.com/chat", description: "Ask a question" },
            bloodydocs.Link { text: "Blog", url: "https://example.com/blog", description: "What is new" },
        ] },
        bloodydocs.Link { text: "Download", url: "/docs/install", button: true },
    ],
}
```

A link with `items` opens a menu. `button` draws it as the site's main button, and `icon_only` as its icon alone.
`github` is the repository, shown as an icon.

### An announcement

`Site.banner` is a line of HTML across the top of every page:

```blood deps=bloodydocs
let site = bloodydocs.Site {
    title: "Tidy",
    theme: bloodydocs.theme.standard(),
    banner: "Tidy 2 is out. <a href=\"/docs/v2\">See what is new</a>",
}
```

A reader can close it, and it stays closed until the text changes. For news on a single page, there is
[a component](./components.md#banners).
