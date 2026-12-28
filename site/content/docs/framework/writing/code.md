---
title: Code blocks
description: Titles, line numbers, marked lines, changes, tabs and terminal sessions.
icon: code
---

Put code between lines of three backticks, and name its language after the first. What follows the language
says how the block is shown.

:::demo
```blood title="main.blood"
fn page_count(rows: u64) -> u64 {
    (rows + 24) / 25
}
```
:::

A button copies the code: without line numbers, without the marks below, and without lines that a change removes.

## Settings

| You write | What it does |
|---|---|
| `title="main.blood"` | A bar with a name. It has the icon of the language |
| `icon=terminal` | Another [icon](./components.md#icons) in that bar |
| `lineNumbers` | Numbers the lines. `lineNumbers=40` starts at 40 |
| `{1,3-5}` | Marks lines 1, 3, 4 and 5 |
| `noCopy` | Leaves out the copy button |
| `tab="macOS"` | Makes [tabs](#tabs) of blocks that follow each other |
| `tab-group="os"` | Switches these tabs with others of the same name |

:::demo
```blood lineNumbers=12 {3}
let total: u64 = 0
for cents in [250u64, 990] {
    total += cents
}
```
:::

## Marks inside the code

A comment with `[!code ...]` says something about its line. The comment is not shown, and it can be written in the
way of any language: `//`, `#`, `--`, `;`, `/* */` or `<!-- -->`.

| Comment | What it does |
|---|---|
| `[\!code highlight]` | Marks the line |
| `[\!code ++]` and `[\!code --]` | An added and a removed line |
| `[\!code focus]` | Dims the other lines until the pointer is over the block |
| `[\!code error]` and `[\!code warning]` | A line that is wrong, and one to be careful with |
| `[\!code word:rows]` | Marks a word wherever it is. `[\!code word:rows:2]` marks it in two lines |

Written after code, a mark is about that line. Alone on a line, it is about the next one, and its line is gone. A
number says how many lines: `[\!code highlight:3]`.

:::demo
```blood
fn page_count(rows: u64) -> u64 {
    rows / 25 // [!code --]
    (rows + 24) / 25 // [!code ++]
}
```

```blood
// [!code word:rows]
fn half(rows: u64) -> u64 {
    // [!code highlight]
    rows / 2
}
```
:::

To show such a comment as text, put a backslash before the exclamation mark: `[\\!code ++]`.

## Tabs

Blocks with `tab` that follow each other become one block.

:::demo
```sh tab="macOS" tab-group="os"
brew install tidy
```

```sh tab="Linux" tab-group="os"
curl -fsSLO https://example.com/tidy.sh && sh tidy.sh
```
:::

Blocks of the same `tab-group`, and [`:::tabs`](./components.md#tabs) of the same `group`, switch together on every
page, and the reader's choice is remembered. With JavaScript off, the blocks stand under each other with
their names.

## Terminal sessions

In a `console` block, lines that start with `$ ` are commands, and the rest is what they print. Only the commands
are copied.

:::demo
```console
$ tidy sort ~/Downloads
moved 48 files into 6 folders
$ tidy undo
moved 48 files back
```
:::

For commands without output, use `sh`.

## Adding a Blood package

An `add` block takes the names of packages, one per line, as `blood pkg add` does. The reader gets the command, and the
line for the manifest.

:::demo
```add
http
github:ada/plot@v1.2.0
```
:::

It cannot know which [access](../../(blood)/tools/packages.md#approve-access) a package asks for, so say that in the text.

## Languages

| Name | Language |
|---|---|
| `blood` | Blood |
| `rust` `ts` `js` `python` `c` `sql` `json` `diff` | Rust, TypeScript, JavaScript, Python, C, SQL, JSON and patches |
| `sh` `bash` `zsh` `fish` `powershell` | Shells |
| `html` `xml` `css` `toml` `ini` `yaml` `md` | Markup, styles and settings |

Code in another language is shown without colors. Highlighting happens when the page is built, and the reader's browser
does no work for it.

A [component](../customize/components.md#code-blocks) can take over a language. That is how
[`mermaid`](./components.md#diagrams) blocks become drawings.
