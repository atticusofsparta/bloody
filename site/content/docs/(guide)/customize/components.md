---
title: Your own components
description: A component is a Blood function from what the page wrote to HTML. Write one, name it, and every page can call it.
icon: package
keywords: [custom component]
---

The [built-in components](../writing/components.md) are ordinary ones, and a custom component works the same way.

## Write one

A component takes a `bloody.Props` and answers HTML.

```blood title="docs/components.blood" deps=bloody
namespace docs

/// `:pkg[md]`: the name of one of Blood's packages, linked to its source.
pub fn pkg(p: bloody.Props) -> str {
    let name = bloody.html.escape(p.label)
    let root = "https://github.com/anomalyco/blood/tree/v0.0.26/pkg"
    "<a href=\"$root/$name\"><code>$name</code></a>"
}
```

Give it a name in the site:

```blood title="docs/main.blood" cont
namespace docs

pub fn site() -> bloody.Site {
    bloody.Site {
        title: "Tidy",
        theme: bloody.ui.theme(),
        components: [
            bloody.Component { name: "pkg", render: docs.pkg, inline: true },
        ],
    }
}

pub fn main() -> u8 needs { bloody.System } { bloody.run(docs.site()) }
```

Now every page can call it. This site does:

:::demo
Pages are parsed by :pkg[md], and code is colored by :pkg[syntax].
:::

`render` has to be a function with a name: Blood does not store a closure in a field.

## What it is given

| Field | Holds |
|---|---|
| `p.title` | The text in brackets, `[Label]`, as HTML, with the Markdown in it rendered. For showing it |
| `p.label` | The same as it was written. For an attribute, or to compare it |
| `p.target` | The address in parentheses: `(address)` |
| `p.attr("tone")` | The value of `tone` in the braces, or empty |
| `p.has("open")` | Whether `open` is in the braces, with a value or without |
| `p.body` | The content as HTML |
| `p.source` | The content as the page wrote it |
| `p.parts` | The content divided into [parts](#parts), each with a `title`, a `label`, a `target`, a `body`, and `attr` and `has` |
| `p.name` | The name it was called by, for one function with several names |

`label`, `target` and the settings are text. Pass them through `bloody.html.escape` on their way into HTML.
`title` and `body` are HTML already.

What a component answers is finished like the rest of the page: a `<pre><code class="language-blood">` block gets
its colors, headings get addresses, and a link to a `.md` file becomes the page's address. An `id` that something
before it on the page has gets a number, and so does the `name` of a run of `<details>`, when it starts with `bd-`: a
component can be called twice with the same content.

## Kinds of component

`Component` has a few settings besides `name` and `render`:

| Setting | What it makes |
|---|---|
| none | A block, `:::name`, or a line, `::name` |
| `inline: true` | One that is written inside a line: `:name[Label]` |
| `part: "tab"` | A block whose content is divided at `::tab[Label]` lines |
| `raw: true` | One that reads its content itself, from `p.source` |
| `fence: true` | One that is also called by [a code block](#code-blocks) in the language of its name |
| `contents: true` | One that is given the page's headings, in `p.headings` |
| `view: true` | One that shows a [live view](../writing/live-views.md): `p.source` is the view's code |
| `markdown: ...` | What it is [in plain Markdown](#in-plain-markdown) |

[The reference](/docs/api/components) has the whole list.

### A block with content

This one puts its content in a frame, with the label over it:

```blood title="docs/components.blood" deps=bloody
namespace docs

/// `:::frame[Title]`: its content in a box.
pub fn frame(p: bloody.Props) -> str {
    "<section class=\"frame\"><p class=\"frame-title\">${p.title}</p>\n${p.body}</section>\n"
}
```

### Parts

Each `::part[Label]` line in the block starts a part. What comes before the first one is in `p.body`.

```blood title="docs/components.blood" deps=bloody
namespace docs

/// `:::timeline` with `::on[2026-12-28]` lines: what happened, day by day.
pub fn timeline(p: bloody.Props) -> str {
    let out = std.bytes.Bytes.new()
    out.push_str("<dl class=\"timeline\">\n")
    for part in p.parts {
        out.push_str("<dt>")
        out.push_str(part.title)
        out.push_str("</dt><dd>")
        out.push_str(part.body)
        out.push_str("</dd>\n")
    }
    out.push_str("</dl>\n")
    out.to_str() ?? ""
}

pub fn components() -> Vec<bloody.Component> {
    [bloody.Component { name: "timeline", render: docs.timeline, part: "on" }]
}
```

`Bytes` with `push_escaped` makes one string in place of many, which is how the built-in components are written.

### Code blocks

With `raw` and `fence`, a component takes over a language. The code is in `p.source`, and what follows the language is in the
settings. `mermaid` is one of these: a drawing in place of the code.

```blood title="docs/components.blood" deps=bloody
namespace docs

/// A block of `keys` code: one shortcut in each line, as `Ctrl+K  Search`.
pub fn keys(p: bloody.Props) -> str {
    let out = std.bytes.Bytes.new()
    out.push_str("<ul class=\"keys\">\n")
    for line in p.source.trim().split("\n") {
        let gap = line.find("  ") ?? line.len()
        out.push_str("<li><kbd>")
        bloody.html.push_escaped(mut out, line[..gap].clone())
        out.push_str("</kbd>")
        bloody.html.push_escaped(mut out, line[gap..].trim())
        out.push_str("</li>\n")
    }
    out.push_str("</ul>\n")
    out.to_str() ?? ""
}

pub fn components() -> Vec<bloody.Component> {
    [bloody.Component { name: "keys", render: docs.keys, raw: true, fence: true }]
}
```

### An example of something

A component that shows an example puts `data-example` on the element around it. The headings in there stay out of the page's contents and get no
address, and search leaves its text out.

## Replace a built-in one

A component of yours with the name of a built-in one is used in its place, on every page:

```blood title="docs/components.blood" deps=bloody
namespace docs

pub fn note(p: bloody.Props) -> str { "<aside>${p.body}</aside>" }

pub fn components() -> Vec<bloody.Component> {
    [bloody.Component { name: "note", render: docs.note }]
}
```

## Report a mistake

When a page calls a component in a way that cannot work, answer `bloody.problem` in place of the HTML.

```blood title="docs/components.blood" deps=bloody
namespace docs

/// `::video[Title](/clip.mp4)`
pub fn video(p: bloody.Props) -> str {
    if p.target.len() == 0 {
        return bloody.problem("`::video` needs an address: `::video[Title](/clip.mp4)`.")
    }
    let src = bloody.html.escape(p.target)
    let title = bloody.html.escape(p.label)
    "<video controls src=\"$src\" title=\"$title\"></video>"
}

test "a video without an address is a problem" {
    let page = bloody.markdown.render("::video[Intro]\n", bloody.markdown.Options {
        components: [bloody.Component { name: "video", render: docs.video }],
    })
    assert page.problems.len() == 1
}
```

`dev` shows the message in the page, where the component is. `build` stops and names the file and the line, so the mistake
does not reach your readers.

## In plain Markdown

Pages are also published [as Markdown](../language-models.md) for programs. There a component of yours is replaced by its
content, or by what its `markdown` function answers. That one is given the content and the parts as Markdown, and not
as HTML:

```blood title="docs/components.blood" deps=bloody
namespace docs

pub fn frame(p: bloody.Props) -> str { "<section>${p.body}</section>" }

pub fn frame_markdown(p: bloody.Props) -> str { "**${p.label}**\n\n${p.body}" }

pub fn components() -> Vec<bloody.Component> {
    [bloody.Component {
        name: "frame",
        render: docs.frame,
        markdown: .Some(docs.frame_markdown),
    }]
}
```

## Style it

Use class names of your own, and put their CSS in `Site.style`. With [the theme's
properties](../../ui/theme/index.md#your-own-css), it follows light and dark:

```css
.frame { border: 1px solid var(--bd-line); border-radius: var(--bd-radius-card); padding: 1rem; }
.frame-title { color: var(--bd-muted); }
```

A component that needs a script can add one to the theme's, which runs on every page:

```blood deps=bloody
let theme = bloody.ui.theme()
theme.script.push("\ndocument.querySelectorAll('.frame').forEach(function (el) { el.tabIndex = 0; });\n")
```

With a script like this one, every page is loaded anew. Without any, a click on a link to another page of the docs only
changes the article, which is faster. A script can say that it follows such a change. It then does its work again on `bd-arrive`, whose
target is the new article:

```blood deps=bloody
let theme = bloody.ui.theme()
theme.script.push(bloody.ui.in_place(r#"(function () {
  function start(el) { el.querySelectorAll('.frame').forEach(function (one) { one.tabIndex = 0; }); }
  document.addEventListener('bd-arrive', function (e) { start(e.target); });
  start(document);
})();"#))
```

### Components that a script adds

A built page has the scripts of the components on it, and no others. When your script adds a component later, fire the same event on the
element that is new:

```js
box.innerHTML = await (await fetch('/parts/prices.html')).text()
box.dispatchEvent(new CustomEvent('bd-arrive', { bubbles: true }))
```

Tabs, pictures and diagrams in it then work. A script that the page did not have is fetched.

The stylesheet of a built site has no rules for components that none of its pages and scripts name. The build cannot know of HTML that comes from
elsewhere. If such a component arrives, the browser's console names the classes that had been left out, and the page fetches the
whole stylesheet, so the component is without its style for a moment. To have everything from the start, say so:

- for the site, with `whole_assets: true` in `bloody.Site`, or `"wholeAssets": true` in `bloody.json`
- for one page, with the attribute `data-bd-whole` on any element in it, such as `<div id="prices" data-bd-whole></div>`

This is about names that start with `bd-` or `tk-`. The rules for class names of your own always stay. `dev` leaves nothing out, so look at such a page
in a build too.

## Test it

A component is a function, so a test can call it:

```blood title="docs/components_tests.blood" deps=bloody
namespace docs

fn frame(p: bloody.Props) -> str { "<section>${p.body}</section>" }

test "a frame holds its content" {
    let html = frame(bloody.Props { label: "Note", body: "<p>Hi</p>" })
    assert html == "<section><p>Hi</p></section>"
}
```
