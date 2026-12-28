---
title: Editors
description: Get colors, errors and jump to definition in your editor.
icon: pencil
---

After this page your editor colors Blood and, if it can talk to a language server, shows errors as you type.

## Colors

The files are in the [Blood repository](https://github.com/anomalyco/blood/tree/HEAD/editors). Clone it
first, then:

:::tabs{group=editor}
::tab[VS Code]
Works in Cursor, Windsurf and VSCodium too. Link the extension and reload the window:

```sh
ln -s "$PWD/blood/editors/textmate" ~/.vscode/extensions/blood
```

This gives colors, brackets and comments. It does not start the language server.
::tab[Zed]
Open the command palette, choose **zed: install dev extension**, and pick the folder `blood/editors/zed`.
::tab[Neovim]
Add the folder as a plugin, here with `lazy.nvim`:

```lua
{ dir = "~/src/blood/editors/nvim", name = "blood.nvim" }
```

This makes Neovim recognize `.blood` files. For colors, add the Tree-sitter grammar from
[anomalyco/tree-sitter-blood](https://github.com/anomalyco/tree-sitter-blood). The README in that folder has
the lines to copy.
:::

Other editors that read TextMate grammars can use `blood.tmLanguage.json`.

## Language server

`blood lsp` is a language server that speaks over standard input and output. It offers:

- errors while you edit
- the signature and documentation of what is under the cursor
- jump to definition
- the outline of a file and search for names in the project
- folding

It does not complete names, rename or format.

No editor extension starts it yet, so set it up by hand. In Neovim 0.11 or newer:

```lua title="init.lua"
vim.lsp.config("blood", {
  cmd = { "blood", "lsp" },
  filetypes = { "blood" },
  root_markers = { "workspace.blood", "package.blood" },
})
vim.lsp.enable("blood")
```

In Helix:

```toml title="languages.toml"
[language-server.blood]
command = "blood"
args = ["lsp"]

[[language]]
name = "blood"
scope = "source.blood"
file-types = ["blood"]
roots = ["workspace.blood", "package.blood"]
comment-token = "//"
language-servers = ["blood"]
```

Any other editor needs the same three things: the command `blood lsp`, the file ending `.blood`, and the
folder with `workspace.blood` or `package.blood` as the root.

## Without an editor extension

A terminal beside the editor goes a long way. `blood test` after each change is quick, because it repeats
only what the change affects.
