---
title: Toast
description: Say that something happened, and leave again.
icon: info
---

A toast reports on something without stopping the reader.

::ui[toast]{height=280 title="Toasts in the corner of a window" source}

**Save** shows a green toast that leaves after three seconds. **Publish without a network** shows a red one that stays until you press **Dismiss**. Up to three are shown, and a fourth takes the place of the oldest.

## Signature

```blood
pub fn toast_stack<Msg>(mut v: ui.View<Msg>, key: str, items: [ToastItem],
    theme: ui.tokens.Theme, on_dismiss: |u64| -> Msg)

pub fn toast<Msg>(mut v: ui.View<Msg>, key: str, tone: FeedbackTone, message: str,
    dismiss_label: str, theme: ui.tokens.Theme, move on_dismiss: Option<Msg>)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `items` | The toasts to show: `items()` of a `ToastQueue` |
| `theme` | `.Dark` or `.Light` |
| `on_dismiss` | Makes the message from the number of the toast that was dismissed |

## When to use it

Use it for a result that is good to know. An error the reader has to act on needs a place that does not vanish: leave its toast up with a lifetime of 0, or show a [callout](/docs/ui/kit/feedback).

## Keyboard

**Dismiss** is a button like any other. The stack does not take the focus when a toast appears.

## The queue

| Function | Does |
|---|---|
| `ToastQueue.new()`, `ToastQueue.with_max(n)` | An empty queue for 5 toasts, or for `n` |
| `push(tone, title, detail, ttl_ms, dismissible)` | Adds one and returns its number. A `ttl_ms` of 0 keeps it up |
| `tick(ms)` | Lets time pass, and takes away what has run out |
| `dismiss(id)`, `dismiss_all()` | Takes away one, or all |
| `pause()`, `resume()` | Stops and restarts the clock |

A queue has no clock of its own. The view asks for a message with `cmds.after` and calls `tick` when it comes, for as long as a toast is up.
