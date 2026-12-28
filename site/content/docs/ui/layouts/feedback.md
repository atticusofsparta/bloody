---
title: Feedback
description: Asks under each page whether it helped, and takes the answer to where you work.
---

:::frame[Feedback]{site=window page="/docs/guide/install" part=".bd-feedback" height=600}
```blood deps=bloodydocs
fn asked(site: bloodydocs.Site, src: bloodydocs.Source, view: bloodydocs.View) -> str {
    bloodydocs.theme.feedback(site, src, view.spot(src))
}
```
:::

Press an answer to see the rest of the form. Nothing is sent before the reader presses its last button.

## Where it goes

`Site.feedback` says so, and without it nothing is asked.

| Value | What the button does |
|---|---|
| `.Issue { label: "docs" }` | Opens a new issue in `Site.github`, filled in, for the reader to send |
| `.Discussion { category: "ideas" }` | Opens a new discussion there |
| `.Post { url: "/feedback" }` | Sends JSON to an address of yours |

```blood deps=bloodydocs
let site = bloodydocs.Site {
    title: "Tidy",
    theme: bloodydocs.theme.standard(),
    github: "https://github.com/example/tidy",
    feedback: .Issue { label: "docs" },
}
```

`.Post` sends one object, and any answer from 200 to 299 is a success:

```json
{ "page": "/docs/install", "title": "Install", "lang": "en", "helpful": true, "message": "" }
```

## Keyboard and screen readers

The answers are two buttons under one question, and the pressed one says so. A press opens the rest: a field and the button
that sends. What came of it is announced, and a message that could not be sent stays in the field. Without
JavaScript the form is not shown.

## Restyle it

| Class | What it is |
|---|---|
| `.bd-feedback` | The form. `data-sent` once it was sent |
| `.bd-feedback-more` | What an answer opens |

The words are in `Site.labels`.

## Replace it

`Options.article_end` takes what goes under the text, as on [Previous and next](./neighbors.md#replace-it).
`site.feedback_form(page)` answers what a form of your own needs: the address, and whether to open or to send.
