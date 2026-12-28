---
title: Popover
description: A small panel over the page.
icon: layers
---

A popover holds a few controls that are needed for a moment.

::ui[popover]{height=260 title="A popover with view options" source}

**View options** opens a panel with two checkboxes. They change the line at the bottom left, which counts the files and says how large they are.

## Signature

```blood
pub fn popover<Msg: std.Clone>(mut v: ui.View<Msg>, key: str, open: bool,
    theme: ui.tokens.Theme, config: PopoverConfig, move on_close: Msg,
    body: |mut ui.View<Msg>| -> ())
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `open` | Whether it is there |
| `theme` | `.Dark` or `.Light` |
| `config.width` | 280 points unless you set it. 0 makes it as wide as what is in it |
| `config.max_height` | 360 points unless you set it. 0 takes the limit away |
| `config.radius, config.pad` | Its corners, 8 points, and the space inside it, 12 |
| `config.side, config.align` | Which side of the box it is in the panel lies against, and where along that side |
| `config.dismiss_on_outside` | Whether a press beside it closes it. This also dims what is behind |
| `config.dismiss_on_escape` | Whether Escape closes it |
| `on_close` | What `on` receives when it is dismissed |
| `body` | Draws what is in it |

## When to use it

Use it for options that belong to one button. A list of actions is a [menu](/docs/ui/kit/menu), and a question is a [dialog](/docs/ui/kit/dialog).

## Keyboard

Escape closes it, unless you turned that off. Tab moves between the controls inside.

## Where it goes

A popover does not know which button opened it. It fills the box it is declared in, and the panel lies against one side of that box. The view above has a toolbar and a page below it. The popover is declared in the page with `side: .Top`, so it appears right under the toolbar.

`PopoverState` holds whether it is open, with `toggle()`, `close()` and `set_open(open)`. A `bool` in your model does as well.
