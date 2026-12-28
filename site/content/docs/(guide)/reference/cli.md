---
title: Command line
description: The commands every Bloodydocs program answers to.
---

A program whose `main` calls `bloodydocs.run` takes these commands. Run it from the folder that
holds the content folder.

## dev

```sh
./site dev
./site dev --port 4000
```

Serves the site on `http://localhost:3000`. Every request is rendered from the files on
disk, and open pages reload when a file in the content or public folder changes.

If the content cannot be loaded, for instance because a `meta.json` names a page that does
not exist, the browser shows what is wrong and reloads once it is fixed.

## build

```sh
./site build
./site build --out dist
```

Writes the static site and prints how many pages and search records it wrote. A problem with
the content stops the build with the file and the reason, and the exit status is 1.

## Exit status

| Status | Meaning |
|---|---|
| `0` | The command finished |
| `1` | The content could not be loaded, or the site could not be written |
| `2` | The command line was not understood |

## While developing

`blood run` builds and runs in one step. Pass the command after `--`:

```sh
cd docs
blood run docs.main -- dev
```
