---
title: Pages for language models
description: Every page is published as Markdown too, with lists, a skill and an MCP server by which agents find them.
icon: sparkle
keywords: [agents, ai, llms.txt, skill, mcp, assistants]
---

Nothing here needs setting up.

| Address | Holds |
|---|---|
| `/llms.txt` | The title and the description of the site, and a list of its pages under a heading for each folder, linked as Markdown. The pages of [`routes`](./customize/pages.md) come last |
| `/llms-full.txt` | The text of all pages in one file |
| `/docs/install.md` | One page: the address of any page with `.md` after it |
| `/docs/guides.md` | A folder: a list of its pages |
| `/skill.md` | How to read these docs, as a [skill](#skills) that agents can install |

In a site with several [languages](./writing/languages.md), each has its own, such as `/de/llms.txt`.

## How an agent finds its way

Wherever an agent comes in, the next step is on what it reads:

- Each Markdown page names its address and the list of all pages in its first lines, and its links lead to Markdown.
- `llms.txt` links every page, and says where the whole text is and how long that is. Many agents cut off what is longer than they
  read at once, so a list of more than 50,000 bytes is split: `llms.txt` then links a list for each folder, such as `/llms/guides.txt`.
- The `<head>` of the HTML names the page's Markdown as its alternate.
- An address of Markdown that leads nowhere has status 404, and a few lines that name the pages that may be meant or the list.
- An agent that asks for a page with `Accept: text/markdown` gets Markdown at the page's own address, with `bloody serve` and
  [on a host that has the rules](./deploy.md#hosting-rules).

All text is in the HTML too, so a program that runs no scripts can read it.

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
Markdown, leads to the list of all pages in `llms.txt` and to the page's source where [`edit_url`](./writing/pages.md#an-edit-this-page-link)
is set, and opens the page in Claude or ChatGPT.

Those two are links that carry a question with the address of the page's Markdown. Nothing is sent until the reader follows one. They
need `Site.origin`, since the assistant has to find the page.

In [the theme's options](../ui/theme/options.md), `assistants: false` leaves out the two links, and `actions: false` the button and its
menu.

## Skills [#skills]

A skill is a Markdown file that tells an agent how to do one thing, in the [Agent Skills](https://agentskills.io) format. Agents read its
name and description, and the rest when they need it.

Every site has one that says what the docs are about and how to read them. It is at `/skill.md`. In `bloody.json`, `"docsSkill": false`
leaves it out.

To hand out skills of your own, such as one for using your product, put each in a folder with a `SKILL.md`, and name the folder that
holds them:

:::files
bloody.json
skills/
  sort-folders/
    SKILL.md
    references/
      rules.md
:::

```json title="bloody.json"
{ "title": "Tidy", "skills": "skills" }
```

```md title="skills/sort-folders/SKILL.md"
---
name: sort-folders
description: Sorts folders with Tidy. Use when files have to be put in order by date, type or name.
---

Run `tidy sort FOLDER`. For the rules of a sort, read references/rules.md.
```

The name is that of the folder. Everything in these folders is published, and `check` finds what is wrong with a skill. The list of the skills is at
`/.well-known/agent-skills/index.json`, where the [`skills` program](https://github.com/vercel-labs/skills) looks for it, and at the end of
`llms.txt`:

```sh
npx skills add https://tidy.example.com
```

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

`llms.txt` and the skill name the address, so an agent that reads them finds the server by itself. `/.well-known/mcp.json` has it in the form
that agents keep in their settings, when the site has an `origin`. A web page of another site can't ask it from a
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

## For search engines

Each page of the docs says what it is as [JSON-LD](https://schema.org/TechArticle): its title, description, address and the day it changed.
With [`publisher`](./reference/settings.md#publisher) it says whose it is too.

## Which crawlers may come

The `robots.txt` that a build writes lets everybody in. To keep some out, put your own in `public`. The companies behind the assistants
have a name for each purpose, so a site can stay out of training and still be found and quoted:

```text title="public/robots.txt"
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
Disallow: /

User-agent: *
Allow: /

Sitemap: https://tidy.example.com/sitemap.xml
```

These three are for training. `OAI-SearchBot`, `Claude-SearchBot` and `PerplexityBot` are for search, and `ChatGPT-User` and
`Claude-User` fetch a page because a person asked for it. The names change, so look at the pages of
[OpenAI](https://developers.openai.com/api/docs/bots), [Anthropic](https://support.claude.com/en/articles/8896518) and
[Google](https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers).

## Leaving pages out

A page with `index: false` is in neither list. Pages with the tag `reference` are listed last in `llms.txt`, and are not in
`llms-full.txt`: a big API would leave no room for the guides. Each is still there as Markdown.

## What there is not

There is no "ask the docs" chat. It would need a language model that somebody pays for with every question. The files above and the MCP
server are what such a chat would read.
