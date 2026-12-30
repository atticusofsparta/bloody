---
title: Languages
searchTitle: Translated pages in a headless site - Bloody
description: Load every language of a site, and find the translations of a page.
icon: globe
---

[The guide](../(guide)/writing/languages.md) shows how translations are written. For a program or a UI, each language is
a `Source` of its own, with the same addresses after its prefix.

| Call | What it answers |
|---|---|
| `site.load_all()` | A source for each of `site.locales`, in that order |
| `site.in_language("de")` | The site as that language sees it: `lang`, `labels` and `docs_url` |
| `site.lang_of(url)` | The language of an address |
| `source.alternates(index)` | The page in every language, for a menu |
| `site.languages(url)` | The same, for a route |

A page that is not translated is there too, with the text of the default language and `page.fallback` set. Mark it in your UI with
`page.lang`, as in `<article lang="en">`, so that browsers and screen readers read it right.

::type[bloody.Alternate]

## The words of your UI

Every text the interface shows can come from `site.labels`, which holds the words of the language being drawn. [All of
them](../(guide)/reference/site.md#words) have an English default, and `bloody.Labels.of("de")` has them in one of the languages that
come with the core. `bloody.right_to_left(site.lang)` says when a document needs `dir="rtl"`.
