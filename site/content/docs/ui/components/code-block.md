---
title: Code block
description: Highlighted code with a title, line numbers, marks, and a button that copies it.
---

:::demo
```blood title="pages.blood" lineNumbers {2}
fn page_count(rows: u64) -> u64 {
    (rows + 24) / 25
}
```
::blood
```blood deps=bloodydocs
let out = std.bytes.Bytes.new()
bloodydocs.highlight.push_code(mut out, bloodydocs.highlight.Code {
    text: "fn page_count(rows: u64) -> u64 {\n    (rows + 24) / 25\n}",
    lang: "blood",
    title: "pages.blood",
    numbered: true,
    marked: [bloodydocs.highlight.LineRange { first: 2, last: 2 }],
})
```
:::

Colors are worked out when the site is built. The page holds finished HTML, and the browser downloads no
highlighter.

## In a page

A code block is a Markdown fence. Its settings follow the language.

### Changes

Marks inside the code say what a line is. They are not shown, and a removed line is left out of what is copied.

:::demo
```blood
fn page_count(rows: u64) -> u64 {
    rows / 25 // [!code --]
    (rows + 24) / 25 // [!code ++]
}
```
:::

### Focus, words and mistakes

:::demo
```blood
// [!code word:rows]
fn half(rows: u64) -> u64 {
    rows / 2 // [!code focus]
}
```

```blood fails=unbound_name
let names = ["Ada", "Grace"]
let first = names[0] // [!code warning]
let last = name[1] // [!code error]
```
:::

### Terminal sessions

In a `console` block, lines that start with `$ ` are commands and the others are what they print. Each command has a copy
button of its own.

:::demo
```console
$ tidy sort ~/Downloads
moved 48 files into 6 folders
$ tidy undo
moved 48 files back
```
:::

## Settings

| Setting | What it does |
|---|---|
| `title="pages.blood"` | A bar with a name and the icon of the language |
| `icon=terminal` | Another [icon](./icon.md) in the bar |
| `lineNumbers` | Numbers the lines. `lineNumbers=40` starts at 40 |
| `{1,3-5}` | Marks lines 1, 3, 4 and 5 |
| `noCopy` | Leaves out the copy button |
| `tab="Linux"` `tab-group="os"` | Makes [tabs](./code-tabs.md) of blocks that follow each other |

From Blood, the same settings are fields:

::type[bloodydocs.highlight.Code]

## Keyboard and screen readers

A block that is wider than the page can be focused with :kbd[Tab] and scrolled with the arrow keys. The copy button is next, called
Copy code, and says Copied when it has. It shows when the pointer is over the block or it has the focus, and always on
touch screens. Line numbers are not read and not copied.

## Restyle it

:::restyle{#code-block}
```css
.bd-code { --bd-tk-k: var(--bd-ink); --bd-tk-s: var(--bd-tip); }
.tk-k { font-weight: 700; }
.bd-hl { background: var(--bd-accent-soft); }
```
::result
```blood {2}
fn greet(name: str) -> str {
    "Hello, $name"
}
```
:::

| Class | What it is |
|---|---|
| `.bd-code` | The block |
| `.bd-code-title` | The bar with the name |
| `.bd-line` | A line |
| `.bd-hl` | A marked line |
| `.bd-add` | An added line |
| `.bd-del` | A removed one |
| `.bd-focus` | One the others stand back for |
| `.bd-warn` | A warning |
| `.bd-err` | A mistake |
| `.bd-word` | A marked word |
| `.bd-copy` | The button |
| `.bd-console` | A session |
| `.bd-cmd` | A command in it |
| `.bd-out` | What it printed |

The colors of the code are tokens. The words they color have a class of the same name, such as
`.tk-k`:

| Token | Colors |
|---|---|
| `--bd-tk-k` | Keywords |
| `--bd-tk-s` | Strings |
| `--bd-tk-n` | Numbers |
| `--bd-tk-t` | Types |
| `--bd-tk-f` | Functions |
| `--bd-tk-c` | Comments |

## Replace it

The framework writes code blocks itself, so there is no component to replace. A component with `fence: true` takes over
one language, and is given the code in `p.source`. [Mermaid](./mermaid.md) is one:

::replace[mermaid]
