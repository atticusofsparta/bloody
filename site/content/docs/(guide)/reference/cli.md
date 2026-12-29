---
title: Command line
description: The commands of the program bloody and of a site in Blood, and the one that starts a new site.
icon: terminal
---

`bloody` runs in the folder that holds `bloody.json`:

```console
$ bloody help
usage: bloody <command> [options]

commands:
  new FOLDER  start a site in a new folder
  dev         serve the site and reload its pages when something changes
  build       write the site as static files
  check       look for content errors, broken links and wrong components, and write nothing
  preview     serve the files `build` wrote
  eject       turn bloody.json into a program in Blood, for components of your own
  schema      write the JSON Schema of bloody.json, for editors
  help        show this text

options:
  --port N         the port `dev` and `preview` listen on
                   (default 3000, or the next one that is free)
  --host           let other machines on the network reach `dev` or `preview`;
                   --host=ADDRESS listens on that address only
  --out FOLDER     where `build` writes and `preview` reads (default: the site's `out`)
  --version        show which release this is

`new` and `eject` have options of their own: see `bloody new --help` and `bloody eject --help`.
Every command but `new` runs in the folder that holds bloody.json.
```

## In a site written in Blood [#in-blood]

[A site in Blood](../site-in-blood.md) is a program that calls `bloody.run`, and takes `dev`, `build`, `check` and `preview` itself. Start
it in the site's folder, the one that holds `main.blood` and `content`. What follows `--` goes to the program:

```console
$ blood run -- help
usage: <program> <command> [options]

commands:
  dev       serve the site and show in the open pages what you save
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

`-p` is short for `--port`, and `-o` for `--out`. These pages say `blood run -- check` in some places: with a `bloody.json`, that is
`bloody check`.

## dev

Reads the pages from the disk when they are asked for, and puts what you save into those that are open. The rest of such a page stays
as you have it: where you are, the rows you opened, the tab you chose. The page loads again, at the same place, when more than its text
changed: a title, which is in the sidebar too, a file in `public`, or a live view. A change to `bloody.json`, or to a file
that it names, shows at once too.

Linux tells the server when a file changes. On other systems, and in a Windows folder that you use from WSL, the server looks at the
files itself while a page is open. A new page can take a second to show there.

When the content cannot be read, for a typo in a `meta.json` say, the page shows what is wrong and where until it is
fixed. Broken links are printed in the terminal a moment after a change.

### Change the port

The server uses port 3000, or the next one that is free. To choose one yourself: `bloody dev --port 4000`.

### After a change to the program

After a change to a `.blood` file, stop it with :kbd[Ctrl+C] and start it again. `blood run` compiles what has changed first.

### Without Blood

`blood build -o site` makes a program of its own, for a machine without Blood. It takes the same commands: `./site dev`.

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

## new

Writes a site to a folder that is new or empty: `bloody.json`, three pages, a `README.md` and a `.gitignore`. It needs no network.

| Option | What it does |
|---|---|
| `--title TEXT` | The site's title. Without it, one is made of the folder's name |
| `--blood` | Writes a program in Blood in place of `bloody.json`, as [`new.blood`](#newblood) does. It takes the options `--repository` and `--from` of that one |

## eject

Turns `bloody.json` into the program in Blood that writes the same site: see [A site in Blood](../site-in-blood.md#from-a-site-you-have).
It writes `main.blood` and `package.blood`, fetches the packages, and then deletes `bloody.json`. When there is a `main.blood` or a
`package.blood` already, it writes nothing.

## schema

Prints the JSON Schema of `bloody.json`, the one at `https://bloodydocs.com/bloody.schema.json`, for an editor without a network.

## new.blood

One file that starts a site. It is a program that needs nothing but Blood, and Blood runs it without a project around it.
[Read it](https://github.com/madster456/bloody/blob/v0.2.0/new.blood) before you run it: it writes a site to a folder that is new
or empty, runs `blood pkg lock` there to fetch Bloody, and writes nowhere else.

```console
$ curl -fsSLO https://raw.githubusercontent.com/madster456/bloody/v0.2.0/new.blood
$ blood new.blood --help
usage: blood new.blood <folder> [options]

Writes a docs site into <folder>, which has to be new or empty: a program that is the site, its
first pages, and a package.blood that takes Bloody from Git.

options:
  --title TEXT      the site's title (default: the folder's name)
  --repository URL  the Git repository to take Bloody from, such as a fork
  --from FOLDER     copy Bloody's packages out of this checkout into the site instead, where you
                    can change them
```

The address names a release, and the site gets the packages of that release. In a checkout of Bloody, this is the same program:

```sh
blood run bloody.cli.main -- new --blood ../my-docs
```

:::note[In a folder with Blood code]
Blood compiles every `.blood` file of a project, so do not leave `new.blood` in one. Save it elsewhere, with
`curl -fsSL -o /tmp/new.blood` and the address, and run `blood /tmp/new.blood docs`.
:::

### When the packages cannot be fetched

The site is written first, so nothing is lost. What Blood says is above the last lines, and `blood pkg lock` in the site's folder
tries again.

| Blood says | Do this |
|---|---|
| `Could not resolve host` | Connect to the network |
| `Git revision 'refs/tags/...' not found` | Look for a typing error in `--repository`, or whether that fork has the release's tag |
| `toolchain 0.0.26 is not installed` | Install that version with `blood toolchain install`. In a terminal, Blood offers to do it for you |

## Scripts

These are in the `scripts` folder of the repository. They work on the project they are run in, so you can leave them in a checkout:

```sh
git clone --branch v0.2.0 https://github.com/madster456/bloody ../bloody
../bloody/scripts/ui-views.sh docs
```

| Script | What it does |
|---|---|
| `scripts/ui-views.sh docs` | Compiles the [live views](../writing/live-views.md) of the site in the folder `docs`, or `.` for the one you are in |
| `scripts/reference.sh docs` | Captures your code for [the API reference](../blood-code.md) |
| `scripts/wsl.sh COMMAND` | On Windows, runs a command on a copy of the project inside WSL |
