---
title: Markdown engine
description: Render a page to HTML with its headings, links and search sections, call your own components, or turn it into plain Markdown.
icon: markdown
---

`bloodydocs.markdown.render` takes a text and answers everything that a docs page needs from it. It reads no files.

```blood deps=bloodydocs
test "a page is rendered" {
    let page = bloodydocs.markdown.render("## Install [#get-it]\n\nSee [usage](./usage.md).\n", bloodydocs.markdown.Options {
        base_url: "/docs",
        file: "install.md",
    })
    assert page.toc[0].id == "get-it"
    assert page.toc[0].text == "Install"
    assert page.links == ["/docs/usage"]
    assert page.html.contains("<a href=\"/docs/usage\">usage</a>")
}
```

::type[bloodydocs.markdown.Rendered]

`site.render(source, index)` does it for a page of a site, with the options filled in.

It reads everything that [the guides](../(guide)/writing/markdown.md) describe. `math: true` in its options turns on `$...$`. An error in a page is not a failure: it is in
`problems`, and shown in the HTML where it is.

## Components

The engine knows how a component is called, and not what any of them does. Hand it the ones you want:

```blood deps=bloodydocs
namespace docs

fn shout(p: bloodydocs.Props) -> str { "<strong>${p.title}!</strong>" }

test "a component of your own" {
    let page = bloodydocs.markdown.render("Very :shout[loud].\n", bloodydocs.markdown.Options {
        components: [bloodydocs.Component { name: "shout", render: docs.shout, inline: true }],
    })
    assert page.html.contains("Very <strong>loud!</strong>.")
}
```

[Your own components](../(guide)/customize/components.md) explains all that they can do. `bloodydocs.components.all()` is the list
of [the built-in ones](../(guide)/writing/components.md).

## Code

Code blocks are highlighted while the page is rendered, so no script is needed for the colors. To highlight a text yourself:

```blood deps=bloodydocs
test "code is highlighted" {
    let html = bloodydocs.highlight.lines("let x = 1", "blood")
    assert html.contains("<span class=\"tk-k\">let</span>")
}
```

Color these classes in your stylesheet, or add `bloodydocs.components.CODE_STYLE`, which also styles titles, tabs and marked
lines:

| Class | What it is on |
|---|---|
| `tk-k` `tk-s` `tk-n` | Keywords, strings, numbers |
| `tk-t` `tk-f` `tk-c` | Types, functions, comments |
| `bd-code` | The `<figure>` around a block |
| `bd-line` | Each line |

Footnotes, formulas and rows written as `<details>` have classes of their own, and `bloodydocs.components.PAGE_STYLE` is the stylesheet for
them.

## As plain Markdown

`bloodydocs.markdown.to_markdown` answers the page without anything that only this engine reads, for [language
models](../(guide)/language-models.md) and other programs:

```blood deps=bloodydocs
test "a callout becomes a quote" {
    let text = bloodydocs.markdown.to_markdown(":::tip\nKeep a copy.\n:::\n", bloodydocs.markdown.Options {})
    assert text == "> **Tip**\n>\n> Keep a copy.\n"
}
```
