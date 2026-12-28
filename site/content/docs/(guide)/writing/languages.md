---
title: Languages
description: Write the site in more than one language, with an address, a sidebar and a search index for each.
icon: globe
---

## One language that is not English

Set the language, and the words the theme uses:

```blood deps=bloodydocs
let site = bloodydocs.Site {
    title: "Tidy",
    theme: bloodydocs.theme.standard(),
    lang: "de",
    labels: bloodydocs.Labels {
        search: "Suche",
        on_this_page: "Auf dieser Seite",
        previous: "Zurück",
        next: "Weiter",
    },
}
```

What you leave out stays in English. [`Labels`](../reference/site.md#words) lists every word.

## Several languages

Name them in `locales`, the default one first:

```blood deps=bloodydocs
let site = bloodydocs.Site {
    title: "Tidy",
    theme: bloodydocs.theme.standard(),
    locales: [
        bloodydocs.Locale { code: "en", name: "English" },
        bloodydocs.Locale { code: "de", name: "Deutsch", labels: bloodydocs.Labels { search: "Suche" } },
    ],
}
```

Then put a translation beside its page, with the language before the ending, or in a folder named after the
language:

| File | Address |
|---|---|
| `install.md` | `/docs/install` |
| `install.de.md` or `de/install.md` | `/de/docs/install` |
| `guides/meta.json` | names the folder in English |
| `guides/meta.de.json` or `de/guides/meta.json` | names it in German |

Choose one of the two ways. The same page twice in one language stops the build.

The readers of each language get:

- the default language's page where a translation is missing, marked as being in that language
- a menu that leads to the same page in another language
- a search index of their own
- a layout from right to left, for languages that are written so
- `hreflang` links between translations, for search engines

A link to `./install.md` leads to the translation that the reader is in.

A [route](../customize/layouts.md#a-page-drawn-by-blood) is drawn once for each language. Its function finds
the current one in `site.lang`.

## What is not translated

Some words have one value for the whole site: the title, the description, the links, the banner and the footer of
`Site`, and the title of a route. So do the words that components write themselves, such as "Note" over a callout without
a title of its own. Give each callout a title to avoid that.
