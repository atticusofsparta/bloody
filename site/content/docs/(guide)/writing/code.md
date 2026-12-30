---
title: Code blocks
description: Titles, line numbers, marked lines, changes, tabs and terminal sessions.
icon: code
keywords: [diff]
---

Put code between lines of three backticks, and name its language after the first. What follows the language
says how the block is shown. In a list, indent the block as far as the text of its item.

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
| `icon=terminal` | Another [icon](../../ui/components/icon.md) in that bar |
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

A setting that a block does not have, such as `titel="..."`, stops the build with its file and line.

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

Blocks of the same `tab-group`, and [`:::tabs`](../../ui/components/tabs.md) of the same `group`, switch together on every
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

## Commands for npm, pnpm, Yarn and Bun [#package-managers]

If your project is installed with npm, write its commands once, in an `npm` block. The reader gets a tab for each package manager, and
the choice holds for every such block on the site.

:::demo
```npm
npm install tidy -D
npx tidy --init
```
:::

In a `package-install` block the names of the packages are enough: `tidy -D`. A command that only npm has is shown as it is in every tab,
and `check` notes it.

## Adding a Blood package

An `add` block takes the names of packages, one per line, as `blood pkg add` does. The reader gets the command, and the
line for the manifest.

:::demo
```add
http
github:ada/plot@v1.2.0
```
:::

It cannot know which access a package asks for, the `--caps` of the command, so say that in the text.

## Languages with syntax highlighting [#languages]

| Names | For |
|---|---|
| `blood` `rust` `go` `zig` `c` `cpp` `objectivec` | Systems |
| `ts` `tsx` `js` `jsx` `python` `ruby` `php` `lua` `elixir` | The web and scripts |
| `java` `kotlin` `csharp` `swift` `dart` | Apps |
| `sh` `bash` `zsh` `fish` `console` `powershell` `applescript` | Shells and scripts of a system |
| `html` `xml` `css` `md` `asciidoc` | Markup and styles |
| `json` `yaml` `toml` `ini` `nix` `dockerfile` `makefile` | Settings and builds |
| `sql` `graphql` `protobuf` `wgsl` | Queries, messages and shaders |
| `diff` | Patches |
| `text` | Plain text, without colors |

The usual short names work too, such as `rs`, `py`, `rb`, `kt` and `yml`. Code in a language that is not known is shown without colors, and
`check` notes it, since it is often a typo:

```console
$ bloody check
bloody: note: content/docs/install.md:39: Code in `swfit` is shown without colors: the language is not known; did you mean `swift`? Write `text` for code in none.
bloody: 4 pages, and nothing wrong with them, in 1 ms
```

Highlighting happens when the page is built, and the reader's browser does no work for it.

A [component](../customize/components.md#code-blocks) can take over a language. That is how
[`mermaid`](../../ui/components/mermaid.md) blocks become drawings.
