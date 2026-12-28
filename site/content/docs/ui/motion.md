---
title: Motion
description: Let things move to where they belong, on springs.
icon: zap
---

`draw` says where things are. When that changes, `ui` can move them there. You ask for it in the style, and write no loop.

::ui[motion]{height=230 title="Tiles that move" source}

Tiles in shades of red stand in a row, one of them wider than the rest. Press a tile to open or close it. **Shuffle** puts them in another order, and **Add** and **Remove** change how many there are.

| Ask for | And |
|---|---|
| `animate: true` | A thing that is laid out elsewhere moves there |
| `fade_enter`, `fade_exit` | A new thing fades in, one that is gone fades out |
| `v.spring_size()` after it | A change of its fixed size is gradual |
| `transition: .Curve(spring)` | It uses this spring |

Motion follows the key. A tile is keyed by its name and not by its place, so `ui` knows it is the same tile elsewhere.

## Springs

A spring has a duration and a bounce. It can be sent somewhere else on the way, and keeps its speed. `ui.motion` has a set of them, by name:

::ui[springs]{height=230 title="Four springs on the same journey" source}

Four balls on four tracks: `SNAP`, `MORPH`, `REFLOW` and `DRIFT`. **Send them across** starts them together, and each arrives in its own time. Press it again halfway to see them turn.

| Token | Takes | For |
|---|---|---|
| `SNAP` | 0.25 s | Small controls |
| `POP` | 0.25 s, with a bounce | Something that appears |
| `MORPH` | 0.3 s, with a bounce | A change of shape |
| `SETTLE` | 0.3 s | Panels |
| `REFLOW` | 0.4 s | Things that make room |
| `DRIFT` | 0.85 s | Large, slow moves |

`v.spring(name, target, token)` is a number on its way to `target`. Use it for whatever you work out yourself, as the view does with the place of each ball.

## Less motion

When the reader's system asks for less motion, moves happen at once and only fades remain. You do not have to do anything for it. `Odometer` is the exception: it is told with an argument.
