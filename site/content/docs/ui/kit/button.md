---
title: Button
description: Start an action, in four kinds and three sizes.
icon: play
---

A button sends a message when it is pressed.

::ui[button]{height=230 title="Buttons of every kind and size" source}

The first row holds the four kinds, the second the three sizes and a button that shows a star in place of a label. The wide red button counts what you press. The checkbox disables the first row and the wide button.

## Signature

```blood
pub fn button<Msg>(mut v: ui.View<Msg>, key: str, label: str, spec: ButtonStyle,
    theme: ui.tokens.Theme, move msg: Msg)

pub fn icon_button<Msg>(mut v: ui.View<Msg>, key: str, label: str, symbol: str,
    size: ButtonSize, kind: ButtonKind, theme: ui.tokens.Theme, move msg: Msg)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `label` | The text on it, which is also its name for a screen reader |
| `spec.kind` | `.Primary`, `.Secondary` (the default), `.Ghost` or `.Danger` |
| `spec.size` | `.Sm`, `.Md` (the default) or `.Lg`: 26, 32 or 40 points tall |
| `spec.radius` | The corner radius, 6 points unless you set it |
| `spec.disabled` | Draws it faint and sends nothing |
| `spec.fill` | Makes it as wide as its container |
| `symbol` | For `icon_button`, the name of a system symbol |
| `theme` | `.Dark` or `.Light` |
| `msg` | What `on` receives |

## When to use it

Give a window one `.Primary` button, for the thing most people came to do. Use `.Danger` for what cannot be undone, and `.Ghost` where a row of buttons would be too loud. Something that is on or off is a [switch](/docs/ui/kit/switch), not a button.

## Keyboard

Tab moves to it. Enter and Space press it.

:::note[Symbols in the browser]
Symbols are drawn by the operating system, and the browser host of Blood 0.0.19 draws none. The frame around the views on this site draws a few by name, the star among them. [Running in the browser](/docs/ui/browser) has the list.
:::
