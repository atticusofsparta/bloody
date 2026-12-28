---
title: Menu
description: A list of actions, with shortcuts.
icon: list
---

A menu lists what can be done with something.

::ui[menu]{height=320 title="A menu of file actions" source}

**File** opens a menu for `notes.md` with **Rename**, **Duplicate**, **Share**, which is disabled, and **Delete** below a line. The text beside the button says what was chosen.

## Signature

```blood
pub fn menu_with<Msg: std.Clone>(mut v: ui.View<Msg>, key: str, state: MenuState,
    entries: [MenuEntry], theme: ui.tokens.Theme, config: MenuConfig,
    move on_close: Msg, on_select: |u32| -> Msg)

pub fn menu<Msg>(mut v: ui.View<Msg>, key: str, labels: [str],
    theme: ui.tokens.Theme, pick: |u64| -> Msg)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `state` | Whether it is open, and which entry is highlighted |
| `entries` | `.Action { id, label, shortcut, disabled, destructive }`, `.Separator` or `.SectionHeader { label }` |
| `theme` | `.Dark` or `.Light` |
| `config.width, config.max_height` | 220 and 320 points unless you set them |
| `config.side, config.align` | Where it lies in its box, as for a [popover](/docs/ui/kit/popover) |
| `config.dismiss_on_outside` | Whether a press beside it closes it. Off unless you set it |
| `config.dismiss_on_escape` | Whether Escape closes it. On unless you set it |
| `on_close` | What `on` receives when it is dismissed |
| `on_select` | Makes the message from the place of the entry that was pressed |

## When to use it

Use it for the actions of one thing, when they are too many for buttons. `menu` is the plain form: a list of labels that is always open. `shortcut` is only drawn. Bind the key itself with `v.key`.

## Keyboard

Escape closes it, and Tab moves through the entries. The menu does not listen for the arrow keys on its own. The view binds them, and `MenuState` does the rest:

| Key | Sends | In `on` |
|---|---|---|
| :kbd[Down] | `Msg.Down` | `s.menu.move_next(ENTRIES)` |
| :kbd[Up] | `Msg.Up` | `s.menu.move_prev(ENTRIES)` |
| :kbd[Enter] | `Msg.Enter` | `s.menu.select_highlighted(ENTRIES)` |

Both moves skip what cannot be chosen and go round at the ends. `move_first`, `move_last` and `typeahead(entries, text)` are there too.
