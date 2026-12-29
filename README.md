# Bloody

![The word Bloody over a red horizon drawn in square pixels](site/public/card.png)

Bloody is the docs framework built on [Blood](https://github.com/anomalyco/blood): a headless core, and a docs UI that you can take, change
or replace. You write Markdown and state what your site is in a few lines of Blood, and it builds a folder of static files.

[bloodydocs.com](https://bloodydocs.com) has the documentation, and is made with it. If you know Fumadocs, it is that idea without React or
Node.

## Start a site

<!-- The start: these commands, and nothing around them, change with `bloody new`. -->

You need Blood 0.0.19 and Clang 16 or newer, on Linux or macOS. On Windows, use WSL and keep your
project in a folder under your Linux home. Run this in a copy of this repository:

```console
$ blood build bloody.cli.main -o bloody
$ ./bloody new ../my-docs --title "My project"
$ cd ../my-docs
$ blood build docs.main -o docs/docs
$ cd docs
$ ./docs dev
```

<!-- End of the start. -->

The [quick start](https://bloodydocs.com/docs/quick-start) goes on from there, and shows how to add Bloody to a project you have.

## What a site is

A small Blood program that describes the site and hands it to `bloody.run`:

```blood
namespace docs

pub fn main() -> u8 needs { bloody.System } {
    bloody.run(bloody.Site {
        title: "My project",
        theme: bloody.ui.theme(),
    })
}
```

The program serves the pages while you write them, checks them, and builds the files to publish. The pages are Markdown, with components
that you call by name:

```md
---
title: Install
description: Get My project onto your computer.
---

:::tip
It is one file. To remove it, delete that file.
:::
```

## What comes with it

- Highlighted code, footnotes, math, tabs, callouts, cards, steps, file trees, diagrams and more, and components of your own as Blood
  functions
- A UI with light and dark, four layouts, and pages that work on a phone and without JavaScript
- The core without any of that, for [a UI of your own](https://bloodydocs.com/docs/headless/own-ui)
- Search that is built with the site and runs in the browser
- Several languages, and several versions, in one site
- API pages made from the comments and signatures in Blood code, or from an OpenAPI file
- `llms.txt`, and every page as Markdown
- `check`, which finds broken links, missing pictures and misspelt settings before you publish

## The packages

| Package | What it is |
|---|---|
| [`bloody`](packages/bloody) | The headless core: content, Markdown, search, the dev server, the build |
| [`bloody.ui`](packages/ui) | The docs UI: layouts, components, and the theme that joins them |
| [`bloody.reference`](packages/reference) | API pages from Blood code |
| [`bloody.openapi`](packages/openapi) | API pages from an OpenAPI file |
| [`bloody.cli`](packages/cli) | The program that starts a new site |

[`examples/own-ui`](examples/own-ui) is a docs UI in one file, on the core alone.

## What to know first

- Bloody is a community project, and not made by the people who make Blood. For the language itself, see
  [blood-lang.org](https://blood-lang.org).
- Blood is pre-alpha. Each version of Bloody is written for one version of Blood, and names may still change.
- [Coming from Fumadocs](https://bloodydocs.com/docs/coming-from-fumadocs) lists what there is not.

[Working on Bloody](CONTRIBUTING.md) explains how to build and test this repository.

## License

[MIT](LICENSE). The fonts of bloodydocs.com and a few other parts have licenses of their own, which
[the notices](THIRD-PARTY-NOTICES.md) list.
