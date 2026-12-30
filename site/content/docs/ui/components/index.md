---
title: Components
searchTitle: UI components for docs pages - Bloody
description: Every component of the package, drawn as a page draws it. Each leads to its own page.
icon: grid
---

Write them [in Markdown](../../(guide)/writing/components.md), or call them from Blood. Every page here shows both, with the
settings, the keys, and how to restyle or replace the component.

## Text

:::showcase
::piece[Callout](./callout.md)
:::tip
Keep it to a sentence or two.
:::
:::warning
The port may be taken.
:::
::piece[Tabs](./tabs.md)
:::tabs
::tab[macOS]{icon=command}
Open a new terminal.
::tab[Linux]{icon=terminal}
Put it on your path.
:::
::piece[Steps](./steps.md)
:::steps
### Install it
Run the installer.
### Open it
Run `dev` and write.
:::
::piece[Accordion](./accordion.md)
:::accordion
::item[Does it need JavaScript?]{open}
No. Items open and close without it.
::item[Can I link to an item?]
Give it an id.
:::
::piece[Details](./details.md)
:::details[Why is the first build slower?]{open}
It fetches and compiles the packages.
:::
::piece[Banner](./banner.md)
:::banner{dithered}
**Version 2** is out.
:::
:::

## Code

:::showcase
::piece[Code block](./code-block.md)
```blood title="pages.blood" lineNumbers {2}
fn page_count(rows: u64) -> u64 {
    (rows + 24) / 25
}
```
::piece[Code tabs](./code-tabs.md)
```sh tab="npm"
npm install tidy
```

```sh tab="pnpm"
pnpm add tidy
```

```sh tab="bun"
bun add tidy
```
::piece[Field table](./fields.md)
:::fields[Site]{#index-site}
pub title: str
pub links: Vec<Link> = []
pub base_url: str = "/docs"
:::
::piece[File tree](./files.md)
:::files
docs/
  main.blood    Your site {highlight}
  content/docs/
    index.md
:::
:::

## Pictures and diagrams

:::showcase
::piece[Image zoom](./image.md)
![A red disc drawn in square pixels](/img/cell-dithered.png "Opens at full size")
::piece[Gallery](./gallery.md)
:::gallery{cols=3}
![A red disc with a smooth shadow](/img/cell-smooth.png "Smooth")

![The same disc in small square pixels](/img/cell-dithered.png "Fine")

![The same disc in large square pixels](/img/cell-coarse.png "Coarse")
:::
::piece[Comparison](./compare.md)
:::compare{slider}
::side[Smooth]
![A red disc with a smooth shadow](/img/cell-smooth.png)
::side[Dithered]
![The same disc drawn in square pixels](/img/cell-dithered.png)
:::
::piece[Mermaid diagrams](./mermaid.md)
```mermaid
flowchart LR
  a[Markdown] --> b{Valid?}
  b --> c[HTML]
```
:::

## Links

:::showcase
::piece[Cards](./cards.md)
:::cards{cols=2}
::card[Write]{icon=pencil}
Pages in Markdown.
::card[Publish]{icon=rocket}
Files on any host.
:::
::piece[Inline contents](./inline-contents.md)
::toc[On this page]{open depth=2}
::piece[GitHub card](./github.md)
::github[anomalyco/blood]{description="A systems language"}
::piece[Graph](./graph.md)
::graph[Pages]{height=160}
:::

## In a line of text

:::showcase
::piece[Badge](./badge.md){middle}
:badge[New]{tone=tip} :badge[Beta]{tone=warning} :badge[Removed]{tone=danger icon=x} :badge[v2.1]
::piece[Icons](./icon.md){middle}
:icon[search]{size=24} :icon[rocket]{size=24} :icon[layers]{size=24} :icon[terminal]{size=24} :icon[bug]{size=24} :icon[droplet]{size=24}
::piece[Keys](./kbd.md){middle}
:kbd[Mod+K] :kbd[Shift+?] :kbd[Esc]
::piece[Term](./term.md){middle}
A :term[draft]{def="A page that is not on the site yet."} is not published.
:::

## Your own

A component is a function from its settings to HTML, and
[yours](../../(guide)/customize/components.md) stand beside these.
