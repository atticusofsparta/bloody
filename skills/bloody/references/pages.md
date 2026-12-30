# Pages and the sidebar

## Files and addresses

| File | Address |
|---|---|
| `content/docs/index.md` | `/docs` |
| `content/docs/install.md` | `/docs/install` |
| `content/docs/guides/index.md` | `/docs/guides` |
| `content/docs/install.adoc` | `/docs/install`: a page can be AsciiDoc, and both kinds link to each other |
| `content/docs/(start)/install.md` | `/docs/install`: a folder in parentheses is in no address |
| `content/docs/_parts/note.md` | None. Names that start with `_` or `.` are left out, for parts and notes |

To rename a page in the sidebar, change its `title`. To change its address, rename the file, and correct the links that `check` then names. Name the old
address in `redirectFrom`.

## Settings at the top of a page

```md title="content/docs/sorting.md"
---
title: Sorting files
description: Choose the rule by which Tidy sorts a folder.
icon: list
keywords: [order, arrange]
---

Tidy sorts by type unless you say otherwise.
```

| Key | What it does |
|---|---|
| `title` | The page's heading, its name in the sidebar and in the browser tab |
| `description` | One sentence, under the title, for search engines and in `llms.txt` |
| `searchTitle` | Another title for search results, the browser tab and link previews, when `title` is short or another page has it too |
| `summary` | Another sentence for search engines, when `description` does not suit them |
| `icon` | An icon before the name. `check` names close ones when it does not know one |
| `short` | A shorter name for the sidebar than the title |
| `badge` | A word beside the name in the sidebar, such as `New` |
| `keywords` | Words that readers search for and the page does not use |
| `tags` | The same, with less weight. `reference` marks pages that are looked up and not read, such as an API |
| `updated` | The day it last changed, as `2026-12-28`. Git knows it already |
| `date` | The day it was published. It puts the page into a feed |
| `image` | The picture for link previews, in place of the one that a build draws. `imageAlt` says what it shows |
| `redirectFrom` | Addresses that the page had before: `[/docs/sort, /old/sorting]`. They lead to it |
| `toc` | `false` hides the list of headings |
| `full` | `true` gives the page the whole width |
| `draft` | `true` leaves the page out of the site |
| `index` | `false` keeps it out of search, the sitemap and `llms.txt`. `noindex: true` is the same |
| `robots` | Finer rules for search engines: `nofollow, max-snippet:120` |
| `canonical` | The address of the original, when the page is a copy |
| `structuredData` | JSON-LD about the page. Say only what it shows |
| `llms` | `false` leaves it out of `llms.txt`; `optional` puts it last there, with what can be skipped |

Some icons: `book`, `rocket`, `download`, `pencil`, `terminal`, `code`, `list`, `search`, `globe`, `folder`, `file-text`. All of them:
https://bloodydocs.com/docs/ui/components/icon.md

Quote text that has `: ` in it: `title: "Tidy: the basics"`.

In AsciiDoc, the header sets the same: `= Sorting files` is the title, `:description:` and `:keywords:` are these two, and every other key goes by
`:page-` and its name:

```asciidoc title="content/docs/sorting.adoc"
= Sorting files
:description: Choose the rule by which Tidy sorts a folder.
:page-icon: list

Tidy sorts by type unless you say otherwise. See xref:writing.md#code[how code is written].
```

## The sidebar

Each folder can have a `meta.json`. Without one, pages come by file name, and then folders.

```json title="content/docs/guides/meta.json"
{
  "title": "Guides",
  "description": "One task on each page.",
  "icon": "book",
  "defaultOpen": true,
  "pages": ["first", "---More---", "..."]
}
```

| Key | What it does |
|---|---|
| `title`, `description`, `icon` | The folder's name, a sentence about it, an icon |
| `pages` | What it shows, in order |
| `pagesIndex` | The page or link that its name leads to, in place of its `index.md` |
| `defaultOpen` | `true` starts it open |
| `collapsible` | `false` keeps it open |
| `root` | `true` gives the folder a sidebar of its own, with a switch at the top. `"version"` makes it one of several versions |
| `robots` | Rules for search engines on its pages that have none of their own |

Entries of `pages`:

| Entry | Shows |
|---|---|
| `"first"` | The page `first.md` or the folder `first` |
| `"..."` | All that the list does not name. `"z...a"` turns their order round |
| `"!first"` | Nothing: the page is left out of the sidebar and keeps its address |
| `"...guides"` | What is in the folder `guides`, without the folder |
| `"---Label---"` | A label over the entries after it |
| `"[Text](https://example.com)"` | A link |

## Links, pictures and parts

```md title="content/docs/links.md"
---
title: Links
description: How pages lead to each other.
---

See [code on another page](./writing.md#code) and [a page in a folder](./guides/first.md).

## A heading with a name of its own [#own-name]

[Back to it](#own-name). Notes stand at the end[^1].

[^1]: Like this one.
```

- Pictures are beside the page, `![What it shows](./window.png)`, or in `public`, `![What it shows](/window.png)`. Always say what they show.
- `::include(./_parts/note.md)` puts a file in its place. With `#heading` it takes what is under that heading. Of a code file,
  `::include(./example.py#region)` shows what stands between the comments `#region region` and `#endregion`.
- `:var[version]` is a value from `vars` in `bloody.json`.
