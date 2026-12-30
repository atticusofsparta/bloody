---
title: Includes and variables
description: Reuse a text or a number on many pages, and show code from the files that are compiled and tested.
icon: layers
keywords: [snippet, partial]
---

## Include Markdown

`::include` on a line of its own puts another file in its place.

```md
::include(./_parts/requirements.md)
```

The file is found from the folder of the page that includes it. Its frontmatter is left out, and its own links and
includes work as if you had opened it where it is. A folder that starts with `_` holds parts that are not pages.

Pages in AsciiDoc have [their own `include::`](./asciidoc.md#includes).

Take one part of a file by the address of its heading. You get what is under that heading:

```md
::include(../install.md#on-windows)
```

## Include code

Any other file is shown as a code block, in the language of its ending. This one comes from the file
`_examples/pages.blood.txt` beside this page:

::include(./_examples/pages.blood.txt#count){lang=blood title="pages.blood"}

Written as:

```md
::include(./_examples/pages.blood.txt#count){lang=blood title="pages.blood"}
```

`#count` names a region. The file marks where it starts and ends with comments, which are not shown:

```blood
// #region count
/// How many pages of 25 rows show `rows`.
fn page_count(rows: u64) -> u64 {
    (rows + 24) / 25
}
// #endregion

test "a page that is not full counts" {
    assert page_count(26) == 2
}
```

An example in a file of your project is compiled and tested with it, so the page cannot fall behind the code.

| Setting | What it does |
|---|---|
| `lang=blood` | The language, when the file's ending does not say it |
| `region=count` | The same as `#count` |
| `cwd` | Finds the file from the folder the site's program runs in |
| `title=` and [the others](./code.md#settings) | As on a code block |

A file that is missing, a region that is not in it, and a file that includes itself stop the build. `dev` shows a change to
an included file in the pages that include it.

## Variables

State a value once, in the site:

```blood deps=bloody
let site = bloody.Site {
    title: "Tidy",
    theme: bloody.ui.theme(),
    vars: [
        bloody.Attr { name: "version", value: "2.1.0" },
        bloody.Attr { name: "edition", value: "free" },
    ],
}
```

`:var[version]` in a page is that value, in text and in headings. It is not read inside code, where `:var[version]` may
be what you want to show.

## Show by the value of a variable

`:::show` keeps its content or leaves it out when the page is built:

```md
:::show{when=edition is=free}
Upgrade to sort more than one folder at a time.
:::
```

| You write | The content is shown when |
|---|---|
| `{when=edition is=free}` | the variable has that value |
| `{when=edition not=free}` | it has another |
| `{when=beta}` | it is set, and not to `false` |

One set of pages can so make two sites, from two programs or from one that reads an environment variable. What is
left out is in neither the page nor the search index.
