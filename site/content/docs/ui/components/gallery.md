---
title: Gallery
description: Pictures that belong together, as a grid to look through.
---

:::demo
:::gallery{cols=3}
![A red disc with a smooth shadow](/img/cell-smooth.png "Smooth")

![The same disc in small square pixels](/img/cell-dithered.png "Fine")

![The same disc in large square pixels](/img/cell-coarse.png "Coarse")
:::
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.gallery(bloodydocs.Props {
    attrs: [bloodydocs.Attr { name: "cols", value: "2" }],
    body: "<p><img src=\"/img/one.png\" alt=\"One\"></p>\n<p><img src=\"/img/two.png\" alt=\"Two\"></p>",
})
```
:::

Click one, and look through all of them from there.

## When to use it

For screenshots of one thing, or results to choose from. Two pictures to compare are clearer
[under one handle](./compare.md#pictures). A picture that explains a paragraph belongs beside it, on [its own](./image.md).

## In a page

Write the pictures as you would anywhere, with an empty line between them. The words in quotes after the address are the caption.

## Settings

| Setting | What it does |
|---|---|
| `cols=3` | 1 to 4 columns on wide screens. Without it, as many as fit |

## Keyboard and screen readers

| Key | What it does |
|---|---|
| :kbd[Tab] | Goes from picture to picture |
| :kbd[Enter] | Enlarges one |
| :kbd[Left] :kbd[Right] | Shows the one before or after it |
| :kbd[Esc] | Goes back to the page, where the focus is on the last one shown |

On a touch screen, swipe. Enlarged, it is a dialog named by the picture's description, and it says "2 of 3". The small pictures under
it are buttons, each named by its description.

## Restyle it

:::restyle{#gallery}
```css
.bd-gallery { gap: 0; }
.bd-gallery img { border-radius: 0; }
.bd-gallery figcaption { display: none; }
```
::result
:::gallery{cols=3}
![A red disc with a smooth shadow](/img/cell-smooth.png "Smooth")

![The same disc in small square pixels](/img/cell-dithered.png "Fine")

![The same disc in large square pixels](/img/cell-coarse.png "Coarse")
:::
:::

| Class | What it is |
|---|---|
| `.bd-gallery` | The grid |
| `.bd-figure` | A picture with its caption |
| `.bd-zoomed` | The dialog |
| `.bd-zoomed-bar` | The caption and the buttons in it |
| `.bd-zoomed-strip` | The small pictures |

## Replace it

The pictures are in `p.body` as HTML.

::replace[gallery]
