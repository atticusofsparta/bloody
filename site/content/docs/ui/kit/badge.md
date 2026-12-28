---
title: Badge
description: Label something with a word and a tone.
icon: info
---

A badge is a word on a colored ground. It cannot be pressed.

::ui[badge]{height=150 title="Badges in every tone" source}

The first row shows the six tones: neutral, accent, ok, warn, danger and link. **Next stage** moves a job from queued to building, passed and failed, and the badge beside it changes its word and tone. The last row shows key caps, which `kbd` draws.

## Signature

```blood
pub fn badge<Msg>(mut v: ui.View<Msg>, key: str, label: str, tone: BadgeTone,
    theme: ui.tokens.Theme)

pub fn kbd<Msg>(mut v: ui.View<Msg>, key: str, keys: str, theme: ui.tokens.Theme)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `label` | The word on it |
| `tone` | `.Neutral`, `.Accent`, `.Ok`, `.Warn`, `.Danger` or `.Link` |
| `keys` | For `kbd`, the text on the key cap |
| `theme` | `.Dark` or `.Light` |

## When to use it

Use a badge for a state or a kind that is read at a glance. The word has to carry the meaning on its own, because not everyone sees the color.

## Keyboard

A badge takes no focus.

In the browser a badge has more room to the right of its word than in a window. [Text is measured differently there](/docs/ui/browser#what-is-different).
