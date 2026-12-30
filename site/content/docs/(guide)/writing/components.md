---
title: Components
description: Call callouts, tabs, cards, diagrams and more from Markdown, by name.
icon: box
---

A component is a piece of a page that Markdown has no syntax of its own for: a callout, a set of tabs, a file
tree. A page calls one by name.

:::demo
:::tip[Try it]
Press :kbd[/] and search for a word on this page.
:::
:::

[The UI section](../../ui/index.md) shows all of them, with a page for each. You can also
[write your own](../customize/components.md). Pages in AsciiDoc call the same ones [in their way](./asciidoc.md#components).

## Call a component

The number of colons says where it goes.

| You write | Where | Used for |
|---|---|---|
| `:::name` and, after the content, `:::` | Around a block of content | Callouts, tabs, steps |
| `::name` | On a line of its own | A component with no content, or a part of the block it is in |
| `:name[text]` | Inside a line of text | Badges, keys, icons |

After the name a component takes up to three things, in this order:

```md
:::name[Label](address){key=value flag #id}
```

| Part | Holds |
|---|---|
| `[Label]` | The component's text, such as a title. It can have Markdown in it: `[Mind the **gap**]` |
| `(address)` | Where it links to. A link to the file of a page becomes that page's address |
| `{key=value flag}` | Settings. Quote a value that has spaces: `{title="Two words"}` |
| `{#id}` | A name that links can point to: `[see this](#id)` |

## All of them

| To | Write |
|---|---|
| Set a remark apart | [`:::note`, `:::tip`, `:::important`, `:::warning`, `:::danger`](../../ui/components/callout.md) |
| Show one of several versions | [`:::tabs`](../../ui/components/tabs.md), and [`tab` on code blocks](../../ui/components/code-tabs.md) |
| Number what is done in order | [`:::steps`](../../ui/components/steps.md) |
| Hide what most can skip | [`:::details`](../../ui/components/details.md), [`:::accordion`](../../ui/components/accordion.md) |
| Lead to other pages | [`:::cards`](../../ui/components/cards.md), [`::github`](../../ui/components/github.md), [`::graph`](../../ui/components/graph.md) |
| List what is on the page | [`::toc`](../../ui/components/inline-contents.md) |
| Explain a struct or a folder | [`:::fields`](../../ui/components/fields.md), [`:::files`](../../ui/components/files.md) |
| Show a difference | [`:::compare`](../../ui/components/compare.md) |
| Show pictures | [`![...](...)`](../../ui/components/image.md), [`:::gallery`](../../ui/components/gallery.md) |
| Draw a diagram | [A `mermaid` code block](../../ui/components/mermaid.md) |
| Run a view | [`::ui`](./live-views.md) |
| Announce something | [`:::banner`](../../ui/components/banner.md) |
| Mark a word in a line | [`:badge`](../../ui/components/badge.md), [`:kbd`](../../ui/components/kbd.md), [`:icon`](../../ui/components/icon.md), [`:term`](../../ui/components/term.md) |

## Parts and nesting

A line with two colons starts a part of the block around it, which lasts until the next one. A part holds any Markdown,
and other blocks. Every `:::name` needs a closing `:::` of its own.

:::demo
:::tabs
::tab[With a callout]
:::note
Two blocks were opened, so two are closed.
:::
::tab[With steps]
:::steps
### One
### Two
:::
:::
:::

## Where components work

`:::` and `::` start a line. In a list item, indent them as far as its text, and the component is part of the item. In a
quote, put `>` before them.

:::demo
1. Install Tidy.

   :::tip[On a **server**]
   Leave out the window with `--headless`.
   :::

2. Run it.
:::

An inline component can go anywhere text can: into headings, table cells and the `[Label]` of a block. The `title` and
the `description` at the top of a page are plain text: [variables](./includes.md#variables) work in them, and any other component there
stops the build.

Nothing is called inside a code fence or a code span. To write an inline component's syntax as plain text, put a
backslash before the colon: `\:badge[text]`.

## Mistakes

A name that no component has, a setting it does not take, a block that is never closed: each is shown on the page where it
happens, and says how to fix it. `build` stops, and names the file, the line and the reason.

```console
$ bloody build
bloody: content/docs/index.md:7: This site has no component `calout`; did you mean `callout`?
```
