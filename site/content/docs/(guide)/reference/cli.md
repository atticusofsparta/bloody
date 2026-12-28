---
title: Command line
description: The commands of a site's program, and the one that starts a new site.
icon: terminal
---

A program that calls `bloodydocs.run` takes these commands. Start it in the folder that holds the content folder, `docs` in a
project that `bloodydocs new` made.

```console
$ ./docs help
usage: <program> <command> [options]

commands:
  dev       serve the site and reload its pages when the content changes
  build     write the site as static files
  check     look for content errors, broken links and wrong components, and write nothing
  preview   serve the files `build` wrote
  help      show this text

options:
  --port N         the port `dev` and `preview` listen on
                   (default 3000, or the next one that is free)
  --host           let other machines on the network reach `dev` or `preview`;
                   --host=ADDRESS listens on that address only
  --out FOLDER     where `build` writes and `preview` reads (default: the site's `out`)

An option's value can also follow `=`, as in --port=4000.
```

`-p` is short for `--port`, and `-o` for `--out`.

## dev

Reads the pages from the disk when they are asked for, and reloads the open ones when a file of the content, `public` or the live
views changes. It keeps the reader's place in the page.

When the content cannot be read, for a typo in a `meta.json` say, the page shows what is wrong and where until it is
fixed. Broken links are printed in the terminal a moment after a change.

### Change the port

The server uses port 3000, or the next one that is free. To choose one yourself: `./docs dev --port 4000`.

### After a change to the program

After a change to a `.blood` file, stop it and build the program again. In one step, from the `docs` folder:

```sh
blood run docs.main -- dev
```

:::warning[On a network]
Without `--host`, only your own computer reaches the server. With it, anyone on your network can read the site while it
runs.
:::

## check

Prints every problem with its file, and for a link the line too. It writes nothing. [What it looks for](../deploy.md#check-it).

## build

Makes the same checks, then writes the site. Nothing is written when there is a problem.

## preview

Serves the folder that `build` wrote, with `404.html` for addresses that lead nowhere.

## Exit status

| Status | Means |
|---|---|
| `0` | All went well |
| `1` | Something is wrong with the site, or it could not be written or served |
| `2` | The command or an option was not understood |

## bloodydocs new

The `bloodydocs` program has one command. [The quick start](../quick-start.md) shows how to build it.

```console
$ ./bloodydocs --help
usage: bloodydocs new <folder> [options]

Writes a docs site into <folder>, which has to be new or empty: a Blood workspace with the
framework's packages, a program that is the site, and its first pages.

options:
  --title TEXT    the site's title (default: the folder's name)
  --from FOLDER   the Bloodydocs checkout to copy the packages from
                  (default: the one this program is run in)
```

It never writes to a folder that has something in it.

## Scripts

These are in the `scripts` folder of the repository. Copy that folder into your project to use them there.

| Script | What it does |
|---|---|
| `scripts/ui-views.sh docs` | Compiles the [live views](../writing/live-views.md) of the site in `docs` |
| `scripts/reference.sh docs` | Captures your code for [the API reference](../blood-code.md) |
| `scripts/wsl.sh COMMAND` | On Windows, runs a command on a copy of the project inside WSL |
