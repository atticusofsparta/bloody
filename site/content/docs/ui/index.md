---
title: Overview
description: The layouts and components that draw a Bloodydocs site. Use them as they are, change them, or take only one.
---

The UI is a layer of its own over the [headless core](../headless/index.md), in two packages.
`bloodydocs.theme` draws the page around the text: layouts, sidebar, search, contents.
`bloodydocs.components` draws what stands in the text. Both answer plain HTML, and one stylesheet of
[tokens](./theme/tokens.md) colors them.

## Layouts

A page of documentation, a notebook and a home page. [Each part of them](./layouts/index.md#the-parts) is a function you can call
or replace.

:::frame[Docs layout]{site=window page="/docs/guide/install" height=480}
:::

[See the layouts](./layouts/index.md)

## Components

Callouts, tabs, cards, code, diagrams and more, for [Markdown](../(guide)/writing/components.md) and for Blood.

:::showcase
::piece[Callout](./components/callout.md)
:::tip
Keep it to a sentence or two.
:::
:::warning
The port may be taken.
:::
::piece[Tabs](./components/tabs.md)
:::tabs
::tab[macOS]{icon=command}
Open a new terminal.
::tab[Linux]{icon=terminal}
Put it on your path.
:::
::piece[File tree](./components/files.md)
:::files
docs/
  main.blood    Your site {highlight}
  content/docs/
    index.md
:::
::piece[Accordion](./components/accordion.md)
:::accordion
::item[Does it need JavaScript?]{open}
No. Items open and close without it.
::item[Can I link to an item?]
Give it an id.
:::
:::

[See all components](./components/index.md)

## Make it yours

| You want | Do this |
|---|---|
| Other colors, corners or typefaces | [Set an option or a token](./theme/index.md) |
| One component to look different | Write CSS for its classes, which each page lists |
| One component to be different | Put a function of yours under its name, as each page shows |
| One component without the rest | [Use it alone](./standalone.md) |
| None of it | [Start from the headless core](../headless/index.md) |
