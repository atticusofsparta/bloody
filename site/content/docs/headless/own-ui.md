---
title: Bring your own UI
description: A complete docs UI in one file, with a sidebar, contents, search and dark mode, drawn by your own functions.
icon: pencil
---

A UI is a value of the type `bloodydocs.Theme`. It has three functions, for a page, for a [route](../(guide)/customize/pages.md) and
for an address that leads nowhere, and with them a stylesheet, a script and the components that pages can call.

Each function is given the site and the content, and answers a whole HTML document. The core does the rest: it calls them for every page,
serves what they answer, checks the links in it and writes the files.

## A whole one

This is a docs UI with a sidebar, a list of headings, links to the next page, search, and light and dark. Save it beside your `main.blood`:

```blood title="docs/ui.blood" deps=bloodydocs
namespace docs

priv const STYLE: str = """
    :root { color-scheme: light dark; font: 1rem/1.6 system-ui, sans-serif; }
    body { display: grid; grid-template-columns: 15rem minmax(0, 44rem) 12rem; gap: 3rem; margin: 2rem; }
    nav ul { list-style: none; margin: 0 0 1rem; padding-left: .75rem; }
    nav a, .bd-anchor { color: inherit; text-decoration: none; }
    .bd-anchor { opacity: .4; margin-left: .4rem; }
    [aria-current] { font-weight: 600; }
    figure { margin: 1rem 0; }
    pre { overflow-x: auto; padding: 1rem; background: light-dark(#f4f4f4, #1c1c1c); }
    .tk-k { color: light-dark(#b3123b, #ff7a90); } .tk-s { color: light-dark(#14684a, #8fd9a8); } .tk-c { opacity: .6; }
    @media (max-width: 60rem) { body { display: block; } }
    """

priv const SCRIPT: str = """
    var box = document.querySelector('input'), found = document.querySelector('#found');
    var search = bloodydocsSearch(box.dataset.index);
    box.addEventListener('input', function () {
      search.load().then(function () {
        found.innerHTML = '';
        search.query(box.value, { limit: 8 }).forEach(function (hit) {
          var link = document.createElement('a'), row = document.createElement('li');
          link.href = hit.url;
          link.textContent = hit.heading ? hit.page + ': ' + hit.heading : hit.page;
          row.append(link);
          found.append(row);
        });
      });
    });
    """

/// The UI, to hand to `Site.theme`.
pub fn ui() -> bloodydocs.Theme {
    let script = bloodydocs.search.SCRIPT.clone()
    script.push(SCRIPT)
    bloodydocs.Theme { page: docs.page, style: STYLE.clone(), script, ..bloodydocs.Theme.plain() }
}

priv fn page(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    let page = src.pages[view.index]
    let title = bloodydocs.html.escape(page.title)
    let head = site.head_tags(page.title, page.description, page.url)
    let css = site.asset_url("bloodydocs.css")
    let js = site.asset_url("bloodydocs.js")
    let index = site.asset_url("search.json")
    let reload = if view.dev { "<script>${bloodydocs.RELOAD_SCRIPT}</script>" } else { "" }
    let out = std.bytes.Bytes.new()
    out.push_str("<!doctype html>\n<html lang=\"${site.lang}\">\n<head><meta charset=\"utf-8\"><title>$title</title>\n")
    out.push_str("<meta name=\"viewport\" content=\"width=device-width\">\n$head<link rel=\"stylesheet\" href=\"$css\"></head>\n")
    out.push_str("<body>\n<nav><input type=\"search\" aria-label=\"Search\" data-index=\"$index\"><ul id=\"found\"></ul>\n")
    push_tree(mut out, src.sidebar(page.url), page.url)
    out.push_str("</nav>\n<main><h1>$title</h1>\n${view.body.html}<p>")
    let (_before, after) = src.neighbors(view.index)
    if after is .Some(next) { push_link(mut out, src.pages[next].url, src.pages[next].title, "") }
    out.push_str("</p></main>\n<nav aria-label=\"On this page\"><ul>")
    for heading in view.body.toc {
        out.push_str("<li>")
        push_link(mut out, "#${heading.id}", heading.text, "")
    }
    out.push_str("</ul></nav>\n<script src=\"$js\" defer></script>$reload\n</body></html>\n")
    out.to_str() ?? ""
}

priv fn push_tree(mut out: std.bytes.Bytes, nodes: Vec<bloodydocs.Node>, here: str) {
    out.push_str("<ul>")
    for node in nodes {
        out.push_str("<li>")
        match node {
            bloodydocs.Node.Page { name, url, .. } => push_link(mut out, url, name, here)
            bloodydocs.Node.Folder { name, url, children, .. } => {
                if url.len() > 0 { push_link(mut out, url, name, here) } else { bloodydocs.html.push_escaped(mut out, name) }
                push_tree(mut out, children, here)
            }
            bloodydocs.Node.Separator { name, .. } => bloodydocs.html.push_escaped(mut out, name)
        }
    }
    out.push_str("</ul>")
}

priv fn push_link(mut out: std.bytes.Bytes, url: str, text: str, here: str) {
    out.push_str("<a href=\"")
    bloodydocs.html.push_escaped(mut out, url)
    out.push_str(if url == here { "\" aria-current=\"page\">" } else { "\">" })
    bloodydocs.html.push_escaped(mut out, text)
    out.push_str("</a> ")
}
```

Hand it to the site:

```blood title="docs/main.blood" cont
namespace docs

pub fn main() -> u8 needs { bloodydocs.System } {
    bloodydocs.run(bloodydocs.Site { title: "Tidy", theme: docs.ui() })
}
```

`dev`, `build` and `check` work as they do with the standard theme. The pages that `bloodydocs new` writes call components, such as
`:::tip`, which this UI does not have. `check` names them: take them out, or [add ours](#only-the-components).

## What yours has to do

- **Put in the text.** `view.body.html` is the page's Markdown as HTML.
- **Load the stylesheet and the script** from `site.asset_url`. The names are always `bloodydocs.css` and `bloodydocs.js`, and
  the address changes with the content.
- **Reload.** With `view.dev`, add `bloodydocs.RELOAD_SCRIPT`, or `dev` cannot refresh the page.
- **Draw a route and a missing page** as well, once you need more than the plain ones above: `route` and `not_found`.

## Use some of ours

Our UI is made of pieces, and each is a function you can call: the page tree, the section menu, the search dialog, the list of headings,
the links to the next page. All of them take the site, the content and `view.spot(src)`, which says where the reader is.

This page has a document of its own around four of ours:

```blood title="docs/ui.blood" deps=bloodydocs
namespace docs

pub fn ui() -> bloodydocs.Theme {
    let theme = bloodydocs.theme.standard()
    theme.page = docs.page
    theme.style.push("body { display: grid; grid-template-columns: 15rem minmax(0, 44rem); gap: 3rem; padding: 2rem; }")
    theme
}

priv fn page(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    let page = src.pages[view.index]
    let at = view.spot(src)
    let title = bloodydocs.html.escape(page.title)
    let head = site.head_tags(page.title, page.description, page.url)
    let css = site.asset_url("bloodydocs.css")
    let js = site.asset_url("bloodydocs.js")
    let reload = if view.dev { "<script>${bloodydocs.RELOAD_SCRIPT}</script>" } else { "" }
    let search = bloodydocs.theme.search_button(site, src, at)
    let dialog = bloodydocs.theme.search_dialog(site, src, at)
    let tree = bloodydocs.theme.page_tree(site, src, at)
    let after = bloodydocs.theme.neighbors(site, src, at)
    let out = std.bytes.Bytes.new()
    out.push_str("<!doctype html>\n<html lang=\"${site.lang}\">\n<head><meta charset=\"utf-8\"><title>$title</title>\n")
    out.push_str("$head<link rel=\"stylesheet\" href=\"$css\"><script>${bloodydocs.theme.THEME_SCRIPT}</script></head>\n")
    out.push_str("<body>\n<aside>$search$tree</aside>\n")
    out.push_str("<main class=\"bd-prose\"><h1>$title</h1>\n${view.body.html}$after</main>\n")
    out.push_str("$dialog<script src=\"$js\" defer></script>$reload\n</body></html>\n")
    out.to_str() ?? ""
}
```

It takes the stylesheet, the script and the components from the standard theme, since the pieces need them. `THEME_SCRIPT` has to be in the
`<head>`: it sets light or dark before anything is drawn, and shows the pieces that need JavaScript, such as the search button. [The API](/docs/api/theme)
lists every piece. To change one piece and keep the rest of our layout, name it in [the theme's options](../ui/theme/options.md).

### Only the components

To give the UI at the top of this page the components that pages call, add them with their style and script:

```blood deps=bloodydocs
let ui = bloodydocs.Theme.plain()
ui.components = bloodydocs.components.all()
ui.style.push(bloodydocs.theme.TOKENS)
ui.style.push(bloodydocs.components.CODE_STYLE)
ui.style.push(bloodydocs.components.STYLE)
ui.script.push(bloodydocs.components.CODE_SCRIPT)
ui.script.push(bloodydocs.components.SCRIPT)
```

Start from `docs.ui()` there, in place of `Theme.plain()`. The components draw with [custom
properties](../ui/theme/index.md#your-own-css), such as `--bd-accent`. `TOKENS` defines them all, and yours can come after it.
