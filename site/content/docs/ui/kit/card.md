---
title: Card
description: A box that holds what belongs together.
icon: box
---

A card sets a few things apart from what is around them.

::ui[card]{height=200 title="Cards in four tones" source}

Four small cards show the tones. Below them is a card with a title and a line under it, and a button that adds a year.

## Signature

```blood
pub fn card_toned<Msg>(mut v: ui.View<Msg>, key: str, tone: CardTone,
    theme: ui.tokens.Theme, body: |mut ui.View<Msg>| -> ())

pub fn card_titled<Msg>(mut v: ui.View<Msg>, key: str, title: str, subtitle: str,
    tone: CardTone, theme: ui.tokens.Theme, body: |mut ui.View<Msg>| -> ())

pub fn card<Msg>(mut v: ui.View<Msg>, key: str, pad: f32, gap: f32, radius: f32,
    theme: ui.tokens.Theme, body: |mut ui.View<Msg>| -> ())
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `tone` | `.Default`, `.Elevated` (with a shadow), `.Outlined` or `.Subtle` (a tint and no border) |
| `title, subtitle` | For `card_titled`, the two lines at its top |
| `pad, gap, radius` | For `card`, the space inside it, the space between its children, and its corners |
| `theme` | `.Dark` or `.Light` |
| `body` | Draws what is in it |

## When to use it

Use one tone for all cards of a kind. When everything on a screen is in a card, none of them says anything.

## Keyboard

A card takes no focus. What you put in it does.
