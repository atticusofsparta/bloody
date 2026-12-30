---
title: Move to Bloody
searchTitle: Migrate docs from Docusaurus, Mintlify and more - Bloody
description: Bring docs from Docusaurus, Mintlify, Fumadocs, Nextra, Starlight, VitePress, MkDocs or GitBook over with one command, and finish the rest by hand.
short: Move your docs
icon: import
keywords: [migrate, migration, convert, import, switch]
---

`bloody migrate` reads the docs that you wrote for another tool and writes them as a Bloody site into a new folder. It changes nothing in the old
one, so you can try it, look, and throw the result away.

To try it on one page first, or without installing anything, use [the same in your browser](/tools/migrate).

## Move a site

:::steps
### Run it

Give it the folder of the project, the one with the settings in it:

```console
$ bloody migrate my-docs
bloody: moved 42 pages from Docusaurus to my-docs-bloody. 3 places need a look.
MIGRATION.md there lists what is left to do, and what is different now. To see the site:

  cd my-docs-bloody
  bloody check
  bloody dev
```

It finds out by itself which tool the docs were written for. When it is wrong, say so with `--from`. The [command line](./reference/cli.md#migrate) has all options.

### Read what is left

`MIGRATION.md` in the new folder names every place that needs you, with the file and the line, there and here. In the page, what could not be moved
stands in a warning with its old code, where you cannot miss it:

````md
:::warning[Not moved: `<PriceTable>`]
```jsx
<PriceTable plan="team" />
```
:::
````

When a component had text in it, the text stays in the page, between two comments that say what stood around it. Put something of yours in the place, and
delete the mark.

### Check it

```console
$ cd my-docs-bloody
$ bloody check
```

`check` finds each link that leads nowhere, and each picture that is missing. A site is only [built](./deploy.md) when it finds nothing.

### Look at it

`bloody dev` shows the site. Compare a few pages with the old ones: the longest, the one with the most components, and the home page.
:::

## What it does

**Pages** become Markdown files with the same names. Callouts, tabs, steps, cards, accordions, file trees, tables of types, badges, groups of code
and pictures with captions become [components](../ui/components/index.md). Titles of code blocks, highlighted lines, diffs, focus and line numbers become
[what they are called here](./writing/code.md). Text that was included from other files stays in files of its own, included with
[`::include`](./writing/includes.md), and code from a file of the project is copied into the page.

**The sidebar** becomes folders, and a [`meta.json`](./writing/navigation.md) in each where the order or a name has to be said. Where a tool had several sidebars or
tabs, each is a folder with `"root": true`.

**Settings** go into [`bloody.json`](./reference/settings.md): the title, the description, the address, the logo, the color, the links of the header, the
repository, the languages. Settings that are written in JavaScript are read and not run. So a value that some code works out is not known, and
`MIGRATION.md` names it.

**Addresses** stay. Headings keep the ids that they had, too, so links to a part of a page still lead there. Where an address had to change, such as one that ended in `.html`, it is in
[`redirects`](./seo.md#redirects), next to the redirects that you had.

**Pictures and other files** are copied to where they have the same address. Files among the pages that no page uses are listed in `MIGRATION.md`.

## What it leaves to you

- **Components of your own**, and those of packages. When you need one on many pages, [write it in Blood](./customize/components.md).
- **Code that ran in pages**: expressions, exports that are more than a plain value, `{{ }}` in Vue. A page is only text here.
- **Pages that were programs**, such as a home page in React. Make them [in Blood](./customize/pages.md), or write them again in Markdown.
- **Styles** that were written for the old tool. The color is taken over. The setting [`style`](./reference/settings.md) takes a stylesheet of your own.
- **Services**: search by Algolia, analytics, chats. [Search](./writing/search.md) is built in. The code of the others goes into the setting `head`, as HTML.

## From Docusaurus

It reads `docusaurus.config.js` or `.ts`, the sidebars, `_category_.json`, `versions.json`, `i18n` and the blog.

- Admonitions keep their kind and their title. `// highlight-next-line` and its relatives become `[!code highlight]`.
- Tabs with a `groupId` still switch together, on all pages.
- Pages of docs plugins that you added are parts of the site, each with its sidebar.
- **Versions** are folders with `"root": "version"`, which readers choose above the sidebar. Their addresses are the same as before.
- **Translations** go beside the pages of the first language, in a folder with the name of the language. The words of the theme are Bloody's own, in [8 languages besides English](./writing/languages.md).
- **The blog** becomes a part of the site with the newest posts first, and with `date` in each, which [a feed](./writing/feeds.md) needs. There is no page that shows whole posts one under the other, and none for tags and authors.
- A page that only listed the pages of a category (`generated-index`) is gone, and its address leads to the first of them.
- Code blocks that run in the page (`live`) are plain code, and `src/pages` in React is listed in `MIGRATION.md`.

## From Mintlify

It reads `docs.json`, with the files that a `$ref` in it names, or `mint.json`.

- Tabs, anchors, dropdowns, products and versions of the navigation become parts of the site, and groups become headings or folders of the sidebar.
- `<ParamField>` and `<ResponseField>` become [`:::fields`](../ui/components/fields.md), with the fields in an `<Expandable>` under theirs.
- `<Snippet>` and pages of `snippets/` become `::include`. A snippet that is a component in React is marked.
- **API pages** come from the setting [`openapi`](./openapi/index.md), which makes one for each request in the same file. A page of yours that stands for a request, with `openapi: "GET /users"` at its top, keeps its text and is listed.
- There is no web editor and no AI chat, which are services. Any page can be [opened in Claude or ChatGPT](./language-models.md), and `"serve": { "online": true }` with `bloody hosting HOST --mcp` gives the site [an MCP server](./language-models.md#mcp).

## From Fumadocs

Bloody follows Fumadocs in its folders and in `meta.json`, so those hardly change. [Coming from Fumadocs](./coming-from-fumadocs.md) has the names of all parts, there and here.

- It reads `source.config.ts`, `lib/source.ts` and the options that the layouts share, for the folders, the addresses and the header.
- `<TypeTable>` becomes `:::fields`. An `<AutoTypeTable>` reads TypeScript, so it is marked.
- API pages that `fumadocs-openapi` wrote come along as files. The setting [`openapi`](./openapi/index.md) makes them from the description of the API, and then they can go.
- A second collection, such as a blog, is a folder of its own.

## From Nextra

It reads `_meta` in all its forms, in every folder or in one `_meta.global`, and what the theme is given in `theme.config` or in the layout.

- Separators, links and menus in `_meta` go into `meta.json`, and hidden pages stay hidden there.
- Pages of the type `page` become parts of the site, which the header names.
- What a page exports, such as `export const version = '2.4'`, is written where the page uses it.
- A theme that was given components, for a logo or a footer, has to be told in words: `title`, `logo` and `footer`.

## From Starlight

It reads what `astro.config.mjs` gives to `starlight()`, and pages in Markdown, MDX and Markdoc.

- Groups with `autogenerate` are folders whose pages come in the order of their files. `sidebar.order` in a page counts, and so do its `label` and `badge`.
- Asides, `<Tabs syncKey>`, `<CardGrid>`, `<LinkCard>`, `<FileTree>`, `<Steps>` and `<LinkButton>` have counterparts. The hero of a home page becomes a line of text with links.
- Icons that Starlight takes from its own set get the nearest one here, and those without one are listed.
- Titles, marked lines, `ins` and `del` of Expressive Code are kept. Its frames and collapsed lines are not.

## From VitePress

It reads `.vitepress/config`, with the files that it imports.

- Several sidebars, one for each part of the addresses, become parts of the site.
- `::: code-group`, `[!code focus]`, `<<< @/snippet.js` and `<!--@include: ./part.md-->` are translated. `rewrites` with patterns are followed.
- Without `cleanUrls`, addresses ended in `.html`. Each of them leads to the new one.
- Components and `{{ }}` of Vue are marked. The home page's hero becomes text with links, and its features become [cards](../ui/components/cards.md).

## From MkDocs and Material [#from-mkdocs-and-material]

It reads `mkdocs.yml`, and `.pages` files of `awesome-pages`.

- `!!!` and `???` become callouts and details, `===` tabs, and grids become cards. `++ctrl+k++` is a key, and `:material-check:` the nearest [icon](../ui/components/icon.md).
- The numbers of annotations stay in the code, and the list that explains them stands under it.
- Snippets with `--8<--` become `::include`.
- `mkdocstrings` and macros run Python, so their places are marked. For words that change, there are [`vars`](./writing/includes.md#variables).
- Versions by `mike` are branches of a repository and not in the folder. Here a version is a folder.
- With `use_directory_urls: false`, the old addresses with `.html` lead to the new ones.

## From GitBook

It needs the files. Turn on [Git Sync](https://gitbook.com/docs/getting-started/git-sync), and take the repository.

- `SUMMARY.md` gives the order, and its headings are headings in the sidebar. Folders with a `SUMMARY.md` each become parts of the site.
- Hints, tabs, steppers, expandable parts, `content-ref`, embedded pages, files and tables that are shown as cards have counterparts.
- `.gitbook/assets` is copied, and `.gitbook.yaml` read for its redirects.
- Blocks that a service of GitBook fills are marked.

Books of mdBook, with `book.toml` and the same kind of `SUMMARY.md`, are read as well.

## From anything else

Any folder of Markdown works. Pages come in the order of their names, titles from the first heading or the name of the file, and `> [!NOTE]` is a callout already.

Pages in AsciiDoc are copied as they are, since [Bloody reads them](./writing/asciidoc.md). Books made with Antora are not moved: its `nav.adoc` and names with a module stay to be written anew. A program such as [Pandoc](https://pandoc.org) turns reStructuredText and others into Markdown first.

## Put it in place of the old site

1. Set `origin` in `bloody.json` to the address of your docs, if it is not there yet.
2. Publish the new site at [an address of its own](./deploy.md) with `bloody build --noindex`, so search engines do not list it twice.
3. Try the addresses that people use most, from your statistics or from Google's Search Console.
4. Build it without `--noindex`, and lead the domain to it.

Delete `MIGRATION.md` when nothing in it is left to do.
