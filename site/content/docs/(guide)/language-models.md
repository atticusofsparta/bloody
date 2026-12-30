---
title: Pages for language models
description: What a site publishes for AI products and coding agents, what needs a server or a function, and how to switch each part off.
icon: sparkle
keywords: [agents, ai, llms.txt, skill, mcp, assistants, ai search, training]
---

An agent that looks something up in your docs fetches a page, and seldom runs its scripts. So every page is there as Markdown too, and files
at known addresses say what else there is.

## What a site has

These are files, so every host can serve them. A build writes them without being asked:

| Address | Holds |
|---|---|
| `/llms.txt` | The title and the description of the site, and a list of its pages under a heading for each folder, linked as Markdown. The pages of [`routes`](./customize/pages.md) come after them, and last what is [optional](#leaving-pages-out) |
| `/llms-full.txt` | The text of all pages in one file |
| `/docs/install.md` | One page: the address of any page with `.md` after it |
| `/docs/guides.md` | A folder: a list of its pages |
| `/skill.md` | How to read these docs, as a [skill](#skills) that agents can install |
| `/docs/api.json` | The description of an API that the site [has pages about](./openapi/index.md) |
| `/.well-known/agent-skills/index.json` | A list of the skills |
| `/.well-known/ai-catalog.json` | A list of all of the above |
| `/.well-known/api-catalog` | A list of the APIs, when there is one |

In a site with several [languages](./writing/languages.md), each has its own `llms.txt`, such as `/de/llms.txt`. The skills and what is under
`/.well-known` need an `origin`, since they give whole addresses.

Two things need more than files. The first works on Vercel, Cloudflare Pages and Netlify [with a few rules](./deploy.md#hosting-rules), and
both work with [`bloody serve`](./deploy.md#serve-it-yourself):

- Markdown at the address of the page itself, for a program that asks with `Accept: text/markdown`
- [Search](#search-api) and an [MCP server](#mcp), which on those three hosts is [one function](#on-a-host-for-files)

## How an agent finds its way

Wherever an agent comes in, the next step is on what it reads:

- Each Markdown page names its address and the list of all pages in its first lines, and its links lead to Markdown.
- `llms.txt` links every page, and says where the whole text is and how long that is. Many agents cut off what is longer than they
  read at once, so a list of more than 50,000 bytes is split: `llms.txt` then links a list for each folder, such as `/llms/guides.txt`.
- The `<head>` of the HTML names the page's Markdown and the list of all pages.
- An address of Markdown that leads nowhere has status 404, and a few lines that name the pages that may be meant or the list.
- Where the site answers questions, each Markdown page also has the address for a search in its first lines.

All text is in the HTML too, so a program that runs no scripts can read it.

An agent chooses by what it reads in the list, so give each page a [`description`](./writing/pages.md). Without one, the list has the first
sentences of the page.

## What a page looks like

The Markdown is not the file you wrote. It is what a reader gets, in plain Markdown:

| In your file | In the published Markdown |
|---|---|
| `:::warning` | A quote that starts with **Warning** |
| `:::tabs` | A heading for each tab, with its content |
| `:::cards` | A list of links with their sentences |
| `:::steps` | Numbered headings |
| `:::files`, `:::fields` | A code block |
| `::type` | The type as it is declared, with its comments |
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

On a site with an [MCP server](#mcp), the menu has one line more, "Add to your coding agent". It opens links that add the server to Cursor and
VS Code, and copies the command that does so for Claude Code and for Codex.

In [the theme's options](../ui/theme/options.md), `assistants: false` leaves out all of these, and `actions: false` the button and its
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
`llms.txt`. That program installs them in Claude Code, Cursor, Codex and others:

```sh
npx skills add https://tidy.example.com
```

## An MCP server [#mcp]

MCP, the Model Context Protocol, is how assistants and coding agents are given tools. The server of a docs site has three, which only read:

| Tool | Takes | Answers |
|---|---|---|
| `search_docs` | `query`, and if you like `limit`, `language` and `version` | The sections that fit best, each with its address and an excerpt |
| `get_doc` | `path`: the address of a page, with `#anchor` for one section of it | The page or the section as Markdown |
| `list_docs` | If you like, `directory`, `language` and `version` | The pages, each with its address and description |

Its transport is streamable HTTP, without sign-in and without sessions. A web page of another site can't ask it from a browser, unless
[`origins`](./reference/settings.md#serve) names that site.

### With bloody serve

A site that runs with [`bloody serve`](./deploy.md#serve-it-yourself) has the server at `/mcp`, and at `/api/mcp` too. To try it, add it to an
agent:

```sh
claude mcp add --transport http tidy https://tidy.example.com/mcp
```

A build can't know where its files will go. Tell it that they get a server:

```json title="bloody.json"
{ "origin": "https://tidy.example.com", "serve": { "online": true } }
```

Now `llms.txt`, the skill, each Markdown page and the menu of a page name the server or the search. `/.well-known/mcp.json` has the server in
the form that agents keep in their settings, and `/.well-known/mcp/server-card.json` describes it. Set `online` only where
something answers, because agents will ask.

### On a host for files [#on-a-host-for-files]

Vercel, Cloudflare Pages and Netlify run a function beside the files. `bloody hosting` writes one that has the same tools and answers as
`bloody serve`. It is a single file of JavaScript without packages, and reads the search index that the build wrote. Set `online` as above,
then:

| Host | Write the function with |
|---|---|
| Vercel | `bloody hosting vercel > public/vercel.json` and `bloody hosting vercel --mcp > public/api/mcp.mjs`, in a folder `public/api` that you make first |
| Cloudflare Pages | `bloody hosting cloudflare > public/_worker.js`. The rules and the function are one file there |
| Netlify | `bloody hosting netlify --mcp > netlify/functions/mcp.mjs`, in a folder that you make first |

Build after that, and publish as [before](./deploy.md#hosting-rules). Write the files again after an update of Bloody, or a change of `serve`,
`root` or the languages. The function belongs to the build that it was published with.

What to know of each:

- Every question is a run of the function, and it fetches some of the site's own files, which the host may count as requests. When many
  questions come one after the other, most of the files are still in memory.
- **Cloudflare** gives a run on the free plan 10 ms of computing time and 50 files. That is enough for small docs. With several hundred pages or
  several languages, the first questions can take more and fail, so use a paid plan or `bloody serve`.
- **Vercel** asks for a login on the addresses of previews, unless you change that. The function can't read its files there. Try it on the real
  address.
- **Netlify** sends the files under `/.well-known` with types that it guesses, and without leave for web pages of other sites to read them. A
  file `public/_headers` can change both.

We test these functions with stand-ins for the hosts, and compare some thousand answers with those of `bloody serve`. Ask yours once when it is
published:

```console
$ curl -s "https://tidy.example.com/api/search?q=install&limit=1"
```

Other hosts for files, such as GitHub Pages, run no functions. Agents read the Markdown files there.

### Search without MCP [#search-api]

Both also answer a plain request, for a program that is no agent and for an agent that has no MCP. `/api/search?q=how+to+install` is JSON:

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

`/.well-known/search?q=how+to+install` answers the same as Markdown. That is the address in the first lines of each page.

## Who reads what [#who-reads-what]

Much of this is young, and some of it only a proposal. This is what we found in the documentation of the products and in published code, in
December 2026:

| What | Read by |
|---|---|
| The HTML of a page | Every search engine, and most assistants when they look something up |
| `Accept: text/markdown` | Claude Code, Cursor and OpenCode, which ask for it |
| `.md` addresses, `llms.txt` | An agent that is told of them: by its user, by a link, or by the first lines of a page. No company says that its crawler looks for `llms.txt` by itself. Google says that its search does not use it |
| An MCP server | Any assistant or editor to which somebody adds the address |
| `/.well-known/agent-skills` | The `skills` program |
| Server card, `ai-catalog.json`, `api-catalog`, `Link` headers | Programs that test sites for agents. `api-catalog` is a standard, RFC 9727. The others are new, and we know of no assistant that uses them |
| `/.well-known/search` | An agent that reads the line in a page. The address is a proposal by Cloudflare |

None of it makes an assistant quote your site. What helps most is what helps readers: a page for each question, that answers it in its first
sentences, and that search engines can find.

## For search engines

Each page of the docs says what it is as [JSON-LD](https://schema.org/TechArticle): its title, description, address and the day it changed.
With [`publisher`](./reference/settings.md#publisher) it says whose it is too.

## Keep your docs out of training [#crawlers]

The `robots.txt` that a build writes lets everybody in. The companies behind the assistants have a name for each purpose, so a site
can stay out of training and still be found and quoted. `"crawlers": { "training": false }` in `bloody.json` writes this. To write it
yourself:

```text title="public/robots.txt"
User-agent: __usage_ai-training
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: CCBot
User-agent: meta-externalagent
User-agent: Amazonbot
Disallow: /

User-agent: *
Allow: /

Sitemap: https://tidy.example.com/sitemap.xml
```

The first name is no crawler. It is [a signal](https://datatracker.ietf.org/doc/draft-kelley-aipref-training-preference-signal/) proposed
as a standard: this site is not for training, whoever fetches it. Anthropic follows it since October 2026. Microsoft has announced
it for February 2027, Google for early 2027, and OpenAI for the coming months. Until all of them do, the names of the crawlers for training belong beside it.

Other names do other things, and are left alone here:

| Company | For its search | Because a person asked |
|---|---|---|
| OpenAI | `OAI-SearchBot` | `ChatGPT-User` |
| Anthropic | `Claude-SearchBot` | `Claude-User` |
| Perplexity | `PerplexityBot` | `Perplexity-User` |
| Google | `Googlebot` | `Google-Agent` |

`robots.txt` is a request. The companies above say that they follow it for training and search. For a page that a person asked for, only
Anthropic says so. The names change, so look at the pages of [OpenAI](https://developers.openai.com/api/docs/bots),
[Anthropic](https://support.claude.com/en/articles/8896518),
[Perplexity](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) and
[Google](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers).

## Leaving pages out [#leaving-pages-out]

At the top of a page, `llms: false` leaves it out of `llms.txt` and `llms-full.txt`, and `llms: optional` lists it at the end, under
"Optional", without its text in the long file. That is for what an agent can do without, such as old release notes. A page with
`index: false` is in neither list, and not in search.

Pages with the tag `reference` are listed last too, and are not in `llms-full.txt`: a big API would leave no room for the guides. Older
[versions](./writing/navigation.md#versions) of the docs are under "Optional". Each is still there as Markdown.

## Switch parts off [#switch-off]

| To be without | Set |
|---|---|
| The skill of the docs | `"docsSkill": false` |
| `ai-catalog.json` and `api-catalog` | `"catalogs": false` |
| The description of an API as JSON | `"publish": false` in [its settings](./openapi/index.md#settings) |
| The MCP server, or the search for programs | `"mcp": []` or `"search": ""` in [`serve`](./reference/settings.md#serve) |
| The links to assistants and editors | `"assistants": false` in `theme` |
| The `llms.txt` that Bloody writes | A file of your own at `public/llms.txt` |

The Markdown of the pages is always there: "Copy page" and the search for programs read it.

## See what an agent sees

```sh
curl -s https://tidy.example.com/llms.txt
curl -sI -H "Accept: text/markdown" https://tidy.example.com/docs/install
```

Bloody's repository has a program that asks a published site for all of the above and gives it a score by the rules of the
[Agent-Friendly Documentation Spec](https://agentdocsspec.com). It needs Node and nothing else:

```sh
node scripts/hosting-test.mjs https://tidy.example.com
```

## What there is not

There is no "ask the docs" chat. It would need a language model that somebody pays for with every question. The files above and the MCP
server are what such a chat would read.
