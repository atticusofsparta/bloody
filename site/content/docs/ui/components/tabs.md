---
title: Tabs
description: One of several versions of the same thing, picked by the reader.
---

:::demo
:::tabs{group=os}
::tab[macOS]{icon=command}
Run `brew install tidy`, then open a new terminal.
::tab[Linux]{icon=terminal}
Download the [archive](../index.md) for your processor and put `tidy` on your `PATH`.
::tab[Windows]{icon=window}
Use the Windows Subsystem for Linux, and follow the steps for Linux in it.
:::
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.tabs(bloodydocs.Props {
    attrs: [bloodydocs.Attr { name: "group", value: "os" }],
    parts: [
        bloodydocs.Part { label: "macOS", body: "<p>Run <code>brew install tidy</code>.</p>" },
        bloodydocs.Part { label: "Linux", body: "<p>Download the archive.</p>" },
    ],
})
```
:::

## When to use it

For things of which each reader needs one: systems, languages, ways to install. A tab that is
closed is easy to miss, so what everyone should read belongs in the text. For code alone,
[tabs on code blocks](./code-tabs.md) are shorter to write.

## In a page

Each `::tab[Label]` line starts a tab, which lasts until the next one.

### Remember the choice

Tabs of the same `group` switch together on every page of the site, and the choice is there again
on the next visit. The names have to match: a reader who picked Linux stays on Linux wherever a
tab has that label. `default` picks the tab for those who have not chosen.

:::demo
:::tabs{group=shell default=fish}
::tab[bash]
Add the line to `~/.bashrc`.
::tab[fish]
Add the line to `~/.config/fish/config.fish`.
:::
:::

### Link to a tab

Give a tab an id, and a link to it opens the tab. [Show the tests](#tests). The address in the
browser follows when a reader opens it, so it can be copied from there.

:::demo
:::tabs
::tab[Program]
```blood
fn greet(name: str) -> str {
    "Hello, $name"
}
```
::tab[Tests]{#tests}
```blood cont
test "it greets" {
    assert greet("Ada") == "Hello, Ada"
}
```
:::
:::

A tab that holds nothing but a code block gives it the whole panel.

### Tabs in tabs

:::demo
:::tabs
::tab[Server]
:::tabs
::tab[Small]
One process and a file.
::tab[Large]
Several, with a database between them.
:::
::tab[Browser]
Nothing to run.
:::
:::

### In a list

Indent the tabs as far as the text of the item.

:::demo
1. Install it.

   :::tabs{group=os}
   ::tab[macOS]
   Drag it to Applications.
   ::tab[Linux]
   Put it on your path.
   :::
2. Open it.
:::

## Settings

| Setting | On | What it does |
|---|---|---|
| `group=os` | `:::tabs` | Switches with all tabs of that group, and remembers the choice |
| `default=Linux` | `:::tabs` | The tab that starts open. Without it, the first |
| `icon=terminal` | `::tab` | An [icon](./icon.md) before the label |
| `#tests` | `::tab` | An address for the tab |

A tab without a label, two with the same label and a `default` that names none are
[problems](../../(guide)/writing/components.md#mistakes).

## Keyboard and screen readers

| Key | What it does |
|---|---|
| :kbd[Tab] | Goes to the open tab, and from there into its panel |
| :kbd[Left] :kbd[Right] | Opens the tab beside it, and goes around at the ends |
| :kbd[Home] :kbd[End] | Opens the first or the last tab |

The bar is a `tablist`, and each tab names the panel it controls. Without JavaScript, and in
print, all panels stand under each other with their labels.

## Restyle it

:::restyle{#tabs}
```css
.bd-tabs { border-radius: 0; background: none; }
.bd-tablist { border-bottom: 1px solid var(--bd-line); }
.bd-tab-button { border-radius: 0; }
.bd-tab-button.bd-on {
  background: none;
  box-shadow: inset 0 -2px var(--bd-accent);
}
```
::result
:::tabs
::tab[Underlined]
The open tab has a line under it.
::tab[Instead of filled]
No surface behind the bar.
:::
:::

| Class | What it is |
|---|---|
| `.bd-tabs` | The whole. `.bd-tabs-live` once the script runs |
| `.bd-tablist` | The bar |
| `.bd-tab-button` | A tab. `.bd-on` on the open one |
| `.bd-tab` | A panel. `.bd-on` on the open one |

It draws with `--bd-raised`, `--bd-panel`, `--bd-active` and `--bd-radius-card`.

## Replace it

A component of yours with the same name is used in its place. It is given a `Part` for each tab,
with its `label`, the same as HTML in `title`, its settings, and its content in `body`.

::replace[tabs]
