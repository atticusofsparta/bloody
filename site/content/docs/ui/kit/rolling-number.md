---
title: Rolling number
description: A number whose digits turn like a counter.
icon: zap
---

A rolling number moves from one value to the next, so that a change is seen.

::ui[rolling-number]{height=170 title="A counter that rolls" source}

The number 1843, large. **Add 1** turns its last digit, **Add 250** turns three at once, and **Start again** goes back to 0.

## Signature

```blood
pub fn rolling_number<Msg>(mut v: ui.View<Msg>, key: str, o: Odometer, f: NumberType)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `o` | The digits and where each of them is |
| `f` | Its size and color. `NumberType.from_theme(theme, size)` makes one |

## When to use it

Use it for one number that matters and changes while it is watched. In a table it is only restless.

## Keyboard

It takes no focus. A screen reader is told the number and not the digits.

## Moving the digits

`Odometer.new(value, columns, duration)` holds a number of at most `columns` digits. `set(value, reduced)` gives it a new one, and returns `false` when that has too many digits. Pass `true` for `reduced` to change it without motion.

The digits move when you call `advance(seconds)`, which returns whether any still has a way to go. The view asks for a message every 16 milliseconds until they rest.
