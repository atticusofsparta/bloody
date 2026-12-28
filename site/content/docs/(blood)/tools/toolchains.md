---
title: Toolchains
description: Update Blood, pin a project to one version, and keep several versions side by side.
icon: layers
---

After this page everyone who works on a project uses the same compiler, and you can try a new one without
risk.

Blood is young, and each version can change the language. Pin the version of anything you want to build
again next month.

## Pin a project

```blood nocheck title="package.blood"
Package {
    name: "hello"
    toolchain: "0.0.19"
}
```

In a workspace, the line goes into `workspace.blood` instead.

Whichever `blood` you start in that folder, version 0.0.19 does the work. If it is not installed, Blood
downloads it, checks its checksum and says so. Set `BLOOD_TOOLCHAIN_AUTO=0` to get an error
instead. In a project pinned to 0.0.18, which is not installed here:

```console
$ BLOOD_TOOLCHAIN_AUTO=0 blood check
blood: toolchain 0.0.18 is not installed; run `blood toolchain install 0.0.18` (or set BLOOD_TOOLCHAIN=local)
```

## Manage versions

| Command | What it does |
| --- | --- |
| `blood toolchain list` | shows the installed versions |
| `blood toolchain install 0.0.19` | installs one |
| `blood toolchain default 0.0.19` | uses it wherever no project says otherwise |
| `blood toolchain use 0.0.19` | pins the project you are in |

They are in `~/.blood/toolchains`, each in a folder of its own.

To run one command with another version:

```sh
BLOOD_TOOLCHAIN=0.0.18 blood test
```

## Update

```sh
blood update --check
blood update
```

Blood looks for updates only when you ask. `--check` ends with status 0 when you have the newest, 1 when
there is a newer one, and 2 when it could not find out.

## Move a project to a new version

:::steps
### Install it and change the pin

Here 0.0.20 stands for the new version:

```sh
blood toolchain install 0.0.20
blood toolchain use 0.0.20
```

### Update the first-party packages

They come in the version that fits the compiler:

```sh
blood pkg update
```

### Check and test

```sh
blood check --all-errors
blood test
```

The [release notes](https://github.com/anomalyco/blood/releases) say what changed. If it is too much for
today, change the pin back.
:::

## Clang

Blood uses Clang 16 or newer to build programs. If you have several, name the one to use:

```sh
BLOOD_CC=clang-18 blood build
```

## Free disk space

```sh
blood cache prune --dry-run
blood cache prune --max-gb 5
```

The first shows what would go. Everything in the cache can be made again.
