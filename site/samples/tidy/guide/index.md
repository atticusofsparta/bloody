---
title: Introduction
description: Tidy sorts the files of a folder by rules you write once.
updated: 2026-11-30
---

Point Tidy at a folder, and it moves each file to where files like it belong. It shows every move
before it makes one, and it can take each back.

:::cards
::card[Install](./install.md){icon=download}
For Linux, macOS and Windows.
::card[Write rules](./rules.md){icon=sliders}
Say what goes where.
:::

## What it does

It reads the rules from the top, and the first that fits a file decides. Files that no rule fits
stay where they are.

## What it does not do

It never deletes a file, never renames one, and never looks inside a folder you did not name.
