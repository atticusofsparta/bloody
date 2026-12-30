---
title: Markdown engine
description: Render a page to HTML with its headings, links and search sections, call your own components, or turn it into plain Markdown.
icon: markdown
---

`bloody.markdown.render` takes a text and answers everything that a docs page needs from it. It reads no files.

```blood deps=bloody
test "a page is rendered" {
    let page = bloody.markdown.render("## Install [#get-it]\n\nSee [usage](./usage.md).\n", bloody.markdown.Options {
        base_url: "/docs",
        file: "install.md",
    })
    assert page.toc[0].id == "get-it"
    assert page.toc[0].text == "Install"
    assert page.links == ["/docs/usage"]
    assert page.html.contains("<a href=\"/docs/usage\">usage</a>")
}
```

::type[bloody.markdown.Rendered]

`site.render(source, index)` does it for a page of a site, with the options filled in.

It reads everything that [the guides](../(guide)/writing/markdown.md) describe, and [AsciiDoc](../(guide)/writing/asciidoc.md) when
`file` ends in `.adoc` or `.asciidoc`. `math: true` in its options turns on `$...$`. An error in a page is not a failure: it is in
`problems`, and shown in the HTML where it is.

## Components

The engine knows how a component is called, and not what any of them does. Hand it the ones you want:

```blood deps=bloody
namespace docs

fn shout(p: bloody.Props) -> str { "<strong>${p.title}!</strong>" }

test "a component of your own" {
    let page = bloody.markdown.render("Very :shout[loud].\n", bloody.markdown.Options {
        components: [bloody.Component { name: "shout", render: docs.shout, inline: true }],
    })
    assert page.html.contains("Very <strong>loud!</strong>.")
}
```

[Your own components](../(guide)/customize/components.md) explains all that they can do. `bloody.ui.components()` is the list
of [the built-in ones](../(guide)/writing/components.md).

## Code

Code blocks are highlighted while the page is rendered, so no script is needed for the colors. To highlight a text yourself:

```blood deps=bloody
test "code is highlighted" {
    let html = bloody.highlight.lines("let x = 1", "blood")
    assert html.contains("<span class=\"tk-k\">let</span>")
}
```

Color these classes in your stylesheet, or add `bloody.ui.CODE_STYLE`, which also styles titles, tabs and marked
lines:

| Class | What it is on |
|---|---|
| `tk-k` `tk-s` `tk-n` | Keywords, strings, numbers |
| `tk-t` `tk-f` `tk-c` | Types, functions, comments |
| `bd-code` | The `<figure>` around a block |
| `bd-line` | Each line |

Footnotes, formulas and rows written as `<details>` have classes of their own, and `bloody.ui.PROSE_STYLE` is the stylesheet for
them. What only pages in AsciiDoc hold is in `bloody.ui.ASCIIDOC_STYLE`.

## As plain Markdown

`bloody.markdown.to_markdown` answers the page without anything that only this engine reads, for [language
models](../(guide)/language-models.md) and other programs:

```blood deps=bloody
test "a callout becomes a quote" {
    let text = bloody.markdown.to_markdown(":::tip\nKeep a copy.\n:::\n", bloody.markdown.Options {})
    assert text == "> **Tip**\n>\n> Keep a copy.\n"
}
```
