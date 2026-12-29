---
title: Bring your own UI
description: A complete docs UI in one file, with a sidebar, contents and search, drawn by your own functions.
icon: pencil
---

A UI is a value of the type `bloody.Theme`. It has three functions, for a page, for a [route](../(guide)/customize/pages.md) and
for an address that leads nowhere, and with them a stylesheet, a script and the components that pages can call.

Each function is given the site and the content, and answers a whole HTML document. The core does the rest: it calls them for every page,
serves what they answer, checks the links in it and writes the files.

## A whole one

This UI has the tree of pages, the way to the page, its headings, the pages before and after, and search. It uses the core and nothing else:

::include(../../../../examples/own-ui/ui.blood){title="ui.blood"}

The file is `examples/own-ui/ui.blood` in the repository, and this page includes it from there. Its tests run with ours, and we have used it in
a browser. It is bare on purpose, with one line of CSS.

To start from it, save it beside your `main.blood`, change `own_ui` in it to `docs`, and hand it to the site:

```blood title="docs/main.blood" deps=bloody with=own-theme
namespace docs

pub fn main() -> u8 needs { bloody.System } {
    bloody.run(bloody.Site { title: "Tidy", theme: docs.theme() })
}
```

`dev`, `build` and `check` work as they do with the standard theme. The pages that `new.blood` writes call components, such as
`:::tip`, which this UI does not have. `check` names them: take them out, or [add ours](#only-the-components).

## What yours has to do

- **Put in the text.** `view.body.html` is the page's Markdown as HTML.
- **Load the stylesheet and the script** from `site.asset_url`. The names are always `bloody.css` and `bloody.js`, and
  the address changes with the content.
- **Show an edit.** With `view.dev`, add `bloody.RELOAD_SCRIPT`. It puts a changed text into the open page, and loads the page again when
  anything around the text changed. Put what hangs on the text, such as a list of its headings, into `bloody.live_part(html, view.dev)`:
  then it changes in place too. A script of yours hears of new blocks as the event `bd-arrive`, on an element around them, and then
  of `bd-page` on `document`.
- **Draw a route and a missing page** as well: `route` and `not_found`.
- **State the character set and the viewport** in the `<head>`. Without `<meta name="viewport" content="width=device-width">` a phone shows
  the page small.
- **Name icons of your own** in `Theme.icons`. A page that names an icon which is neither there nor in `bloody.ICONS` is reported.

## Use some of ours

Our UI is made of pieces, and each is a function you can call: the page tree, the section menu, the search dialog, the list of headings,
the links to the next page. All of them take the site, the content and `view.spot(src)`, which says where the reader is.

This page has a document of its own around four of ours:

```blood title="docs/ui.blood" deps=bloody
namespace docs

pub fn ui() -> bloody.Theme {
    let theme = bloody.ui.theme()
    theme.page = docs.page
    theme.style.push("body { display: grid; grid-template-columns: 15rem minmax(0, 44rem); gap: 3rem; padding: 2rem; }")
    theme
}

priv fn page(site: bloody.Site, src: bloody.Source, view: bloody.View) -> str {
    let page = src.pages[view.index]
    let at = view.spot(src)
    let title = bloody.html.escape(page.title)
    let head = site.head_tags(page.title, page.description, page.url)
    let css = site.asset_url("bloody.css")
    let js = site.asset_url("bloody.js")
    let more = if view.dev { "<script>${bloody.RELOAD_SCRIPT}</script>" } else { bloody.PAGE_SCRIPTS }
    let search = bloody.ui.search_button(site, src, at)
    let dialog = bloody.ui.search_dialog(site, src, at)
    let tree = bloody.ui.page_tree(site, src, at)
    let after = bloody.ui.neighbors(site, src, at)
    let out = std.bytes.Bytes.new()
    out.push_str("<!doctype html>\n<html lang=\"${site.lang}\">\n<head><meta charset=\"utf-8\"><title>$title</title>\n")
    out.push_str("$head<link rel=\"stylesheet\" href=\"$css\"><script>${bloody.ui.THEME_SCRIPT}</script></head>\n")
    out.push_str("<body>\n<aside>$search$tree</aside>\n")
    out.push_str("<main class=\"bd-prose\"><h1>$title</h1>\n${view.body.html}$after</main>\n")
    out.push_str("$dialog<script src=\"$js\" defer></script>$more\n</body></html>\n")
    out.to_str() ?? ""
}
```

It takes the stylesheet, the script and the components from the standard theme, since the pieces need them. `PAGE_SCRIPTS` is the place for
[the scripts that only this page needs](#send-only-what-a-page-needs). `THEME_SCRIPT` has to be in the
`<head>`: it sets light or dark before anything is drawn, and shows the pieces that need JavaScript, such as the search button. [The API](/docs/api/ui-layouts)
lists every piece. To change one piece and keep the rest of our layout, name it in [the theme's options](../ui/theme/options.md).

### Only the components

To give the UI at the top of this page the components that pages call, add them with their style and script:

```blood deps=bloody
let ui = bloody.Theme.plain()
ui.components = bloody.ui.components()
ui.style.push(bloody.ui.TOKENS)
ui.style.push(bloody.ui.CODE_STYLE)
ui.style.push(bloody.ui.COMPONENT_STYLE)
ui.style.push(bloody.ui.PROSE_STYLE)
ui.script.push(bloody.ui.CODE_SCRIPT)
ui.script.push(bloody.ui.COMPONENT_SCRIPT)
```

Start from `docs.theme()` there, in place of `Theme.plain()`. The components draw with [custom
properties](../ui/theme/index.md#your-own-css), such as `--bd-accent`. `TOKENS` defines them all, and yours can come after it.

## Send only what a page needs

A theme that says nothing about it sends its whole stylesheet and script to every page. These let `build` leave something out:

| In the theme | What it does |
|---|---|
| `prefixes` | How the theme's class names start, such as `my-`. The stylesheet loses the rules for names of these that no page and no script has |
| `page_scripts` | Scripts that only some pages need, each with the class names it is for |

```blood deps=bloody
let theme = bloody.Theme.plain()
theme.prefixes = ["my-"]
theme.page_scripts = [bloody.PageScript {
    name: "tabs",
    marks: ["my-tabs"],
    script: "document.querySelectorAll('.my-tabs').forEach(function (tabs) { tabs.tabIndex = 0; });",
}]
```

Every document that links `bloody.js` needs `bloody.PAGE_SCRIPTS` after it, which `build` replaces with links to the scripts for what is on the
page. If one document is without it, all of them go into `bloody.js`. Leave it out with `view.dev`: the dev server has everything on every page.
