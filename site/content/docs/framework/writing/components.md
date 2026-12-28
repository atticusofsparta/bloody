---
title: Components
description: Callouts, tabs, cards, steps, file trees and more, called from Markdown by name.
---

A component is a named piece of a page that Markdown has no syntax of its own for: a callout,
a set of tabs, a file tree. A page calls one by name. Each is a Blood function, and
[you can add your own](../customize/components.md).

## Calling a component

The number of colons says where the component goes.

| You write | Where | Used for |
|---|---|---|
| `:::name` and, after the content, `:::` | Around a block of content | Callouts, tabs, steps |
| `::name` | On a line of its own | A component with no content, or a part of the block it is in |
| `:name[text]` | Inside a line of text | Badges, keys |

After the name a component takes up to three things, in this order:

```md
:::name[Label](address){key=value flag}
```

| Part | Holds |
|---|---|
| `[Label]` | The component's text, such as a title |
| `(address)` | Where it links to. A link to a `.md` file becomes that page's address |
| `{key=value flag}` | Settings. Quote a value that has spaces: `{title="Two words"}` |

Blocks nest, and every `:::name` needs its own closing `:::`.

A page that calls a component that does not exist, or never closes one, shows the problem
where it happens. `build` stops and names the file and the reason.

## Callouts

:::demo
:::tip[Keep it short]
A callout holds any Markdown, `code` and [links](./pages.md) included.
:::

> [!WARNING]
> This cannot be undone.
:::

The names are `note`, `tip`, `important`, `warning` and `danger`. The label is the title;
leave it out for the name's own. A GitHub-style alert, `> [!NOTE]`, gives the same result.

## Tabs

:::demo
:::tabs
::tab[Linux]
Install Clang with `apt install clang`.
::tab[macOS]
Install the Xcode Command Line Tools.
:::
:::

Tabs with the same label switch together across the page, and the choice is remembered.

## Steps

Wrap a run of `###` headings to number them.

:::demo
:::steps
### Install Blood

Run the installer.

### Create a project

Run `blood new`.
:::
:::

## Cards

:::demo
:::cards
::card[Pages](./pages.md)
How files become pages.
::card[Navigation](./navigation.md)
How folders become the sidebar.
:::
:::

A card with an address is a link. Without one it is a plain box.

## Details and accordions

:::demo
:::details[Why are closures second-class?]
The answer, hidden until asked for.
:::
:::

`{open}` starts it open. An accordion is a run of them:

:::demo
:::accordion{single}
::item[Does it need JavaScript?]
No. The sections open and close without it.
::item[Can two be open at once?]
Not with `{single}`. Leave it out and each section opens on its own.
:::
:::

## File trees

:::demo
:::files
my-docs/
  workspace.blood
  bloodydocs/           The library
  docs/
    main.blood        Your site
    content/docs/
      index.md
:::
:::

Indent a line to put it inside the folder above it. A name that ends in `/` is a folder. Text
after two or more spaces is a note beside the name.

## Struct fields

Paste the fields of a Blood struct, `///` comments included, and get a table of them.

:::demo
:::fields
/// The site's name.
pub title: str = "Docs"
/// Links shown at the foot of the sidebar.
pub links: Vec<Link> = []
:::
:::

The comments are Markdown. The Default column is left out when no field has a default.

## Badges and keys

:::demo
Search :badge[New]{tone=tip} opens with :kbd[Ctrl+K].
:::

A badge's `tone` is one of the callout names. Without one the badge is plain.

## Live views

`::ui[name]` runs one of the site's [live views](./live-views.md): a Blood `ui` program that
the reader can use.

## Where components work

Write `:::` and `::` lines at the start of a line, outside a code fence. A block is always at
the top level of the page: it cannot sit inside a list item or a quote. An inline component
can go anywhere text can, headings and table cells included.

Nothing is called inside a code fence or a code span. To write an inline component's syntax as plain text, put a
backslash before the colon: `\:badge[text]`.
