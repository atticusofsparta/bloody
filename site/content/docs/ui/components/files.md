---
title: File tree
description: Files and folders as they look on disk, from a list you write or from the folder itself.
---

:::demo
:::files
my-docs/
  workspace.blood
  package.lock
  docs/
    main.blood          Your site {highlight}
    public/ {closed}
      logo.svg
    content/docs/
      index.md          Becomes `/docs`
      guide.md          Becomes `/docs/guide`
:::
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.files(bloodydocs.Props {
    source: "docs/\n  main.blood    Your site {highlight}\n  content/docs/\n    index.md\n",
})
```
:::

## When to use it

For where things are: what a command creates, which file to open, how a project is laid out. For one path, `code` in the
sentence is enough.

## In a page

Indent a line to put it inside the folder above it. A name that ends in `/` is a folder, which the reader can open and close.
Text after two or more spaces is a note, and settings for one line go in braces at its end. What the
`tree` command prints can be pasted as it is.

### A real folder

A tree can come from the disk, so that it cannot go out of date. Name the folders that pages may show in
your program:

```blood deps=bloodydocs
pub fn main() -> u8 needs { bloodydocs.System } {
    bloodydocs.run(bloodydocs.Site {
        title: "Tidy",
        theme: bloodydocs.theme.standard(),
        components: [bloodydocs.components.files_from(["content/docs"])],
    })
}
```

Then a page draws one with `from`, and `only` keeps some of the files. This is the folder of the guides you are reading:

:::demo
::files{from="content/docs/(guide)/writing" only=".md"}
:::

The folder is read once, when the program starts, relative to where it runs. Hidden files are left out.

## Settings

| Setting | On | What it does |
|---|---|---|
| `closed` | `:::files`, a folder | Closes every folder, or that one |
| `open` | A folder | Opens it in a tree that is `closed` |
| `highlight` | A line | Marks the entry the text is about |
| `icon=database` | A line | Another [icon](./icon.md) than the one its name gives it |
| `from="content/docs"` | `::files` | Draws that folder, named as in the program |
| `only=".md .json"` | `::files` | Keeps files with these names or endings |

## Keyboard and screen readers

:kbd[Tab] goes from folder to folder, and :kbd[Enter] or :kbd[Space] opens and closes one. The tree is a list of lists, so a screen
reader says how many entries a folder has. It works without JavaScript. In print, every folder is open.

## Restyle it

:::restyle{#files}
```css
.bd-files {
  background: none;
  font-family: var(--bd-font-mono);
}
.bd-files .bd-icon { color: var(--bd-accent); }
```
::result
:::files
docs/
  main.blood
  content/docs/
    index.md
:::
:::

| Class | What it is |
|---|---|
| `.bd-files` | The tree |
| `.bd-file` | An entry. `.bd-file-on` for the highlighted one |
| `.bd-file-name` | Its name |
| `.bd-file-note` | Its note |

It draws with `--bd-raised`, `--bd-active` and `--bd-radius-card`.

## Replace it

It reads its content itself: the list is in `p.source`, as the page wrote it.

::replace[files]
