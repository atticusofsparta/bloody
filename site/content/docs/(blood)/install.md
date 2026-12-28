---
title: Install
description: Install Blood on your computer, keep it up to date, and set up your editor.
icon: download
---

## What you need

| System | Needs |
|---|---|
| macOS 15 or newer, Apple Silicon | Xcode Command Line Tools |
| Linux, x86-64 | glibc 2.27 or newer, Clang 16 or newer, a processor from about 2013 or later (Intel Haswell, AMD Zen) |
| Linux, arm64 | glibc 2.27 or newer, Clang 16 or newer, a processor like AWS Graviton2 or Raspberry Pi 5 |
| Windows 10 or 11, x86-64 | Experimental. Use WSL, which is Linux |

:::steps
### Install Clang

Blood uses it to make programs.

:::tabs{group=os}
::tab[macOS]
```sh
xcode-select --install
```
::tab[Ubuntu and Debian]
```sh
sudo apt install clang
clang --version
```
::tab[Fedora]
```sh
sudo dnf install clang
```
::tab[Windows]
In PowerShell, install WSL, then follow the steps for Ubuntu in its window:

```powershell
wsl --install
```
:::

### Install Blood

```sh
curl -fsSLO \
  https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh
sh install.sh
```

The script downloads the latest release, compares its checksum, and puts it in `~/.blood`. You can
read `install.sh` before you run it.

### Put it on your path

Add this line to `~/.bashrc` or `~/.zshrc`, and open a new terminal:

```sh
export PATH="$HOME/.blood/bin:$PATH"
```

### Try it

```sh
blood new hello
cd hello
blood test
blood run
```
:::

Next: [build a first project](./first-project.md).

## Updating

```sh
blood update --check   # is there a newer one?
blood update           # install it
```

Blood never looks for updates by itself, and sends no usage data.

To keep a project on one version, name it in `workspace.blood`, or see which versions you have with
`blood toolchain list`. If a project asks for a version that you do not have, Blood downloads it.

```blood nocheck title="workspace.blood"
Workspace {
    toolchain: "0.0.19",
    members: ["."],
}
```

## Editors

The repository has syntax highlighting for several editors, in its
[`editors`](https://github.com/anomalyco/blood/tree/HEAD/editors) folder.

| Editor | What there is |
|---|---|
| VS Code, Cursor, VSCodium | An extension in `editors/textmate`, installed from a clone |
| Zed | An extension in `editors/zed`: highlighting only |
| Neovim | File detection and a tree-sitter grammar in `editors/nvim` |

`blood lsp` starts a language server on standard input and output, for editors that let you set one
up by hand.

## Coding agents

Blood is too new for most models to know. Its repository has a skill that teaches it. Paste this
into your agent:

```text
Set up Blood from https://github.com/anomalyco/blood and read its skill.
```

`blood new` also writes an `AGENTS.md` for the project. These help an agent look things up instead
of guessing:

| Command | Gives |
|---|---|
| `blood guide TOPIC` | A short guide on a topic, such as `effects` |
| `blood map --sig 'std.Vec.*'` | The signatures of everything that matches |
| `blood show --docs std.Vec.push` | One definition with its documentation |
| `blood --json check` | Errors as JSON |

## When it does not work

| You see | Do |
|---|---|
| `blood: command not found` | Open a new terminal, or check the `export PATH` line |
| A message about Clang | Check that `clang --version` says 16 or newer |
| `Illegal instruction` | The processor is older than the table allows. Set `BLOOD_CPU=generic` |
| `wasm-ld` not found | Install `lld`. Only WebAssembly builds need it |

## Building on Windows without WSL

Blood runs natively on Windows, and it is experimental. Releases up to 0.0.18 have no archive for
it, so you build the compiler from source. Follow the
[Windows guide](https://github.com/anomalyco/blood/blob/HEAD/docs/windows-bootstrap.md).

## Removing it

Delete the folder `~/.blood` and the line in your shell's settings.
