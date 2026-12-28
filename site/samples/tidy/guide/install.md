---
title: Install
description: One program, on Linux, macOS and Windows.
updated: 2026-12-14
---

Get the program, then check that your terminal finds it.

## Get the program

:::tabs{group=os}
::tab[macOS]{icon=command}
```sh
brew install tidy
```
::tab[Linux]{icon=terminal}
```sh
curl -fsSLO https://tidy.example/tidy.tar.gz
```
::tab[Windows]{icon=window}
```sh
winget install tidy
```
:::

## Check it

```console
$ tidy --version
tidy 2.1.0
```

:::tip
A terminal that was open before does not know the new program. Open another one.
:::

## Sort a folder

Look first. `--dry` prints what would move and moves nothing.

```console
$ tidy sort ~/Downloads --dry
invoice.pdf    -> Documents/Invoices
holiday.jpg    -> Pictures/2026
2 files would move
```

When that is right, leave `--dry` out.

## Update

Install it again the same way. Rules from an older version keep working.

## Remove it

Delete the program. Your files stay where they are, and the rules are in `~/.config/tidy`.
