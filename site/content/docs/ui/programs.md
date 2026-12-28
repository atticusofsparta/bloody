---
title: Small programs
description: A settings form and a table with a filter, whole.
icon: rocket
---

The pages of the kit show one control at a time. These two views put them to work. The first button over a view opens its source.

## A settings form

::ui[settings]{height=330 title="A settings form"}

Four settings: a project name, a text size, a region and whether updates install by themselves. A change brings up a badge that says **Not saved**, and lets you press **Revert** and **Save**. **Revert** asks first. With an empty name you cannot save, and the badge says why.

Worth a look:

- `draft` and `saved` are the same type, so "has something changed" is `s.draft != s.saved`.
- `line` draws a name and whatever control you give it. A function that takes a block is how you make a container of your own.

## A table with a filter

::ui[packages]{height=428 title="A table of packages"}

Eight packages with made-up sizes. Type to filter them by name, or pick a kind. Press **Name** or **Size** to sort by it, and again to turn the order round. Press a row to mark it.

Worth a look:

- `found` works out the rows from the model on every draw. There is no second list to keep in step.
- A row is one button that fills it, with the size and the badge laid over it. `v.on_click` after a row would only reach the last thing drawn in it.
- A row is keyed by its place in `PACKAGES` and not in the result, so it moves to its new place when the order changes.
