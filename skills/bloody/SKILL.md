---
name: bloody
description: Write, restyle, check and publish documentation sites made with Bloody, the docs framework built on Blood. Use when a project has a bloody.json, when someone asks for a docs site with Bloody, or when pages, navigation, components or settings of such a site have to change.
---

# Docs with Bloody

A site is a folder with `bloody.json`, which says what the site is, and Markdown or AsciiDoc files in `content/docs`. The program `bloody` turns it into
static files. There is no JavaScript project and nothing to install in the folder.

```text
bloody.json              Settings
content/docs/index.md    The page at /docs
content/docs/meta.json   The order of the sidebar
content/docs/guides/     A folder of the sidebar, with pages and a meta.json of its own
public/                  Files that are published as they are: public/logo.svg is at /logo.svg
out/                     What `bloody build` writes. Never edit it
```

## Work in this order

1. Look for `bloody.json`. Without one there is either no site yet, and `bloody new FOLDER --title "NAME"` starts one, or the docs of another tool, which
   `bloody migrate FOLDER` moves, or a `main.blood`: then
   the site is [a program in Blood](https://bloodydocs.com/docs/site-in-blood.md), its settings are in that file, and each command below is
   `blood run -- COMMAND`.
2. Read `content/docs/meta.json` and the pages near what you will change, for their tone and their words.
3. Change the Markdown or the settings.
4. Run `bloody check --json`. It prints every problem with its file, its line and what is wrong, and leaves with status 0 when there is
   none. Fix all of them, and read the notes too.
5. Say that it is done only after a check without problems. A problem stops `build`.

If `bloody` is not there: `curl -fsSL https://bloodydocs.com/install.sh | sh` puts it on Linux on x86-64, on Macs with Apple silicon, and in WSL. Ask before you install it.

## Commands

| Command | What it does |
|---|---|
| `bloody new FOLDER` | Starts a site in a new or empty folder. With `--template`, from an example: `library`, `api`, `handbook` or `languages` |
| `bloody migrate FOLDER` | Moves docs from Docusaurus, Mintlify, Fumadocs, Nextra, Starlight, VitePress, MkDocs or GitBook to a new folder. What is left to do is in the `MIGRATION.md` there |
| `bloody check --json` | Finds what is wrong, and writes nothing |
| `bloody build` | Checks, then writes the site to `out` |
| `bloody dev` | Serves the site on port 3000 and shows what is saved. It runs until it is stopped, so start it in the background |
| `bloody preview` | Serves what `build` wrote, in the same way |
| `bloody serve out` | Serves a built site in production, with search and an MCP server |
| `bloody hosting vercel` | Prints rules for a host: `vercel`, `cloudflare` or `netlify`. With `--mcp`, the function that is the site's MCP server there |
| `bloody dates` | Writes the day each page last changed to `bloody.dates`, for builds without the Git history. Commit it |
| `bloody schema` | Prints the JSON Schema of `bloody.json`: every setting, with what it does |
| `bloody eject` | Turns `bloody.json` into a program in Blood. There is no way back, so ask first |
| `bloody help` | Lists the commands and their options |

## A page

```md title="content/docs/install.md"
---
title: Install
description: Get Tidy onto your computer.
icon: download
---

Download the file for your system, then [write a page](./writing.md).

## On Linux

:::tip
Put it in a folder of your `PATH`.
:::
```

- `title` is the heading of the page. Headings in the text start at `##`.
- `description` is one sentence of its own for each page. Readers, search engines and other agents choose pages by it, so say what the page answers.
- Link to pages by their file, `./writing.md#code`. Links, pictures and headings are checked.
- A new page is in the sidebar when the `meta.json` beside it names it, or has `"..."` for the rest.
- Pages are Markdown and not MDX: no `import`, no `<Component>`, no `{expression}`. Components are called with colons.
- Pages can be AsciiDoc too, in files that end in `.adoc`. Write a page in the language that the pages beside it are in.

## Read more when you need it

- [references/pages.md](references/pages.md): all settings at the top of a page, `meta.json`, links, includes. For a new page or the sidebar.
- [references/components.md](references/components.md): every component with an example, and how a page in
  AsciiDoc calls it. Before you use one you do not know.
- [references/settings.md](references/settings.md): `bloody.json`: title, links, colors, layout, languages, publishing. For how the site looks
  or where it will be, for redirects, crawlers and link previews.

Everything else is in the docs. https://bloodydocs.com/llms.txt lists all pages, and each is Markdown at its address with `.md` at the end.

## What goes wrong often

- A page that is not in the sidebar: `meta.json` has a `pages` list without its name and without `"..."`. `check` has a note about it.
- `:::tabs` and other blocks need a line `:::` of their own at the end, also inside each other.
- Settings of a page that do not exist, such as `sidebar_position`, do nothing. The order is in `meta.json`.
- `origin` in `bloody.json` has to be the real address of the site. Without it there is no sitemap, no picture for link previews and no
  skill. Ask for it, and do not make one up.
