---
title: Markdown
description: The Markdown a page is written in, and the small additions for headings, pictures and code in a sentence.
icon: pencil
---

Pages are the Markdown you know from GitHub: headings, lists, links, tables, task lists, quotes and struck text.

:::demo
Some *slanted* and **strong** text, `code`, and ~~a mistake~~.

- [x] Write the page
- [ ] Publish it

| Command | What it does | Time |
|---|---|--:|
| `sort` | Sorts a folder | 40 ms |
| `undo` | Puts it back | 12 ms |

> A quote, from someone.
:::

Four things of GitHub's differ:

- An address in running text is a link when it is written as `<https://example.com>`. A bare one is plain text.
- There are no footnotes. A [term](../../ui/components/term.md) explains a word where it stands.
- There is no typesetting of math.
- HTML is passed through as you wrote it. Markdown inside an HTML block needs a blank line before and after it.

For what Markdown has no way to write, there are [components](./components.md). Code has [a page of its
own](./code.md).

## Headings

Every heading can be linked to: its address is its text in lower case with hyphens, as on GitHub. Two headings
that read the same get different ones, `#a-heading` and `#a-heading-1`. The headings from `##` to
`####` make the list beside the page, its table of contents.

A few words in brackets, at the end of the line, change that:

| You write | What it does |
|---|---|
| `## Install [#setup]` | The heading's address is `#setup`, and stays so when you reword it |
| `## Notes [!toc]` | It is left out of the list beside the page |
| `## Overview [toc]` | It is in that list, and not on the page |
| `### Unpack it [step]` | It is numbered, with the `[step]` headings of the same level after it |

They can be combined: `### Unpack it [step] [#unpack]`.

:::demo
#### Download the archive [step] [!toc]

It is 4 MB.

#### Unpack it [step] [!toc]

Any folder will do.
:::

[`:::steps`](../../ui/components/steps.md) numbers a run of headings without marking each one.

## Links

[Links](./pages.md#links) between pages are written as files: `[Pages](./pages.md)`. A link to another site opens
in a new tab.

## Pictures

```md
![The main window](./window.png)
```

The words in brackets describe the picture for those who cannot see it. The build reads the size of a picture
that is on your disk, so the text does not jump when it arrives. Pictures below the first screen load when
the reader comes near.

An image is as wide as its file, or as the text when that is narrower. To set its size, put `width` in braces after it. A
picture with a title, alone on its line, becomes a figure with a caption.

:::demo
![A red disc drawn in square pixels](/img/cell-dithered.png "A disc in two colors"){width=240}
:::

| Setting | What it does |
|---|---|
| `width=480` | How wide it is, in pixels. `height` works too, and one of them is enough |
| `zoom=off` | A click does not enlarge it |
| `.name` `#id` | A class and an id, for your own style and for links |

[Galleries](../../ui/components/gallery.md) and [comparisons](../../ui/components/compare.md) are components.

## Code in a sentence

Backticks set `code` apart. Name its language at the end, between `{:` and `}`, and it gets that language's colors:

:::demo
Bind a name with `let count: u64 = 1{:blood}`, or in the shell with `COUNT=1{:sh}`.
:::

## Plain text where a component would be

A colon, a word and a bracket call a component. Put a backslash before the colon to write one as text:
`\:badge[text]`. Inside code nothing is called.
