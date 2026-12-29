---
title: Pages for language models
description: Every page is published as Markdown too, with lists that programs can find them by.
icon: sparkle
---

Nothing here needs setting up.

| Address | Holds |
|---|---|
| `/llms.txt` | The title and the description of the site, and a list of its pages under a heading for each folder, linked as Markdown. The pages of [`routes`](./customize/pages.md) come last |
| `/llms-full.txt` | The text of all pages in one file |
| `/docs/install.md` | One page: the address of any page with `.md` after it |

In a site with several [languages](./writing/languages.md), each has its own, such as `/de/llms.txt`.

## What a page looks like

The Markdown is not the file you wrote. It is what a reader gets, in plain Markdown:

| In your file | In the published Markdown |
|---|---|
| `:::warning` | A quote that starts with **Warning** |
| `:::tabs` | A heading for each tab, with its content |
| `:::cards` | A list of links with their sentences |
| `:::steps` | Numbered headings |
| `:::files`, `:::fields` | A code block |
| Marks in code | Gone. Added and removed lines become a `diff` block |
| `::include`, `:var`, `:::show` | What they stand for |
| `./install.md` | The page's address |

[A component of your own](./customize/components.md#in-plain-markdown) can say what it is in Markdown.

Each file starts with the title, then the page's address when the site has an `origin`, and the description.

## For readers

"Copy page", at the top of every page, copies this Markdown, for pasting into a chat with an assistant. The menu beside it shows the
Markdown, leads to the page's source where [`edit_url`](./writing/pages.md#an-edit-this-page-link) is set, and opens the page in Claude or
ChatGPT.

Those two are links that carry a question with the address of the page's Markdown. Nothing is sent until the reader follows one. They
need `Site.origin`, since the assistant has to find the page.

In [the theme's options](../ui/theme/options.md), `assistants: false` leaves out the two links, and `actions: false` the button and its
menu.

The page's `<head>` names the Markdown as its alternate, so a program that has the page can find it.

## Leaving pages out

A page with `index: false` is in neither list. Pages with the tag `reference` are listed last in `llms.txt`, and are not in
`llms-full.txt`: a big API would leave no room for the guides. Each is still there as Markdown.

## What there is not

There is no "ask the docs" chat, and no MCP server, for the Model Context Protocol. Both need a program that runs while the site is
read, and a built site is files. The files above are what such a program would read.
