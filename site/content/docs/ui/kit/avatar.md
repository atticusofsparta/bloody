---
title: Avatar
description: A person, as two letters or a picture.
icon: eye
---

An avatar stands for a person in a list or a header.

::ui[avatar]{height=150 title="Avatars in five sizes, and three people" source}

The first row shows the letters **BD** in four sizes of circle and in a rounded square. The second shows three people. Press one to choose them, and their name appears.

## Signature

```blood
pub fn avatar_initials<Msg>(mut v: ui.View<Msg>, key: str, initials: str,
    size_pt: f32, bg: ui.Color, fg: ui.Color, shape: AvatarShape)

pub fn avatar_image<Msg>(mut v: ui.View<Msg>, key: str, image: ui.ImageId,
    size_pt: f32, shape: AvatarShape)
```

| Argument | Is |
|---|---|
| `key` | The name of this control among its neighbors. It has to be unique there, and the same in every frame |
| `initials` | One or two letters |
| `size_pt` | Its width and height, 28 points if you pass 0 |
| `bg, fg` | The colors behind and of the letters. An avatar takes no theme |
| `shape` | `.Circle` or `.Rounded` |
| `image` | For `avatar_image`, a picture that the window has loaded |

## When to use it

Write the name beside it where there is room. Two letters rarely say who someone is.

## Keyboard

An avatar takes no focus by itself. The view puts a button with the person's name under each one, so Tab reaches them and a screen reader says who they are.

`avatar_image` does not show in the browser: the browser host of Blood 0.0.19 does not draw images.
