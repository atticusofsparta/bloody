---
title: Drawer
description: A panel that comes in from an edge.
icon: layers
---

A drawer is a dialog that lies against an edge of the window.

::ui[drawer]{height=300 title="A drawer on any of the four edges" source}

Four buttons, one for each edge. Each opens a drawer named **Files** there, with a sentence and a button that closes it.

## Signature

```blood
pub fn drawer<Msg: std.Clone>(mut v: ui.View<Msg>, key: str, open: bool, title: str,
    theme: ui.tokens.Theme, spec: DrawerSpec, move on_close: Msg,
    body: |mut ui.View<Msg>| -> ())
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `open` | Whether it is there |
| `title` | The line at its top |
| `theme` | `.Dark` or `.Light` |
| `spec.edge` | `.Left`, `.Right` (the default), `.Top` or `.Bottom` |
| `spec.size` | How far it reaches into the window, 360 points unless you set it |
| `spec.dismiss_on_scrim` | Whether a press beside it closes it. On unless you set it |
| `spec.dismiss_on_escape` | Whether Escape closes it. On unless you set it |
| `on_close` | What `on` receives when it is dismissed |
| `body` | Draws what is below the title |

## When to use it

Use it for something longer than a question that still belongs to the page behind: filters, details, a list of files.

## Keyboard

Escape closes it, unless you turned that off. Tab moves between the controls inside.

Like a [dialog](/docs/ui/kit/dialog), it fills the box it is declared in. Declare it last in a `stack` that covers the window.
