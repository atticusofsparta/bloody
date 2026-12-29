---
title: Project layout
description: What each file of a site is for, and which ones to commit.
icon: folder
---

This is what `bloody new` writes, with the files a site often adds later.

:::files
my-docs/
  bloody.json             Your site {highlight}
  .gitignore
  README.md
  AGENTS.md               For coding agents: how to work on the site
  content/docs/
    meta.json             The order of the sidebar
    index.md              Becomes /docs
    writing.md            Becomes /docs/writing
    guides/
      meta.json
      first.md            Becomes /docs/guides/first
  public/                 Pictures and other files, copied as they are
  out/                    What `build` wrote
:::

[A site in Blood](./site-in-blood.md) has these in place of `bloody.json`:

:::files
my-docs/
  package.blood           The release of Bloody, and what it may touch
  package.lock            The exact commit of every package
  main.blood              Your site {highlight}
  ui/                     Live views
:::

Where a page of these docs names a file such as `docs/main.blood`, the site is in the folder `docs` of a project, and yours may have
another name.

## Where the program runs

The site's folder is the one with `bloody.json` or `main.blood`. Start `bloody` or `blood run` there, because the program looks for
`content/docs`, `public`, `ui` and `out` in the folder it is started in. In another one it stops and says so:

```console
$ cd content
$ bloody check
bloody: there is no bloody.json here; it is in `..`. Run `cd ..` first
```

Each of those folders is a field of [`Site`](./reference/site.md): `content`, `public_dir`, `ui` and `out`. In
[`bloody.json`](./reference/settings.md) they are `content`, `publicDir` and `out`.

## What to commit

Commit everything but these, which the `.gitignore` leaves out:

| Left out | Why |
|---|---|
| `.blood/` | Blood's own files, when there are any |
| `.bloody/` | Compiled [live views](./writing/live-views.md) |
| `out/` | The built site |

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
