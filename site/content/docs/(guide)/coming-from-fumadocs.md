---
title: Coming from Fumadocs
description: What each part of Fumadocs is called here, how to move your pages over, and what there is not.
icon: arrow-right
---

[Fumadocs](https://fumadocs.dev) is a docs framework for React. Bloody is the same idea built on Blood: a headless core, and a docs UI you
can take or replace. It follows the conventions of Fumadocs for files, `meta.json` and most of what authors write, so a folder of pages
moves over with few changes. It shares no code with it, and the two projects are not connected. [Bloody next to Fumadocs](/alternatives/fumadocs) says when to
choose which.

The difference is underneath. There is no Node, no React and no bundler. One program reads
Markdown and writes HTML files, and pages cannot run code.

## What is called what

| Fumadocs | Bloody |
|---|---|
| `fumadocs-core` | [`bloody`](../headless/index.md) |
| `fumadocs-ui` | [`bloody.ui`](../ui/index.md) |
| `fumadocs-mdx` | Part of the core: [the content source](../headless/source.md) |
| `fumadocs-openapi` | [`bloody.openapi`](./openapi/index.md) |
| `create-fumadocs-app` | [`bloody new`](./reference/cli.md#new) |
| `defineDocs`, `loader()` | `Site.content` and `Site.base_url`, read by [`site.load()`](../headless/commands.md) |
| `page.mdx` | [`page.md`](./writing/pages.md) |
| Frontmatter `full: true` | `full: true` |
| `meta.json`, with `...`, `z...a`, `!item`, `...folder` and `---Label---` | [The same](./writing/navigation.md) |
| `"root": true`, `"root": "version"` | The same |
| `(group)` folders | The same |
| `<Callout type="warn">` | [`:::warning`](../ui/components/callout.md), or `> [!WARNING]` |
| `<Cards>`, `<Card>` | [`:::cards`, `::card`](../ui/components/cards.md) |
| `<Tabs>`, `<Tab>` | [`:::tabs`, `::tab`](../ui/components/tabs.md) |
| `<Steps>`, `[step]` headings | [`:::steps`](../ui/components/steps.md), and `[step]` too |
| `<Accordions>`, `<Accordion>` | [`:::accordion`, `::item`](../ui/components/accordion.md) |
| `<Files>`, `<Folder>`, `<File>` | [`:::files`](../ui/components/files.md), as an indented list |
| `<TypeTable>` | [`:::fields`](../ui/components/fields.md) |
| `<AutoTypeTable>` | [`::type`](./blood-code.md#a-type-on-any-page), for Blood types |
| `<InlineTOC>` | [`::toc`](../ui/components/inline-contents.md) |
| `<ImageZoom>` | [Any picture](../ui/components/image.md) |
| `<GraphView>` | [`::graph`](../ui/components/graph.md) |
| `<GithubInfo>` | [`::github`](../ui/components/github.md) |
| `<Banner>` | [`Site.banner`](./reference/site.md) for the whole site, or [`:::banner`](../ui/components/banner.md) |
| `<include>` | [`::include`](./writing/includes.md) |
| `<Show>`, `{props.name}` | [`:::show`, `:var`](./writing/includes.md#variables) |
| `npm` and `package-install` code blocks | [The same](./writing/code.md#package-managers), and [`add`](./writing/code.md#adding-a-blood-package) for Blood packages |
| `[!code highlight]`, `title=`, `tab=`, `lineNumbers` | [The same](./writing/code.md) |
| `remark-math` and KaTeX | [`Site.math`](./writing/markdown.md#math), without a stylesheet or a script |
| Footnotes, bare addresses as links | The same |
| `defineI18n`, translations | [`Site.locales`](./writing/languages.md) |
| Language packs, such as `@fumadocs/language` | [`Locale.of("de")`](./writing/languages.md), for 8 languages besides English |
| Color themes, such as `ocean.css` | [`palette` and `neutral`](../ui/theme/options.md) in the theme's options |
| `openGraph` images in a page's metadata | [`image`](./deploy.md#link-previews) in its frontmatter |
| RSS routes | [`Site.feeds`](./writing/feeds.md) |
| Orama search | [Built in](./writing/search.md) |
| The feedback component | [`Site.feedback`](./writing/pages.md#ask-for-feedback) |
| `llms.txt` routes | [Always written](./language-models.md) |
| `DocsLayout`, `NotebookLayout` | [`layout: .Window`, `layout: .Notebook`](../ui/theme/options.md#layout) |
| The Glass and Flux layouts | The nearest are `layout: .Floating` and `layout: .Dock` |
| `tabs` of a layout | [`Site.tabs`](./writing/navigation.md#sections-that-are-not-folders), or root folders |
| Slots of a layout | [`header`, `sidebar_top`, `article_end` and five more](../ui/theme/options.md), functions in the theme's options |
| Components of a layout, such as the sidebar | [Functions](/docs/api/ui-layouts), such as `bloody.ui.page_tree` |
| `HomeLayout` | [A route](./customize/pages.md) |
| MDX components | [Components written in Blood](./customize/components.md) |
| `--color-fd-*` properties | [`--bd-*` properties](../ui/theme/index.md#your-own-css) |

## Migrate a site

:::steps
### Start a new site

Do the [quick start](./quick-start.md), and delete the pages it made.

### Copy the content

Copy `content/docs`, and rename each `.mdx` file to `.md`. The `meta.json` files stay as they are. A `meta.ts` has to become a
`meta.json`.

### Change the components

Remove the `import` and `export` lines. Then rewrite each JSX element as in the table:

```mdx title="Before"
<Callout type="warn" title="Careful">
  This moves files.
</Callout>
```

```md title="After"
:::warning[Careful]
This moves files.
:::
```

### Check it

```sh
blood run -- check
```

It names each file with a component or an icon it does not know, or a link that leads nowhere, and notes each `.mdx` file that is
still there, since those are not read. It also names each line where JSX, an `import` or an `export` is left, with what to write in its place.
:::

## What there is not

Some of these are missing for now. Others do not fit a site that is only files.

| In Fumadocs | Here |
|---|---|
| React components, JavaScript expressions and imports in pages | No. A component is a Blood function that answers HTML, and [a live view](./writing/live-views.md) is Blood that runs in the page |
| Next.js, Astro, TanStack Start and other frameworks around it | No. The site is a program of its own |
| Pages rendered on a server, or shown only to some readers | No. Every page is a file |
| Search by Algolia, Orama Cloud and others | No, only the built-in search |
| Another key for search | No |
| Ask AI | No. A menu opens the page in Claude or ChatGPT, and [agents read the docs](./language-models.md) as Markdown or over MCP |
| Collections with schemas of their own | No. There is one content folder, and [a blog](./writing/feeds.md) is a folder in it. Unknown keys in frontmatter are kept in `page.extra` as text |
| Sending readers to the language of their browser | No. The site opens in its first language, and a menu changes it |
| Pages made for each value of a parameter, `[name]` folders | No. `:var` has one value for the whole site |
| Type hovers in code (Twoslash) | No |
| All kinds of Mermaid diagram | [Five](../ui/components/mermaid.md): flowcharts, sequences, states, classes and entities |
| Every language and color theme of Shiki | [Some 35 languages](./writing/code.md#languages), in the colors of the site |
| Resized and converted pictures | No. Pictures are copied as they are |
| Pictures for link previews drawn from the title | No. A page or the site names a picture you made |
| The Spacious layout | No |
| Installing one component's source with a command | No. [A copy of the packages](./site-in-blood.md#change-the-framework-itself) has all of them, and [each component's page](../ui/components/index.md) says how to put your own in its place |
| Export as an e-book | No |

## What there is besides

- One program does everything. A site of a few hundred pages is built in less than a second.
- `check` finds broken links to pages, headings and files, and typos in settings, before anything is published.
- `console` code blocks, comparisons, and API pages for Blood code.
- Pages work without JavaScript: the sidebar, tabs, accordions and links.
