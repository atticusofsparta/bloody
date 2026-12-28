---
title: Pages drawn by Blood
description: Draw a home page, or any page that is not Markdown, with a Blood function.
icon: window
keywords: [landing page]
---

A route is an address whose HTML comes from a function, not from Markdown. A home page is one.

```blood title="docs/home.blood" deps=bloodydocs
namespace docs

/// The page at `/`.
pub fn home(site: bloodydocs.Site, src: bloodydocs.Source) -> str {
    let docs = site.docs_url()
    let out = std.bytes.Bytes.new()
    out.push_str("<section class=\"home\">\n<h1>Sort any folder in one command</h1>\n")
    out.push_str("<a class=\"bd-button\" href=\"$docs\">Read the docs</a>\n<ul>\n")
    for page in src.pages {
        out.push_str("<li><a href=\"")
        bloodydocs.html.push_escaped(mut out, page.url)
        out.push_str("\">")
        bloodydocs.html.push_escaped(mut out, page.title)
        out.push_str("</a></li>\n")
    }
    out.push_str("</ul>\n</section>\n")
    out.to_str() ?? ""
}
```

```blood title="docs/main.blood" cont
namespace docs

pub fn main() -> u8 needs { bloodydocs.System } {
    bloodydocs.run(bloodydocs.Site {
        title: "Tidy",
        theme: bloodydocs.theme.standard(),
        routes: [bloodydocs.Route {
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

To write a part of it in Markdown, call `bloodydocs.markdown.render` and use the `html` it answers.

## Pages from data

A route has one address. For many pages that your program makes, such as one for each release, write Markdown in the program
and hand it over as [files](../../headless/source.md#pages-from-somewhere-else). They are then in the sidebar and in search like the
others.
