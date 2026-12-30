# Components

`:::name` opens a block, and a line with only `:::` closes it. `::name` is a line of its own, or starts a part of the block around it.
`:name[text]` stands in a line of text. After the name come `[Label]`, `(address)` and `{settings}`, in this order.

The names below are all there are, unless the site has some of its own. Use few of them: most of a good page is text, code and tables.

## Remarks

```md
:::note
Something good to know.
:::

:::warning[The port may be taken]
A title of its own stands in brackets.
:::
```

`:::note`, `:::tip`, `:::important`, `:::warning` and `:::danger`. These are other names for them: `:::info`, `:::success`, `:::warn`,
`:::caution`, `:::error`. `:::callout{tone=tip}` takes the tone as a setting. Alerts from GitHub, `> [!TIP]`, work too.

## Steps

```md
:::steps
### Write a page
Add a file.

### Look at it
Run `bloody dev`.
:::
```

## Tabs

```md
:::tabs{group=os}
::tab[macOS]{icon=command}
Open a new terminal.
::tab[Linux]{icon=terminal}
Put the file on your path.
:::
```

`group` switches all tabs of that name together. For code alone, give blocks that follow each other a `tab`:

````md
```sh tab="npm" tab-group="manager"
npm install tidy
```

```sh tab="pnpm" tab-group="manager"
pnpm add tidy
```
````

## Code

````md
```ts title="greet.ts" lineNumbers {2}
function greet(name: string) {
  return `Hello, ${name}`
}
```

```ts
const a = 1 // [!code --]
const a = 2 // [!code ++]
```
````

`{2}` or `{1,3-5}` marks lines. Comments at the end of a line do too: `[!code ++]`, `[!code --]`, `[!code highlight]`, `[!code focus]`.
Use the language `console` for commands with `$` before them and their output.

## Cards

```md
:::cards{cols=2}
::card[Writing pages](./writing.md){icon=pencil}
Markdown, code and components.
::card[A first guide](./guides/first.md){icon=rocket}
A page in a folder.
:::
```

For the way on from an overview. In the text, a link is enough.

## What most readers can skip

```md
:::details[Why is the first start slower?]
It reads every file once.
:::

:::accordion
::item[Does it need a network?]
No.
::item[Can I undo it?]{#undo}
Yes, with `tidy undo`.
:::
```

## Files and fields

```md
:::files
tidy/
  tidy.toml      Your rules {highlight}
  src/ {closed}
    main.py
:::

:::fields[Options]
/// By what to sort: `kind`, `date` or `name`.
--by: string = "kind"
/// How many files at once.
--jobs: number = 4
:::
```

A field is `name: type`, or `name: type = default`, with what it does in lines with `///` above it. For short explanations a table is better.

## Comparison and pictures

```md
:::compare
::side[Avoid]{tone=danger}
A page for every question.
::side[Prefer]{tone=tip}
A page for every task.
:::
```

`:::compare{slider}` lays two pictures over each other. `:::gallery{cols=3}` holds pictures as a grid. Each picture opens large on a click.

## Diagrams

````md
```mermaid title="From a file to a page"
flowchart LR
  md[Markdown] --> ok{Valid?}
  ok -->|yes| html[HTML]
```
````

Flowcharts, sequences, states, classes and entities. They are drawn when the site is built.

## In a line of text

```md
Press :kbd[Mod+K] to search :badge[New]{tone=tip}. Open the :icon[menu] menu.
A :term[draft]{def="A page that is not on the site yet."} is not published.
```

## The rest

```md
::toc[On this page]{open depth=2}

## Around the project

::github[anomalyco/blood]{description="A systems language"}

::graph[This site]{height=300}

:::banner[Release]{icon=rocket}
Version 2 is out.
:::
```

`::ui` runs a view written in Blood, and only in a site that is a program: https://bloodydocs.com/docs/writing/live-views.md

Each component has a page with all its settings: `https://bloodydocs.com/docs/ui/components/tabs.md`, and so on.

## In AsciiDoc

A page that ends in `.adoc` calls the same components. The name in brackets stands above a block: what is between two lines of `====`, or one
paragraph, list or listing. The label comes after the name, `link=` is the address, and a flag starts with `%`.

```asciidoc title="content/docs/sample.adoc"
= Sample

NOTE: Something good to know. So with `TIP`, `IMPORTANT`, `WARNING` and `CAUTION`.

[steps]
. Write a page
+
Add a file.
. Look at it

[tabs]
====
[tab,macOS]
One version.

[tab,Linux]
Another one, badge:[New,tone=tip] and with kbd:[Ctrl+K].
====

[cards]
====
[card,Writing pages,link=writing.md,icon=pencil]
A sentence about the page.
====

.What most can skip
[%collapsible]
====
It opens with a click.
====

github::anomalyco/blood[description="A systems language"]
```

What AsciiDoc has a way of its own to write is written that way. All of it: https://bloodydocs.com/docs/writing/asciidoc.md
