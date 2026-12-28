---
title: Keys
description: A shortcut, with each key in a cap of its own.
---

:::demo{center}
Press :kbd[Mod+K] to search, and :kbd[Esc] to leave.
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.kbd(bloodydocs.Props { label: "Mod+K" })
```
:::

## When to use it

For keys the reader is to press. For the name of a command or a file, use `code`.

## In a page

A `+` stands between keys that are held together. `Mod` is :kbd[⌘] on Apple's computers and :kbd[Ctrl] on others.
To show the plus key itself, write it last.

:::demo{center}
:kbd[Shift+?] shows all shortcuts, and :kbd[Ctrl++] makes the text larger.
:::

Keys have no settings.

## Keyboard and screen readers

Each key is a `kbd` element. Nothing in it takes the focus. Before the script runs, `Mod` is Ctrl for
everyone.

## Restyle it

:::restyle{#kbd}
```css
.bd-keys kbd {
  background: none;
  border: 1px solid var(--bd-line-strong);
  border-bottom-width: 2px;
}
```
::result
:kbd[Mod+Shift+P]
:::

| Class | What it is |
|---|---|
| `.bd-keys` | The shortcut |
| `.bd-keys kbd` | A key |
| `.bd-keys span` | The plus sign between two |

It draws with `--bd-active`, `--bd-muted` and `--bd-radius-chip`.

## Replace it

The shortcut is in `p.label`, as it was written.

::replace[kbd]
