---
title: The kit
description: The ready-made controls of ui.kit, and what they have in common.
icon: grid
---

`ui.kit` is part of the `ui` package. It holds the controls most windows need, written with the same functions you use for your own.

Each page shows a control live. The first button over it opens the source, which is the code that runs there.

:::cards
::card[Controls](/docs/ui/kit/button){icon=play}
Button, switch, checkbox, radio group, segments, select and slider.
::card[Content](/docs/ui/kit/card){icon=box}
Badge, card, tabs, accordion, avatar, divider and rolling number.
::card[Feedback](/docs/ui/kit/toast){icon=info}
Callout, toast, progress and skeleton.
::card[Overlays](/docs/ui/kit/dialog){icon=window}
Dialog, drawer, popover, menu and tooltip.
:::

## What they have in common

- **A control remembers nothing.** You pass it its state, and it sends a message when the reader does something. Whether a select is open is a field of your model.
- **The key comes first.** It names the control among its neighbors. Focus and motion follow the key, so keep it the same from frame to frame.
- **The label is for everyone.** It is drawn on most controls, and a screen reader says it on all of them.
- **The theme is an argument.** Pass the same one to every control of a window.

## Themes

There are two, `ui.tokens.Theme.Dark` and `.Light`. The kit takes its colors from `ui.Theme.dark()` and `ui.Theme.light()`: greys that are close to neutral, and a red accent. Blood 0.0.19 has no way to give the kit colors of your own.

| | Dark | Light |
|---|---|---|
| `bg` | `#111113` | `#ffffff` |
| `surface` | `#18181b` | `#f4f4f5` |
| `border` | `#27272a` | `#e4e4e7` |
| `text` | `#f4f4f5` | `#18181b` |
| `muted` | `#a1a1aa` | `#52525b` |
| `subtle` | `#71717a` | `#71717a` |
| `accent` | `#dc2626` | `#dc2626` |

Corners can be set on a button, a card, a popover and a menu. The other controls have their own.
