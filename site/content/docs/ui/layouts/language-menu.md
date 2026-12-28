---
title: Language menu
description: The same page in every language of the site.
---

:::frame[Language menu]{site=window page="/docs/guide/install" part=".bd-sidebar .bd-languages" open=".bd-sidebar .bd-languages" height=500}
```blood deps=bloodydocs
fn tongues(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    bloodydocs.theme.language_menu(site, src, view.spot(src))
}
```
:::

It shows once `Site.locales` has two languages. The example's guide is written in both, so choose the other one.

```blood deps=bloodydocs
let site = bloodydocs.Site {
    title: "Tidy",
    theme: bloodydocs.theme.standard(),
    locales: [bloodydocs.Locale.of("en"), bloodydocs.Locale.of("de")],
}
```

A page that is not translated yet is listed too, and is shown in the site's first language.

## Keyboard and screen readers

Each row is a link that says its language in that language, and carries the code, so that a screen reader pronounces it right.
:kbd[Down] and :kbd[Up] go through the rows, and :kbd[Esc] closes the menu.

## Restyle it

| Class | What it is |
|---|---|
| `.bd-languages` | The menu |
| `.bd-option` | A row. `aria-current="true"` on this language |

## Replace it

It is a part of `sidebar_end` and of `header`. `site.language_choices(src, at.url)` answers the languages as values, each with a
`name`, a `url` and whether it is `current`.
