---
title: State and lists
description: Keep a list in the model, and rows that keep their identity.
icon: list
---

A list is a `Vec` in the model and a loop in `draw`.

::ui[rows]{height=280 title="A list of tasks" source}

Three tasks, each in a row with two buttons, one to move it up and one to remove it. **Add a task** puts a new one at the end, and the line at the top counts them.

## Key rows by what they are

The view gives each task a number that never changes, and passes it to `v.row_ix`. With the place in the list for a key, removing the first row would look to `ui` as if every row had changed its text and the last had gone. Focus would land on the wrong row, and the wrong one would fade out.

The same goes for messages: `Msg.Remove(task.id)` is right even if the list has changed since it was drawn.

## Work it out in `draw`

Keep in the model what cannot be worked out from the rest of it. The count above is `s.tasks.len()`, and the [table of packages](/docs/ui/programs#a-table-with-a-filter) filters and sorts its rows on every draw. That is cheap for hundreds of rows. When it is not, do it in `on` and keep the result.

## Long lists

`v.scroll` lays out every row, seen or not. For thousands of rows there is `v.list`, which takes a `ui.VList` from the model and declares only the rows near the ones on screen. It needs the height of each row and has to be told how far the reader has scrolled, so begin with `v.scroll` and change over when you must. These pages have no example of it.
