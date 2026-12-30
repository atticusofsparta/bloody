---
title: Pages
description: A page is a file in Markdown or AsciiDoc. Its place in the content folder is its address, and the lines at its top name it.
icon: file-text
---

## Files and addresses

Every `.md` file under `content/docs` is a page, and so is every `.adoc` file: [AsciiDoc](./asciidoc.md) can be used for all pages or for
some of them.

| File | Address |
|---|---|
| `content/docs/index.md` | `/docs` |
| `content/docs/install.md` | `/docs/install` |
| `content/docs/guides/index.md` | `/docs/guides` |
| `content/docs/guides/first.md` | `/docs/guides/first` |
| `content/docs/(start)/install.md` | `/docs/install` |
| `content/docs/install.adoc` | `/docs/install` |

A folder in parentheses groups files, and is in no address. Two files that would have the same address
stop the build.

A folder without an `index.md` is no page, but its address works: `/docs/guides` then leads to the first page of `guides`
in the sidebar.

Files and folders whose names start with `_` or `.` are left out: use them for notes, and for
[pieces that other pages include](./includes.md).

`/docs` is the site's [`base_url`](../deploy.md#docs-at-the-root).

## The lines at the top

A page opens with settings between two `---` lines, its frontmatter. In AsciiDoc, [its header](./asciidoc.md#the-lines-at-the-top) can set them.

```md title="content/docs/install.md"
---
title: Install
description: Get Tidy onto your computer.
icon: download
---

Download it, then run it.
```

| Key | What it does |
|---|---|
| `title` | The page's name: its heading, its row in the sidebar, the browser tab |
| `searchTitle` | Another name for the browser tab, search results and link previews |
| `description` | One sentence. It is shown [under the title](../../ui/theme/index.md#layout), to search engines and in `llms.txt` |
| `summary` | The sentence for search engines alone, when `description` does not suit them |
| `icon` | An [icon](../../ui/components/icon.md) beside the name in the sidebar and in menus |
| `short` | A shorter name for the sidebar, when the title is a long one |
| `badge` | A word beside its name in the sidebar, such as `New`. The page of a folder does not show one |
| `keywords` | What readers call the subject when they search and the page does not: `[setup, brew]`. They count like the title |
| `tags` | The same, but they count like a heading. The tag `reference` [has a meaning](./search.md#pages-that-are-looked-up) |
| `updated` | The day it last changed, as `2026-12-28`. [Git knows it](#when-a-page-changed) already |
| `date` | The day it was published, which puts it in [a feed](./feeds.md) |
| `image` | The picture shown for [a link to the page](../seo.md#pictures), in place of the one that a build draws. `imageAlt` says what it shows |
| `redirectFrom` | [Addresses that the page had before](../seo.md#redirects), which lead to it |
| `toc` | `false` hides the list of headings beside the page |
| `full` | `true` gives the page the whole width, without that list |
| `draft` | `true` leaves the page out of the site |
| `index` | `false` keeps it out of search, the sitemap, feeds, `llms.txt` and search engines. `noindex: true` is the same |
| `robots` | [Finer rules](../seo.md#noindex) for search engines, such as `nofollow, max-snippet:120` |
| `canonical` | The address of the page that this one [is a copy of](../seo.md#canonical) |
| `structuredData` | [JSON-LD](../seo.md#structured-data) of the page's own |
| `llms` | `false` leaves it out of `llms.txt`, the [list for language models](../language-models.md). `optional` puts it at the end there, with what can be skipped |

The settings are the plain part of YAML: text with or without quotes, `true` and `false`, a list as `[a, b]` or
one `- item` per line, and `|` or `>` for text over several lines. Put quotes around text that has `: ` in it.

A key that is close to one of these stops the build, because it is likely a typo:

```console
$ bloody check
bloody: content/docs/install.md:3: `descripton` is not a setting; did you mean `description`?
```

Any other key is kept, for [a layout of your own](../customize/pages.md) to read from `Page.extra`.

## Hide a page or keep a draft [#hide-a-page]

| To hide it from | Do this |
|---|---|
| The sidebar | [Write `"!name"`](./navigation.md#hide-a-page-from-the-sidebar) in the folder's `meta.json` |
| [Search](./search.md#hide-a-page-from-search), on the site and elsewhere | `index: false` at its top |
| Everyone | `draft: true` at its top, or a file name that starts with `_` |

The first two leave the page at its address, for those who have the link.

## Titles

Without a `title`, a page is named by its first heading, which then is not repeated in the text:

```md
# Release notes

What changed in each version.
```

A page with neither is named after its file: `release-notes.md` is "Release Notes".

To rename a page, change its `title`. That leaves its address as it is, which comes from the name of the file. When you rename the file too, name
the old address in [`redirectFrom`](../seo.md#redirects).

The title is the page's only `h1`. Start the text's own headings at `##`.

## Links

Link to another page by its file, seen from the page you are writing. The link works on GitHub too, and
becomes an address on the site.

```md
See [navigation](./navigation.md), or [run it](../quick-start.md#run-it).
```

An address such as `/docs/quick-start` works as well. Both kinds are checked: a link to a page, a heading or a
file that is not there stops `build`, and `dev` prints it in the terminal.

```console
$ bloody check
bloody: content/docs/index.md:11: links to `/docs/writting`, but there is no page or file at `/docs/writting`; did you mean `/docs/writing`?
```

Links to other sites are not checked. They open in a new tab.

## Pictures and other files

Put a picture beside the page that shows it, or in `public`:

```md
![The main window](./window.png)

![The logo](/logo.svg)
```

A file beside the pages is published when a page shows or links to it. Everything in `public` is published
as it is: `public/logo.svg` is at `/logo.svg`. [Pictures](./markdown.md#pictures) have captions and sizes.

## When a page changed

In a Git repository, each page says when it was last committed, and so does the sitemap. `updated` in
the frontmatter takes precedence.

A checkout without its history, which is what many build servers make, cannot know. `build` warns, and leaves the
days out. On GitHub Actions, ask `actions/checkout` for `fetch-depth: 0`. Where there is no Git at all, such as in a container, `bloody dates` writes
[a file with the days](../seo.md#dates) beforehand. The sitemap uses the `date` of a page that has one when nothing else is known.

## An "Edit this page" link

State where the content folder is on the web, and every page links to its own source, for readers to edit it on GitHub:

```blood deps=bloody
let site = bloody.Site {
    title: "Tidy",
    theme: bloody.ui.theme(),
    edit_url: "https://github.com/you/tidy/edit/main/docs/content/docs",
}
```

## Ask for feedback

`feedback` puts the question "Was this page helpful?" at the end of each page, with room for a message:

```blood deps=bloody
let site = bloody.Site {
    title: "Tidy",
    theme: bloody.ui.theme(),
    github: "https://github.com/you/tidy",
    feedback: .Issue { label: "docs" },
}
```

| Value | Where the answer goes |
|---|---|
| `.Off` | The question is not asked. The usual one |
| `.Issue { label: "docs" }` | Opens a new issue on GitHub, filled in, for the reader to send |
| `.Discussion { category: "ideas" }` | The same with a discussion |
| `.Post { url: "https://example.com/feedback" }` | Sends it as JSON to an address of yours |

## Pages without a file

`Site.files` adds pages that your program writes. Each has a path, as if it were a file in the content folder, and
its text:

```blood deps=bloody
/// A page for each command of the program.
fn command_pages() -> Vec<bloody.File> {
    let files: Vec<bloody.File> = []
    for name in ["sort", "undo"] {
        files.push(bloody.File {
            path: "commands/$name.md",
            text: "---\ntitle: tidy $name\n---\n\nRun `tidy $name --help`.\n",
        })
    }
    files
}
```

They go through everything a file does: components, search, links and the check. A `meta.json` can be made in
the same way. The [API pages](../blood-code.md) of this site work like that.
