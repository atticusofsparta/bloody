---
title: Running in the browser
description: How a ui program runs in a page, and what is different there.
icon: globe
---

The package `ui.web` runs a `ui` program in a browser. The program is compiled to WebAssembly and works out what to draw. A script beside it, the host, draws that on a canvas and passes the mouse and the keyboard back.

The host uses WebGPU where the browser has it, and a 2D canvas elsewhere. Every view in these pages works with both.

## On a site made with Bloodydocs

Put a view in the site's `ui` folder and run `scripts/ui-views.sh`. [Live views](/docs/framework/writing/live-views) has the steps.

A file in `ui` becomes a module of its own. The files in a folder inside it, such as `ui/kit`, share one module, which the browser fetches once. Use a folder when you have more than a few: most of a module is `ui` itself.

A view whose model has the field `theme: ui.tokens.Theme` follows the theme of the page.

## What is different

This is the state of Blood 0.0.19. The first column is what `ui.web` does by itself, the second what the frame around the views on this site adds.

| In the browser | On this site |
|---|---|
| Symbols are not drawn: the tick of a checkbox, the arrow of a select | The frame draws ticks, crosses, plus, minus, chevrons, a magnifying glass, a star, a gear, a tray and a bin |
| Text that should wrap is squeezed onto one line | The frame breaks it into lines |
| A see-through color on WebGPU comes out too bright | The frame gives the canvas a solid ground |
| Arrow keys, Home, End, Page Up and Page Down do not reach a control | The frame passes them on |
| Enter and Escape are lost while a text field has the focus | The frame passes them on |
| `v.canvas` is not drawn, and with it the spinner of the kit | The same |
| Images are not drawn | The same |
| Text is measured as if all letters were 7 points wide at size 13 | The same. Badges and tabs have more room at the right than they need |

The text is drawn on a canvas. Readers cannot select it, and neither the browser's search nor a search engine finds it. The host keeps a hidden copy of the controls for screen readers. These pages have not been tested with one.

## When to use it

It suits a demo, a preview or a tool that also exists as a window. For a page of text and forms, write HTML.
