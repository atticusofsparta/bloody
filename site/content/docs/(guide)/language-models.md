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

## An MCP server [#mcp]

MCP, the Model Context Protocol, is how assistants and coding agents are given tools. A site that runs with
[`bloody serve`](./deploy.md#serve-it-yourself) has a server for it at `/mcp`, and at `/api/mcp` too. It has three tools, which only read:

| Tool | Takes | Answers |
|---|---|---|
| `search_docs` | `query`, and if you like `limit`, `language` and `version` | The sections that fit best, each with its address and an excerpt |
| `get_doc` | `path`: the address of a page, with `#anchor` for one section of it | The page or the section as Markdown |
| `list_docs` | If you like, `directory`, `language` and `version` | The pages, each with its address and description |

Its transport is streamable HTTP, without sign-in and without sessions. To try it, add it to an agent:

```sh
claude mcp add --transport http tidy https://tidy.example.com/mcp
```

`llms.txt` names the address, so an agent that reads that finds the server by itself. A web page of another site can't ask it from a
browser, unless [`origins`](./reference/settings.md#serve) names that site.

A static host has no program to answer with, so there is no MCP server there. Agents read the Markdown files.

### Search as JSON [#search-api]

For a program that is no agent, `bloody serve` answers `/api/search?q=how+to+install`:

```json
{
  "results": [
    {
      "title": "Install",
      "heading": "On Linux",
      "url": "https://tidy.example.com/docs/install#on-linux",
      "slug": "install",
      "snippet": "Run the script."
    }
  ]
}
```

`slug` is the page's address after `/docs/`. `limit` is how many results there are, 10 without it and 20 at the most, and `language` and
`version` choose among those the site has. `q` has 2000 characters at the most. A question that is wrong gets status 400 and
`{"error": "..."}`.

## Leaving pages out

A page with `index: false` is in neither list. Pages with the tag `reference` are listed last in `llms.txt`, and are not in
`llms-full.txt`: a big API would leave no room for the guides. Each is still there as Markdown.

## What there is not

There is no "ask the docs" chat. It would need a language model that somebody pays for with every question. The files above and the MCP
server are what such a chat would read.
