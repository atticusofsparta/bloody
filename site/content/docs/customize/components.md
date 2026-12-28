---
title: Your own components
description: A component is a Blood function from what the page wrote to HTML. Write one, name it, and every page can call it.
---

The [built-in components](../writing/components.md) are ordinary ones: each is a function in
`bloodydocs.components`, listed by name. Yours work the same way.

## Write one

A component takes a `bloodydocs.Props` and returns HTML.

```blood title="docs/components.blood"
namespace docs

/// `:pkg[md]`: the name of one of Blood's packages, linked to its source.
pub fn pkg(p: bloodydocs.Props) -> str {
    let name = bloodydocs.html.escape(p.label)
    "<a href=\"https://github.com/anomalyco/blood/tree/v0.0.19/pkg/$name\"><code>$name</code></a>"
}
```

Give it a name in the site:

```blood title="docs/main.blood"
bloodydocs.run(bloodydocs.Site {
    title: "My project",
    components: [
        bloodydocs.Component { name: "pkg", render: docs.pkg, inline: true },
    ],
})
```

Now every page can call it. This site does:

:::demo
Pages are parsed by :pkg[md], and code is colored by :pkg[syntax].
:::

`render` is the function itself, named by its full path. It has to be a named function: Blood
does not let a closure be stored in a field.

## What a component is given

:::fields
/// The name the component was called by. One function can serve several names.
pub name: str
/// The text in brackets.
pub label: str
/// The address in parentheses.
pub target: str
/// What was written in braces. Read it with `p.attr("key")` and `p.has("flag")`.
pub attrs: Vec<Attr>
/// The content, already rendered to HTML.
pub body: str
/// The content as it was written.
pub source: str
/// The content divided at the part lines. Each part has its own `label`, `target`, `attrs` and `body`.
pub parts: Vec<Part>
:::

`p.attr("tone")` is the value written for `tone`, or empty. `p.has("open")` is true when
`open` was written, with a value or without. In the braces, `.wide` adds to the `class`
attribute and `#top` sets `id`.

`label`, `target` and the attributes are the page's own text: pass them through
`bloodydocs.html.escape` on the way into HTML. `body` is HTML already.

## How a component is declared

:::fields
/// The name pages call it by.
pub name: str
/// The function that renders it.
pub render: fn(Props) -> str
/// The name of the `::` lines that divide the content into parts.
pub part: str = ""
/// Hands the content over as it was written and does not render it.
pub raw: bool = false
/// Is written inside a line of text, as `:name[Label]`, and not as a block.
pub inline: bool = false
/// Its label names one of the site's live views, whose Blood source arrives in `source`.
pub view: bool = false
:::

### A block with content

With nothing else set, a component is a block. `p.body` is its content as HTML and `p.source`
is the same content as the page wrote it. The `demo` component on these pages uses both:

```blood
/// `:::demo`: shows its content twice, as it is written and as it renders.
pub fn demo(p: bloodydocs.Props) -> str {
    let source = bloodydocs.html.escape(p.source.trim())
    "<div class=\"demo\">\n<pre><code class=\"language-md\">$source</code></pre>\n<div class=\"demo-result\">\n${p.body}\n</div>\n</div>\n"
}
```

What a component returns is finished like the rest of the page. A
`<pre><code class="language-blood">` block is highlighted, headings get their anchors, and an
`<a href="...">` to a `.md` file becomes that page's address.

### Parts

`part: "tab"` makes each `::tab[Label]` line inside the block start a new part. The built-in
`tabs` is this function, declared with `part: "tab"`:

```blood
pub fn tabs(p: bloodydocs.Props) -> str {
    let out = std.bytes.Bytes.new()
    out.push_str("<div class=\"bd-tabs\">\n")
    for part in p.parts {
        out.push_str("<div class=\"bd-tab\" data-label=\"")
        bloodydocs.html.push_escaped(mut out, part.label)
        out.push_str("\">\n")
        out.push_str(part.body)
        out.push_str("\n</div>\n")
    }
    out.push_str("</div>\n")
    out.to_str() ?? ""
}
```

Content before the first part line stays in `p.body`.

### Raw content

`raw: true` is for a component that reads its content itself, like `files` and `fields`.
Nothing inside it is treated as Markdown or as a component; the text arrives in `p.source`.
To render some of it as Markdown, call `bloodydocs.markdown.to_html`.

### Inline

`inline: true` makes the component one that is written inside a line: `:name[Label]`. It gets
a `label`, a `target` and `attrs`, and no content.

### A live view

`view: true` is for a component that shows one of the site's [live views](../writing/live-views.md),
like the built-in `ui`. Its label is the view's name and `p.source` is the view's Blood
source. A page that names a view the site lacks is reported before the component is called.

## Replace a built-in

A component of yours with a built-in's name is used in its place. To change how every note on
the site looks, name your own function `note`:

```blood
bloodydocs.Component { name: "note", render: docs.my_note }
```

## Report a mistake

When a page calls a component wrongly, return `bloodydocs.problem` in place of the HTML.

```blood
pub fn video(p: bloodydocs.Props) -> str {
    if p.target.len() == 0 {
        return bloodydocs.problem("`::video` needs an address: `::video[Title](/clip.mp4)`.")
    }
    let src = bloodydocs.html.escape(p.target)
    let title = bloodydocs.html.escape(p.label)
    "<video controls src=\"$src\" title=\"$title\"></video>"
}
```

The dev server shows the message in the page, where the component is. `build` stops and
prints the page's file and the message, so a mistake cannot reach the built site.

## Style it

Give the component's HTML class names of your own and put the CSS in `Site.style`. The
[theme's properties](./theme.md#the-properties) keep it in step with light and dark.

```blood
style: ".demo { border: 1px solid var(--bd-line); border-radius: 4px; }",
```

## Test it

A component is a function, so a test can call it with a `Props` it makes itself.

```blood
test "pkg links to the package's source" {
    let html = pkg(bloodydocs.Props { label: "md" })
    assert html.contains("/pkg/md\"")
}
```

To test it through a page, render Markdown with the component listed. `problems` holds what
any component reported.

```blood
let page = bloodydocs.markdown.render("See :pkg[syntax].\n", bloodydocs.markdown.Options {
    components: docs.components(),
})
assert page.problems.len() == 0
```
