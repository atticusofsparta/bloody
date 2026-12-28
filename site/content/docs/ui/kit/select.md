---
title: Select
description: Choose one of many from a list that opens.
icon: chevron-down
---

A select shows the choice, and the rest when it is opened.

::ui[select]{height=220 title="A choice of region" source}

A closed list that reads **Choose a region**. Press it to see four regions, and press one to take it. **Clear** goes back to no choice.

## Signature

```blood
pub fn select<Msg>(mut v: ui.View<Msg>, key: str, placeholder: str, options: [str],
    selected: Option<u64>, open: bool, theme: ui.tokens.Theme, move on_toggle: Msg,
    pick: |u64| -> Msg)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `placeholder` | What it reads while nothing is chosen |
| `options` | The choices |
| `selected` | The place of the chosen one, or `.None` |
| `open` | Whether the list is showing. Your model holds this |
| `theme` | `.Dark` or `.Light` |
| `on_toggle` | What `on` receives when the field is pressed |
| `pick` | Makes the message from the place of the choice that was pressed |

## When to use it

Use it for a choice of more than about five, or where there is no room to show them all. For fewer, a [radio group](/docs/ui/kit/radio) saves a press.

## Keyboard

Enter or Space opens and closes it, Tab moves through the choices, and Enter or Space takes one. Escape does not close the list, and neither does a click elsewhere: the control sends no message for either. Bind them yourself if you need them, with `v.key(.Escape, ui.Mods {}, Msg.Close)`.
