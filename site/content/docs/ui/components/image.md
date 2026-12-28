---
title: Image zoom
description: Pictures in a page open at full size, with nothing to add.
---

:::demo
![A red disc drawn in square pixels](/img/cell-dithered.png "Its caption.")
::blood
```blood deps=bloodydocs
let page = bloodydocs.markdown.render("![A red disc](/img/disc.png \"A caption\")\n", bloodydocs.markdown.Options {
    components: bloodydocs.components.all(),
})
let html = page.html
```
:::

Click it. This is what every picture in a page does, so there is no component to call.

## When to turn it off

`{zoom=off}` leaves a picture alone: a logo, a small sign, one that has nothing more to show. A picture that is a link stays a link.

:::demo
![The mark of a disc in large pixels](/img/cell-coarse.png){width=240 zoom=off}
:::

## Settings

They stand in braces after the picture.

| Setting | What it does |
|---|---|
| `width=240` | The width in pixels. `height` works the same way |
| `zoom=off` | Does not enlarge it |

The page holds the size of every picture in the site's folder, so the text does not move when it arrives.

## Keyboard and screen readers

| Key | What it does |
|---|---|
| :kbd[Tab] | Goes to the picture, which is a button named by its description |
| :kbd[Enter] :kbd[Space] | Enlarges it |
| :kbd[Esc] | Closes it, and the focus is back where it was |

Enlarged, it is a dialog: the page behind it cannot be reached until it is closed. Without JavaScript, pictures stay as they are. For
several that can be looked through, use a [gallery](./gallery.md).

## Restyle it

:::restyle{#image}
```css
.bd-figure img {
  border: 1px solid var(--bd-line-strong);
  border-radius: 0;
}
```
::result
![A red disc drawn in square pixels](/img/cell-dithered.png "A frame, and square corners."){width=360}
:::

| Class | What it is |
|---|---|
| `.bd-figure` | A picture with a caption |
| `.bd-can-zoom` | One that opens |
| `.bd-zoomed` | The dialog |
| `.bd-zoomed-bar` | The caption in it |

The dialog lies on `--bd-scrim`.

## Replace it

The script of the package does it. To bring another, turn this one off with `{zoom=off}`, or leave the script
[out of the page](../standalone.md).
