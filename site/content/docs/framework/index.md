---
title: Bloodydocs
description: A docs framework for Blood. Write Markdown, state what your site is in a few lines of Blood, and publish a folder of static files.
---

Bloodydocs is a library. Your docs site is a small Blood program that describes the site and hands it
to `bloodydocs.run`. The same program serves the pages while you write, checks them, and builds the
files you publish.

```blood title="docs/main.blood" deps=bloodydocs
namespace docs

pub fn main() -> u8 needs { bloodydocs.System } {
    bloodydocs.run(bloodydocs.Site {
        title: "Tidy",
        theme: bloodydocs.theme.standard(),
    })
}
```

That is a whole site, with a sidebar, search, light and dark, and highlighted code. The site you are
reading is made the same way.

## Where to look

:::cards{cols=2}
::card[Quick start](./quick-start.md){icon=rocket}
From nothing to a site on your machine.
::card[Pages](./writing/pages.md){icon=file-text}
Files, addresses, titles and drafts.
::card[Navigation](./writing/navigation.md){icon=list}
Order the sidebar, and divide a big site.
::card[Components](./writing/components.md){icon=box}
Tabs, callouts, steps, diagrams and more.
::card[Theme](./customize/theme.md){icon=sliders}
Your colors, typefaces and layout.
::card[Deploying](./deploy.md){icon=globe}
Build it, check it, put it on a host.
::card[Coming from Fumadocs](./coming-from-fumadocs.md){icon=arrow-right wide}
What is called what, and what there is not.
:::

## What you need

Blood 0.0.19 and Clang 16 or newer, on Linux or macOS. On Windows, use WSL. Node.js is not needed: the
framework, the theme and the search index are Blood and plain browser code.

Your readers need a browser. A built site is static files, and its pages can be read with JavaScript
off.

## The packages

| Package | What it is |
|---|---|
| `bloodydocs` | Loads the content, renders Markdown, builds the search index, serves and builds the site |
| `bloodydocs.theme` | The usual theme: layouts, stylesheet and browser script |
| `bloodydocs.components` | The [components](./writing/components.md) pages call by name |
| `bloodydocs.reference` | [API reference pages](./customize/api-reference.md) made from Blood code |
| `bloodydocs.cli` | The program that [starts a new site](./quick-start.md) |

## Before you build on it

- Bloodydocs is at version 0.1.0, and names may still change.
- Blood has no package registry, so a site carries a copy of the framework or
  [points to its Git repository](./quick-start.md#in-a-project-you-have).
- The repository does not state a license yet. Ask its owner before you ship the code as part of yours.
