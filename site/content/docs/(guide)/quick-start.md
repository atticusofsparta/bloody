---
title: Quick start
description: Start a site on Linux, macOS or Windows, change a page and build the files to publish.
icon: rocket
---

After this page you have a docs site running on your machine. It takes a few minutes, and most of them go
to installing Blood.

## Set it up

:::steps
### Install Blood

Bloody is written for one version of Blood, 0.0.26 now. Blood needs Clang, 16 or newer:

- **Linux**, on x86-64 or arm64. On Ubuntu 24.04: `sudo apt install clang git curl`. The Clang of Ubuntu 22.04 is too old.
- **macOS** 15 or newer, on Apple Silicon. `xcode-select --install` brings Clang and Git.

Then install that version:

```sh
curl -fsSL https://blood-lang.org/install.sh | sh -s -- --version 0.0.26
export PATH="$HOME/.blood/bin:$PATH"
```

Put the last line into `~/.bashrc` or `~/.zshrc` too. `blood --version` should answer. [Blood's own
README](https://github.com/anomalyco/blood/tree/v0.0.26#get-started) has more about the systems it runs on.

We have tested Bloody on Linux on x86-64 only, on Ubuntu inside WSL.

:::warning[On Windows]
Do all of this inside WSL, in a folder under your Linux home such as `~/code`. Under `/mnt/c` it works too, but slowly:
building bloodydocs.com takes a fifth of a second in the Linux home, and more than six seconds there.

Blood's own build for Windows is experimental, and Bloody has not been tested with it. To try it in PowerShell, write `curl.exe`
instead of `curl`: in older versions `curl` is another command.
:::

### Start a site

```sh
curl -fsSLO https://raw.githubusercontent.com/madster456/bloody/v0.1.0/new.blood
blood new.blood my-docs
```

The first line downloads one file of Blood code, [which you can read first](https://github.com/madster456/bloody/blob/v0.1.0/new.blood). The
second runs it: it writes a site to the new folder `my-docs`, then fetches Bloody's packages with Git. It writes nowhere else, and
never to a folder that has something in it.

```console
$ blood new.blood my-docs --title "My project"
bloody: wrote a site to my-docs; Blood fetches its packages
pkg: 9 verified dependencies
bloody: ready. To see it:

  cd my-docs
  blood run -- dev

Its pages are in my-docs/content/docs.
```

If the packages cannot be fetched, [the command line](./reference/cli.md#when-the-packages-cannot-be-fetched) says what to do.

### Run it

```console
$ cd my-docs
$ blood run -- dev
bloody: serving http://localhost:3000/docs
bloody: pages reload when content changes; press Ctrl+C to stop
```

The first run compiles the framework, which takes some ten seconds. After that it starts at once. Open the address it prints.

### Change a page

Open `content/docs/index.md` in your editor, change a sentence and save. The page in the browser
reloads.

Add a file, `content/docs/install.md`:

```md title="content/docs/install.md"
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
$ blood run -- check
bloody: 4 pages, and nothing wrong with them, in 1 ms
$ blood run -- build
bloody: wrote 4 pages and 8 search records to out/ in 6 ms
```

`out` is the site. [Put it on any host](./deploy.md) that serves files.
:::

Content is read while the program runs. After a change to a `.blood` file, stop it and start it again.

## In a project you have

In the project's folder:

```sh
curl -fsSL -o /tmp/new.blood \
  https://raw.githubusercontent.com/madster456/bloody/v0.1.0/new.blood
blood /tmp/new.blood docs
```

The folder `docs` is then a project of its own, with its own `package.lock`, and your code does not depend on the framework. Go on from
[Run it](#run-it), with `cd docs`. This works in a Blood project and in any other. The file goes to `/tmp` because Blood would compile it
with your code.

## Move to another release

The two `tag` lines in `package.blood` name the release. Change both, then run `blood pkg lock`. If the release is for another
version of Blood, change `toolchain` too, and Blood offers to download that version.

## Change the framework itself

`--from` copies the packages out of a checkout of Bloody into `packages/`, and the site uses those:

```sh
git clone --branch v0.1.0 https://github.com/madster456/bloody
blood bloody/new.blood my-docs --from bloody
```
