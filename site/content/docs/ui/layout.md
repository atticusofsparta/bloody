---
title: Layout
description: Rows, columns and stacks, and how the things in them get their size.
icon: grid
---

A window is boxes in boxes. A row puts its children side by side, a column one below the other, and a stack on top of each other.

::ui[layout]{height=280 title="A row and the controls that change it" source}

Three blocks stand in a row, the first of them red. The controls below set where they stand, how they line up, whether the first takes the room that is left, and the gap between them.

## Containers

| Call | Places its children |
|---|---|
| `v.row(key, box) { mut v => .. }` | Side by side |
| `v.col(key, box) { mut v => .. }` | One below the other |
| `v.stack(key, box) { mut v => .. }` | On top of each other, the last in front |
| `v.scroll(key, box) { mut v => .. }` | One below the other, and scrolls when they do not fit |
| `v.grid(key, box, tracks) { mut v => .. }` | In columns that are `.fixed(points)`, `.fr(share)` or `.auto()` wide |

In a loop, `v.row_ix(i, ..)`, `v.col_ix(i, ..)` and `v.stack_ix(i, ..)` take a number for a key.

## Size

`ui.Box` says how large a container is and how it places what is in it. Sizes are in points, which stay the same size on a screen with more pixels.

| Field | Is |
|---|---|
| `w`, `h` | `.Fill`, `.Hug` or `.Fixed(points)`. A box fills its width and hugs its height unless you say otherwise |
| `min_w`, `max_w`, `min_h`, `max_h` | Limits. 0 is no limit |
| `gap` | The space between children |
| `pad` | The space inside the edge: `ui.Insets.all(20.0)`, `ui.Insets.xy(12.0, 8.0)` |
| `justify` | Where the children stand along the box: `.Start`, `.Center`, `.End`, `.SpaceBetween`, `.SpaceAround` or `.SpaceEvenly` |
| `align` | How they line up across it: `.Start`, `.Center`, `.End` or `.Baseline` |

`ui.Box.row(gap)` is short for a row that is centered across, `ui.Box.fill()` for one that fills both ways.

## Take up what is left

`v.space()` is an empty child that takes all the room it can get. Put one between two buttons to push them to the ends, or below a form to keep the buttons at the bottom.
