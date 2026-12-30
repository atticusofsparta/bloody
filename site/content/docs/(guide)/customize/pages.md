---
title: Pages drawn by Blood
description: Draw a home page, or any page that is not Markdown, with a Blood function.
icon: window
keywords: [landing page]
---

A route is an address whose HTML comes from a function, not from Markdown. A home page is one.

```blood title="docs/home.blood" deps=bloody
namespace docs

/// The page at `/`.
pub fn home(site: bloody.Site, src: bloody.Source) -> str {
    let docs = site.docs_url()
    let out = std.bytes.Bytes.new()
    out.push_str("<section class=\"home\">\n<h1>Sort any folder in one command</h1>\n")
    out.push_str("<a class=\"bd-button\" href=\"$docs\">Read the docs</a>\n<ul>\n")
    for page in src.pages {
        out.push_str("<li><a href=\"")
        bloody.html.push_escaped(mut out, page.url)
        out.push_str("\">")
        bloody.html.push_escaped(mut out, page.title)
        out.push_str("</a></li>\n")
    }
    out.push_str("</ul>\n</section>\n")
    out.to_str() ?? ""
}
```

```blood title="docs/main.blood" cont
namespace docs

pub fn main() -> u8 needs { bloody.System } {
    bloody.run(bloody.Site {
        title: "Tidy",
        theme: bloody.ui.theme(),
        routes: [bloody.Route {
            url: "/",
            title: "Tidy",
            description: "Sorts folders.",
            render: docs.home,
        }],
        style: ".home { max-width: 60rem; margin: 4rem auto; padding: 0 1rem; }",
    })
}
```

The theme puts the site's header and footer around it. `bare: true` leaves both out, for a page that is all yours. Without
a route for `/`, that address leads to the docs.

The function is given the site and every loaded page, so the page can list or count them. Its links are checked
like those of any page. [This site's home page](/) is a route.

To write a part of it in Markdown, call `bloody.markdown.render` and use the `html` it answers.

## For search and for programs

A page of the docs is in search, and programs can read it as Markdown. The site cannot know what a function draws, so a route says it in a second
one:

```blood nocheck
bloody.Route {
    url: "/pricing",
    title: "Pricing",
    description: "What each plan has.",
    updated: "2026-12-30",
    render: docs.pricing,
    markdown: .Some(docs.pricing_text),
}
```

`docs.pricing_text` takes the same two arguments and answers Markdown. Search then finds the page and its headings, `/pricing.md` has the text,
`llms.txt` leads there, and [the MCP server](../language-models.md) can read it. A heading in the Markdown leads to the `id` that these words have
as a heading of a page, such as `#for-teams` for "For teams".

In search such a page comes after those of the docs, since that is where a reader searches.

`updated` is the day for the sitemap. When both functions should say the same, write the text once and draw it with `bloody.markdown.render`.

## Pages from data

A route has one address. For many pages that your program makes, such as one for each release, write Markdown in the program
and hand it over as [files](../../headless/source.md#pages-from-somewhere-else). They are then in the sidebar and in search like the
others.
