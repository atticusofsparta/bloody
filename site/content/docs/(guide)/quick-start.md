---
title: Quick start
description: Start a site on Linux, macOS or Windows, change a page and build the files to publish.
icon: rocket
---

After this page you have a docs site running on your machine. It takes a few minutes, and most of them go
to installing Blood.

:::steps
### Install Blood

Blood makes programs with Clang, 16 or newer: `sudo apt install clang` on Ubuntu and Debian, `xcode-select --install` on
macOS. Then install Blood 0.0.19:

```sh
curl -fsSLO https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh
sh install.sh --version 0.0.19
export PATH="$HOME/.blood/bin:$PATH"
```

Put the last line into `~/.bashrc` or `~/.zshrc` too. `blood --version` should answer. [Blood's own
site](https://blood-lang.org) has more about the language, and which systems it runs on.

:::warning[On Windows]
Do all of this inside WSL, in a folder under your Linux home such as `~/code`. Under `/mnt/c`, Blood's
package cache cannot set the file permissions it needs.
:::

### Get Bloodydocs

You need a copy of the Bloodydocs repository. Build its command once, from the repository's folder:

```console
$ blood build bloodydocs.cli.main -o bloodydocs
ok: built bloodydocs.cli.main -> bloodydocs
```

### Start a site

`new` writes a site to a folder that is new or empty.

```console
$ ./bloodydocs new ../my-docs --title "My project"
bloodydocs: wrote a site to ../my-docs/. To see it:

  cd ../my-docs
  blood build docs.main -o docs/docs
  cd docs
  ./docs dev

Its pages are in ../my-docs/docs/content/docs.
```

### Run it

```console
$ cd ../my-docs
$ blood build docs.main -o docs/docs
ok: built docs.main -> docs/docs
$ cd docs
$ ./docs dev
bloodydocs: serving http://localhost:3000/docs
bloodydocs: pages reload when content changes; press Ctrl+C to stop
```

The first build downloads the packages of Blood that the framework uses. Open the address it prints.

### Change a page

Open `docs/content/docs/index.md` in your editor, change a sentence and save. The page in the browser
reloads.

Add a file, `docs/content/docs/install.md`:

```md title="docs/content/docs/install.md"
---
title: Install
description: Get My project onto your computer.
---

Download it, then run it.
```

It is in the sidebar as soon as you save it.

### Build it

Stop the server with :kbd[Ctrl+C]. `check` looks for mistakes, and `build` writes the site.

```console
$ ./docs check
bloodydocs: 4 pages, and nothing wrong with them, in 0 ms
$ ./docs build
bloodydocs: wrote 4 pages and 8 search records to out/ in 2 ms
```

`out` is the site. [Put it on any host](./deploy.md) that serves files.
:::

Content is read while the program runs, so a changed page needs no new build of the program. Build it
again after a change to a `.blood` file.

## In a project you have

A site needs three of the framework's packages: `bloodydocs`, `bloodydocs.components` and
`bloodydocs.theme`. Blood has no package registry, so they come from a copy or from Git.

### A copy

This is what `new` does: the packages are in your project, in a workspace beside your code, and you
can read and change them. Copy the `packages` folder of a site that `new` made into your project, and its
`docs` folder too, then name both in `workspace.blood`:

```blood file=workspace.blood title="workspace.blood"
Workspace {
    members: [".", "docs", "packages/*"]
}
```

Run `blood pkg lock`, and carry on from [Run it](#run-it). To move to a newer Bloodydocs, copy the
packages again.

### From Git

Blood can also fetch the packages from the repository, at a tag. Make a `docs` folder with a
`package.blood`:

```blood file=package.blood title="docs/package.blood"
Package {
    name: "docs"
    entry: "docs.main"
}
```

Then add each package from inside that folder. `OWNER/REPO` stands for the repository on GitHub, whose address is not
public yet, and `TAG` for one of its tags:

```sh
blood pkg add github:OWNER/REPO@TAG --path packages/bloodydocs \
  --name bloodydocs --caps Clock,Env,Fs,Net,Process,Stdio
blood pkg add github:OWNER/REPO@TAG --path packages/components \
  --name bloodydocs.components --caps Clock,Env,Fs,Net,Process,Stdio
blood pkg add github:OWNER/REPO@TAG --path packages/theme \
  --name bloodydocs.theme --caps Clock,Env,Fs,Net,Process,Stdio
```

`--caps` approves what they may touch: files, the network for
the dev server, the clock, the terminal, the environment, and Git for the days pages changed. The
components and the theme touch nothing themselves, but Blood asks for the same list on every package that uses
one with access.

The `docs` folder is then a project of its own, with its own `package.lock`, and your code does not depend on
the framework. Write `docs/main.blood` as on [the first page](./index.md), and a page in
`docs/content/docs/index.md`.
