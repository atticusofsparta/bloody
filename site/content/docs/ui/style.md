---
title: Style
description: Colors, corners, fonts and themes.
icon: pencil
---

A style is a value of `ui.Style`. `v.style(..)` turns it into an id for this frame, which containers and text take.

```blood
let card = v.style(ui.Style {
    bg: .Some(t.surface)
    radius: 7.0
    pad: ui.Insets.all(12.0)
})
v.col("card", ui.Box { style: card }) { mut v => v.label("On a card") }
```

An id is good for one frame. Make it in `draw`, before the loop that uses it, and do not keep it in the model.

## What a style holds

| Field | Is |
|---|---|
| `bg`, `border`, `border_w` | Ground, line and its width |
| `color`, `font` | For the text |
| `radius`, `corners` | How round, and in what way: `.Rounded`, `.Squircle`, `.Capsule`, `.Circle` or `.Sharp` |
| `pad` | Space inside, when the box sets none |
| `opacity` | For the box and all that is in it |
| `shadow_blur`, `shadow_dy`, `shadow_alpha` | A shadow below it |
| `hover_bg`, `hover_color`, `pressed_bg`, `pressed_color` | How it looks under the pointer, and pressed |
| `clip_children` | Cuts off what reaches over the edge |
| `animate`, `transition`, `fade_enter`, `fade_exit` | [Motion](/docs/ui/motion) |

`ui.Style { bg: .Some(t.accent), ..card }` takes over the rest from another style.

## Colors

`ui.Color.from_rgb(0xdc2626, 1.0)` makes one from a hexadecimal number and an opacity. For most things, take them from a theme:

```blood
let t = if s.theme is .Light { ui.Theme.light() } else { ui.Theme.dark() }
```

`t` has `bg`, `surface`, `border`, `text`, `muted`, `subtle` and `accent`. [The kit](/docs/ui/kit) lists their values, and draws its controls with them.
