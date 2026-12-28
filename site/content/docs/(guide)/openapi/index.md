---
title: OpenAPI
description: Make pages about an HTTP API from the file that describes it.
icon: globe
---

`bloodydocs.openapi` reads an OpenAPI file, version 3.0 or 3.1, in JSON or YAML, and gives each operation a page: its parameters, its body and its answers as rows that open, and beside them the request as code and an example of the answer.

Two examples are part of this site. [Shelter API](shelter/index.md) has a page for each operation. [Files of this site](this-site/index.md) has one page for all of them, and a panel that sends the request.

## Add an API

Add `bloodydocs.openapi` to the `deps` of your `package.blood`, and call `add` before `bloodydocs.run`:

```blood title="main.blood"
pub fn main() -> u8 needs { bloodydocs.System } {
    let mine = site()
    bloodydocs.openapi.add(mut mine, "openapi/shelter.yaml", "shelter", bloodydocs.openapi.Options {})
    bloodydocs.run(mine)
}
```

The first text is the file, seen from where the program runs. The second is the folder of the content its pages go in, here `/docs/shelter`. Name that folder in the `pages` of the `meta.json` above it, as you would name a folder of files.

The file is read when the site starts. A `$ref` to another file is not followed: bundle the files into one first. What is wrong with the file stands on the API's first page, and `build` stops because of it.

## Settings

::type[bloodydocs.openapi.Options]

## The panel that sends requests

With `playground: true` each page has a button that opens a form. It is filled in with the examples of the file, and it sends nothing until the reader presses Send. The request goes straight from the reader's browser to your API, so:

- The API has to allow the site's address to call it, with the header `Access-Control-Allow-Origin`. Without it the browser keeps the answer to itself, and the panel explains this.
- Tokens and passwords stay in the page. They are not stored, and they are gone when the reader leaves.
- A page cannot set cookies for another site, so an API that is let into with a cookie cannot be tried here.
