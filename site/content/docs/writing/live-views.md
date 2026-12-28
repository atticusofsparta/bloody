---
title: Live views
description: Run Blood's own ui components inside a page, so readers can use what the code draws.
---

A live view is a small Blood program, written with Blood's `ui` package, that runs in the
page. The reader can click it, tab through it and watch it move. Use one where a picture of
an interface would do less than the interface itself.

:::demo
::ui[counter]{height=72}
:::

## Show a view

`::ui[name]` on a line of its own shows the view called `name`.

| Setting | Does |
|---|---|
| `height=200` | Sets the height in pixels. Without it a view is 240 tall |
| `theme=light` | Gives the view a light backdrop, for one drawn in Blood's light theme |
| `title="A counter"` | Names the view for screen readers |
| `source` | Shows the view's Blood source under it |

A page that names a view the site lacks, or one that has not been compiled, shows the
problem where the view would be, and `build` stops.

## Write a view

A view is one Blood file in the site's `ui` folder. Its file name is the name pages call it
by. This is `ui/checklist.blood`, running, with `source`:

::ui[checklist]{height=280 title="A release checklist" source}

Every view has the same four parts, in `namespace preview`:

| Part | Is |
|---|---|
| `Model` | What the view remembers. Every field has a default, which is how the view starts |
| `Msg` | What can happen: one case for each thing the reader can do |
| `draw` | Declares what is on screen for a model. `ui.kit` holds the ready-made widgets |
| `on` | Changes the model when a message arrives |

The `ui` folder also holds `package.blood`. It names the packages the views are built with,
and it keeps the views out of the site's own program.

:::files
docs/
  main.blood
  ui/
    package.blood       What the views are built with
    counter.blood       A view
    checklist.blood     Another view
  .bloodydocs/ui/         The compiled views
:::

```blood title="docs/ui/package.blood"
Package {
    name: "preview"
    deps: [
        Dep { name: "ui", source: .Blood, allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"] }
        Dep { name: "ui.web", source: .Blood }
    ]
    ffi: Ffi { symbols: ["open_surface", "close_surface", "step_surface", "edit_surface", "read_surface_*"] }
}
```

## Compile the views

Views are compiled to WebAssembly by a script, apart from the site itself.

```sh
scripts/ui-views.sh docs
```

It compiles each view that changed and writes the result to `.bloodydocs/ui` in the site's
folder. `build` copies that into the built site, and `dev` serves it and reloads the page
when a view is compiled again.

It needs Clang and `wasm-ld`, version 19 or newer. The first run fetches Blood's `ui`
packages.

## What the reader gets

- **Blood draws the view.** It uses WebGPU where the browser has it and a 2D canvas where it
  does not.
- **Every control is also an HTML button.** The keyboard and screen readers reach it like any
  other.
- **A view loads when the reader scrolls near it.** Each is about 730 KB, or 260 KB
  compressed, and the views on a site share one 150 KB host.
- **Without JavaScript** the page says the example needs it. The rest of the page reads as
  usual.

## Limits

- A view is drawn, so its words are not text in the page: they cannot be selected, found
  with the browser's search, or found by the site's search. Keep prose and code in Markdown.
- A view does not follow the site's light and dark switch. It is drawn in the theme its code
  names, `.Dark` or `.Light`.
- Each view is a program of its own. Two views on a page do not share a model.
