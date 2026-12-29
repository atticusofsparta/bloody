---
title: Project layout
description: What each file of a site is for, and which ones to commit.
icon: folder
---

This is what `bloody new my-docs` writes, with the files a site often adds later.

:::files
my-docs/
  workspace.blood         Names the packages in this project
  package.lock            The exact versions of Blood's packages
  .gitignore
  README.md
  packages/               A copy of the framework {closed}
    bloody/
    openapi/
    reference/
    ui/
  docs/
    package.blood         What your site's program depends on
    main.blood            Your site {highlight}
    content/docs/
      meta.json           The order of the sidebar
      index.md            Becomes /docs
      writing.md          Becomes /docs/writing
      guides/
        meta.json
        first.md          Becomes /docs/guides/first
    public/               Pictures and other files, copied as they are
    ui/                   Live views
    out/                  What `build` wrote
:::

`packages/reference` and `packages/openapi` are there for the day you want API pages, for [Blood code](./blood-code.md)
or for [an HTTP API](./openapi/index.md). Delete them if you never do.

## Where the program runs

A site's program looks for `content/docs`, `public`, `ui` and `out` in the folder it is started in. That is why
the commands say `cd docs` first. From another folder it finds no pages and says so:

```console
$ docs/docs check
bloody: content/docs: is not there, so the site has no pages. Write the first one in `content/docs/index.md`: `# Welcome` on a line of its own, and some text under it
```

Each of those folders is a field of [`Site`](./reference/site.md): `content`, `public_dir`, `ui` and `out`.

## What to commit

Commit everything but these, which the `.gitignore` leaves out:

| Left out | Why |
|---|---|
| `.blood/` | Blood's cache and the packages it fetched |
| `docs/docs` | The compiled program |
| `docs/out/` | The built site |
| `.bloody/` | Compiled [live views](./writing/live-views.md) |

`package.lock` belongs in the repository. With it, every machine builds the same site.

## A bigger program

`main.blood` can hold the whole site. When it grows, put your components, routes and styles in files beside
it. Files of one folder that start with the same `namespace` are one program, so nothing has to be
imported.

:::files
docs/
  main.blood              The `Site`, and `main`
  components.blood        Your own components
  home.blood              A home page
  components_tests.blood  Run by `blood test`
:::

Every `.blood` file in a package is compiled, one inside `content` too. Give an example that should only be shown
another ending, such as `.blood.txt`.
