---
title: Code tabs
description: Versions of one code block behind tabs, written as fences that follow each other.
keywords: [same code in several programming languages, code group, package manager]
---

:::demo
```sh tab="npm" tab-group="manager"
npm install tidy
```

```sh tab="pnpm" tab-group="manager"
pnpm add tidy
```

```sh tab="bun" tab-group="manager"
bun add tidy
```
::blood
```blood deps=bloody
let out = std.bytes.Bytes.new()
bloody.highlight.push_tabs(mut out, [
    bloody.highlight.Code { tab: "npm", text: "npm install tidy", lang: "sh", group: "manager" },
    bloody.highlight.Code { tab: "pnpm", text: "pnpm add tidy", lang: "sh", group: "manager" },
], "install")
```
:::

## When to use it

When every tab holds one block of code: package managers, languages, a file before and after. Tabs with text in them are
[`:::tabs`](./tabs.md). For commands of npm, [an `npm` block](../../(guide)/writing/code.md#package-managers) makes the tabs by itself.

## In a page

Fences with a `tab` that follow each other, with nothing but empty lines between them, become one block. A `title` stays
with its tab.

:::demo
```blood tab="Blood" title="greet.blood"
fn greet(name: str) -> str {
    "Hello, $name"
}
```

```ts tab="TypeScript" title="greet.ts"
function greet(name: string): string {
  return `Hello, ${name}`
}
```

```python tab="Python" title="greet.py"
def greet(name: str) -> str:
    return f"Hello, {name}"
```
:::

Blocks of the same `tab-group` switch together on every page, and so do [`:::tabs`](./tabs.md) of the same
`group`. The choice is remembered.

### Blood packages

An `add` block takes names of Blood packages, one on each line, and gives the reader the command and the lines for the
manifest.

:::demo
```add
http
github:ada/plot@v1.2.0
```
:::

## Settings

| Setting | What it does |
|---|---|
| `tab="npm"` | The label |
| `tab-group="manager"` | Read from the first block. Switches with all tabs of that group |

The [other settings of a code block](./code-block.md#settings) work in each one.

## Keyboard and screen readers

| Key | What it does |
|---|---|
| :kbd[Tab] | Goes to the open tab, and from there into the code |
| :kbd[Left] :kbd[Right] | Opens the tab beside it, and goes around at the ends |
| :kbd[Home] :kbd[End] | Opens the first or the last tab |

The bar is a `tablist`. Without JavaScript, and in print, the blocks stand under each other with their labels.

## Restyle it

:::restyle{#code-tabs}
```css
.bd-code-bar [aria-selected="true"] {
  background: var(--bd-ink);
  color: var(--bd-panel);
}
```
::result
```sh tab="macOS"
brew install tidy
```

```sh tab="Linux"
curl -fsSLO https://example.com/tidy.sh
```
:::

| Class | What it is |
|---|---|
| `.bd-code-tabs` | The whole |
| `.bd-code-bar` | The bar. The open tab in it has `aria-selected="true"` |
| `.bd-code-panel` | A version |

## Replace it

The framework writes them, as it does [code blocks](./code-block.md#replace-it). To draw tabs of code in a component of your own, call
`bloody.highlight.push_tabs`.
