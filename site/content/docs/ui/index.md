---
title: Native UI
description: What Blood's ui package is, where it runs, and what does not work yet.
icon: window
---

`ui` is Blood's package for windows. You write a function that describes the window for the state it is in, and `ui` lays it out, draws it on the graphics card and tells you what the reader did.

This is such a program, running in this page:

::ui[counter]{height=80 title="A counter" source}

It has a red button that adds one, a button that goes back to zero, and a badge with the count.

## Where it runs

| Where | How | On this site |
|---|---|---|
| macOS, Linux, Windows | A program with a window of its own | Described, not shown |
| A browser | A WebAssembly module and a small script that draws on a canvas | Every view in these pages |
| iOS, Android | A surface that your app holds | Not covered |

The views in these pages are Blood programs, compiled for the browser. They follow the theme of the page, and you can use them with the mouse and the keyboard.

## What to expect

`ui` is young. The pages here were written with Blood 0.0.19, and say so where something is missing. The browser is behind the desktop: [what is different there](/docs/ui/browser#what-is-different) is a list worth reading before you plan around it.

The views are drawn on a canvas, so you cannot select or search their text. Under each one the page says what it shows.

## Start here

:::cards
::card[Your first window](/docs/ui/first-window){icon=window}
Open a window and put a button in it.
::card[Model, messages and draw](/docs/ui/the-loop){icon=file-code}
The one idea everything else rests on.
::card[The kit](/docs/ui/kit){icon=grid}
Ready-made controls, each running live.
::card[Terminal UI](/docs/ui/terminal){icon=terminal}
The same idea in a terminal.
:::
