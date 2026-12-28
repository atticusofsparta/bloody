---
title: Callout and empty state
description: Say something in place, or fill an empty one.
icon: warning
---

A callout stands in the page until its reason is gone. An empty state stands where a list will be.

::ui[feedback]{height=340 title="A callout and an empty list" source}

The segments at the top change the callout below them: info, ok, warn or danger. Under it an empty list says **No notes yet** and has a button that adds the first.

## Signature

```blood
pub fn callout<Msg>(mut v: ui.View<Msg>, key: str, tone: FeedbackTone, title: str,
    message: str, theme: ui.tokens.Theme)

pub fn empty_state<Msg>(mut v: ui.View<Msg>, key: str, symbol: str, title: str,
    detail: str, action_label: str, theme: ui.tokens.Theme, move on_action: Option<Msg>)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `tone` | `.Info`, `.Ok`, `.Warn` or `.Danger` |
| `title, message` | The two lines of a callout. An empty title is left out |
| `symbol` | For `empty_state`, a character drawn large at the top. It is text and not the name of a system symbol |
| `title, detail` | The two lines of an empty state |
| `action_label, on_action` | Its button and what that sends. `.None` leaves the button out |
| `theme` | `.Dark` or `.Light` |

## When to use it

Use a callout for what stays true while the reader works. Use an empty state wherever a list can be empty, and offer the way to fill it.

## Keyboard

A callout takes no focus. The button of an empty state is pressed with Enter or Space.
