---
title: UI
description: The layouts and components that draw a Bloodydocs site. Use them as they are, change them, or take only one.
---

The UI is a layer of its own over the [headless core](../headless/index.md), in two packages.
`bloodydocs.theme` draws the page around the text: layouts, sidebar, search, contents.
`bloodydocs.components` draws what stands in the text. Both answer plain HTML, and one stylesheet of
[tokens](./theme/tokens.md) colors them.

## Components

Write them [in Markdown](../(guide)/writing/components.md), or call them from Blood. Every page shows both.

:::showcase
::piece[Accordion](./components/accordion.md)
:::accordion
::item[Does it need JavaScript?]{open}
No. Items open and close without it.
::item[Can I link to an item?]
Give it an id.
:::
::piece[Badge](./components/badge.md){middle}
:badge[New]{tone=tip} :badge[Beta]{tone=warning} :badge[Removed]{tone=danger icon=x} :badge[v2.1]
::piece[Banner](./components/banner.md)
:::banner{dithered}
**Version 2** is out.
:::
::piece[Callout](./components/callout.md)
:::tip
Keep it to a sentence or two.
:::
:::warning
The port may be taken.
:::
::piece[Cards](./components/cards.md)
:::cards{cols=2}
::card[Write]{icon=pencil}
Pages in Markdown.
::card[Publish]{icon=rocket}
Files on any host.
:::
::piece[Code block](./components/code-block.md)
```blood title="pages.blood" lineNumbers {2}
fn page_count(rows: u64) -> u64 {
    (rows + 24) / 25
}
```
::piece[Code tabs](./components/code-tabs.md)
```sh tab="npm"
npm install tidy
```

```sh tab="pnpm"
pnpm add tidy
```

```sh tab="bun"
bun add tidy
```
::piece[Comparison](./components/compare.md)
:::compare{slider}
::side[Smooth]
![A red disc with a smooth shadow](/img/cell-smooth.png)
::side[Dithered]
![The same disc drawn in square pixels](/img/cell-dithered.png)
:::
::piece[Details](./components/details.md)
:::details[Why is the first build slower?]{open}
It fetches and compiles the packages.
:::
::piece[Field table](./components/fields.md)
:::fields[Site]{#overview-site}
pub title: str
pub links: Vec<Link> = []
pub base_url: str = "/docs"
:::
::piece[File tree](./components/files.md)
:::files
docs/
  main.blood    Your site {highlight}
  content/docs/
    index.md
:::
::piece[Gallery](./components/gallery.md)
:::gallery{cols=3}
![A red disc with a smooth shadow](/img/cell-smooth.png "Smooth")

![The same disc in small square pixels](/img/cell-dithered.png "Fine")

![The same disc in large square pixels](/img/cell-coarse.png "Coarse")
:::
::piece[GitHub card](./components/github.md)
::github[anomalyco/blood]{description="A systems language"}
::piece[Graph](./components/graph.md)
::graph[Pages]{height=160}
::piece[Icons](./components/icon.md){middle}
:icon[search]{size=24} :icon[rocket]{size=24} :icon[layers]{size=24} :icon[terminal]{size=24} :icon[bug]{size=24} :icon[droplet]{size=24}
::piece[Image zoom](./components/image.md)
![A red disc drawn in square pixels](/img/cell-dithered.png "Opens at full size")
::piece[Inline contents](./components/inline-contents.md)
::toc[On this page]{open depth=2}
::piece[Keys](./components/kbd.md){middle}
:kbd[Mod+K] :kbd[Shift+?] :kbd[Esc]
::piece[Mermaid diagrams](./components/mermaid.md)
```mermaid
flowchart LR
  a[Markdown] --> b{Valid?}
  b --> c[HTML]
```
::piece[Steps](./components/steps.md)
:::steps
### Install it
Run the installer.
### Open it
Run `dev` and write.
:::
::piece[Tabs](./components/tabs.md)
:::tabs
::tab[macOS]{icon=command}
Open a new terminal.
::tab[Linux]{icon=terminal}
Put it on your path.
:::
::piece[Term](./components/term.md){middle}
A :term[draft]{def="A page that build leaves out."} is not published.
:::

## Layouts

A page of documentation, a notebook, or a home page, and each part of them as a function of its own.

:::cards
::card[Layouts](./layouts/index.md){icon=columns}
The whole page, in two arrangements, and how to write a third.
::card[Theme](./theme/index.md){icon=sliders}
Presets, colors, typefaces and corners.
:::

## Make it yours

| You want | Do this |
|---|---|
| Other colors, corners or typefaces | [Set an option or a token](./theme/index.md) |
| One component to look different | Write CSS for its classes, which each page lists |
| One component to be different | Put a function of yours under its name, as each page shows |
| One component without the rest | [Use it alone](./standalone.md) |
| None of it | [Start from the headless core](../headless/index.md) |
