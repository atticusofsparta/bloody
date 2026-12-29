---
title: Page actions
description: Copies the page as Markdown, opens it as text, in an assistant or in the editor, and leads to the repository.
---

:::frame[Page actions]{site=window page="/docs/guide/install" part=".bd-split" open=".bd-split .bd-menu" height=520 size=272x213 small=272x244}
```blood nocheck
bloody.ui.page_actions(site, src, view.spot(src))
```
:::

Every page is also served as Markdown, at its address with `.md` after it. The button copies that text, components
included in a form that reads well without them.

## Settings

| Setting | What it does |
|---|---|
| `Options.actions: false` | Leaves all of it out |
| `Options.assistants: false` | Leaves out Claude and ChatGPT |
| `Site.origin` | The address of the site, which those two need |
| `Site.edit_url` | Adds the link to edit the page |
| `Site.github` | Adds the button to the repository, after the menu |

On pages without these actions, such as the home page, the button to the repository is among the icons of the header or the sidebar.

The links to assistants hand over a question with the page's address in it. Nothing is sent before a reader follows one.

## Keyboard and screen readers

:kbd[Tab] goes to the button, to the menu, and to the repository. In the menu :kbd[Down] and :kbd[Up] go through the rows and
:kbd[Esc] closes it. The button says when the text was copied, or that it could not be.

## Restyle it

| Class | What it is |
|---|---|
| `.bd-split` | The two buttons |
| `.bd-copy-page` | The one that copies. `data-state` is `done` or `failed` for a moment |
| `.bd-split .bd-menu` | The menu |
| `.bd-repo` | The button to the repository |

## Replace it

Switch it off with `actions: false`, and put your own beside the title in `Options.article_top`. `site.markdown_url(page.url)` is the address of the
page's Markdown.
