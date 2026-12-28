---
title: Deploying
description: A build is a folder of static files. Put it on any host that serves files.
---

## Build

```sh
./site build
```

:::files
out/
  index.html          Sends the reader on to /docs
  404.html
  docs/
    index.html
    quick-start/
      index.html
  assets/
    bloodydocs.css
    bloodydocs.js
    search.json
  llms.txt
  llms-full.txt
:::

Everything in the `public` folder is copied into `out` as it is. Reference those files from
the root: `public/logo.png` is `/logo.png`.

`--out DIR` writes somewhere else for one build. `Site.out` changes it for good.

## Serving from a subpath

A site that is not at the root of its host, such as `https://you.github.io/project/`, sets
`root`. Every address the site writes gets the prefix; the files in `out` stay where they are.

```blood
bloodydocs.Site {
    title: "My project",
    root: "/project",
}
```

## Docs at the root

To serve the docs at `/` and not `/docs`, clear `base_url`:

```blood
bloodydocs.Site {
    title: "My project",
    base_url: "",
}
```

## Hosts

Any static host works: upload `out`. The host should serve `404.html` for addresses that
match nothing, and `docs/quick-start/index.html` for `/docs/quick-start`. GitHub Pages,
Cloudflare Pages and Netlify do both without configuration.
