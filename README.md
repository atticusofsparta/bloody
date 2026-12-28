# Bloodydocs

![The word Bloodydocs over a red horizon drawn in square pixels](site/public/card.png)

A docs framework built on [Blood](https://github.com/anomalyco/blood): a headless core, and a docs UI that
you can take, change or replace. If you know Fumadocs, it is that idea without React or Node.

A docs site is a small Blood program. It describes the site and hands it to `bloodydocs.run`. That program
serves the pages while you write, checks them, and builds a folder of static files.

```blood
namespace docs

pub fn main() -> u8 needs { bloodydocs.System } {
    bloodydocs.run(bloodydocs.Site {
        title: "My project",
        theme: bloodydocs.ui.theme(),
    })
}
```

What comes with it:

- Markdown with highlighted code, footnotes, math, tabs, callouts, cards, steps, file trees, diagrams and more, and
  components of your own as Blood functions
- A UI with light and dark, four layouts, and pages that work on a phone and without JavaScript
- The core without any of that, for [a UI of your own](site/content/docs/headless/own-ui.md)
- Search that is built with the site and runs in the browser
- Several languages, and several versions, in one site
- API pages made from the comments and signatures in Blood code, or from an OpenAPI file
- Live views: Blood `ui` programs that run inside a page
- `llms.txt`, and every page as Markdown
- `check`, which finds broken links, missing pictures and misspelt settings before you publish

This repository also holds [bloodydocs.com](https://bloodydocs.com), the documentation, which is built with it.
Bloodydocs is a community project. For the language itself, see [blood-lang.org](https://blood-lang.org).

## Start a site

You need Blood 0.0.19 and Clang 16 or newer, on Linux or macOS. On Windows, use WSL and keep your
project in a folder under your Linux home.

```console
$ blood build bloodydocs.cli.main -o bloodydocs
$ ./bloodydocs new ../my-docs --title "My project"
$ cd ../my-docs
$ blood build docs.main -o docs/docs
$ cd docs
$ ./docs dev
```

Open the address it prints. `./docs build` writes the site to `out`.

`new` copies the framework's packages into the new project, since Blood has no package registry. The
[quick start](<site/content/docs/(guide)/quick-start.md>) also shows how to add them to a project you
have, as a copy or from Git.

## Work on this repository

```sh
cd site
blood run site.main -- dev
```

Every page that shows a live view asks for the compiled one. Compile them first, and again after a change in
`site/ui`:

```sh
scripts/ui-views.sh site
```

That needs `wasm-ld` too, which comes with LLVM's linker, `lld`. The other pages work without it.

| Path | What it is |
|---|---|
| `packages/bloodydocs` | The headless core: content, Markdown, search, the dev server, the build |
| `packages/ui` | The docs UI: `layouts`, `components`, `styles` and `scripts`, and the options of the theme |
| `packages/reference` | API pages from Blood code |
| `packages/openapi` | API pages from an OpenAPI file |
| `packages/cli` | `bloodydocs new`, and the files it writes |
| `site` | bloodydocs.com: `main.blood`, the home page, its own components |
| `examples/own-ui` | A docs UI in one file, on the core alone |
| `site/content/docs` | The pages: `(guide)`, `ui` and `headless`. The API pages are made from `site/reference` |
| `site/ui` | The live views, one Blood file each |
| `site/reference` | What `scripts/reference.sh` captured, and the plan for it |
| `scripts` | The scripts below |

### On Windows

Blood 0.0.19 has no Windows build, and its package cache cannot work on a Windows drive. `scripts/wsl.sh`
copies the project into WSL, runs a command on the copy, and brings back `package.lock` and captured API
files. It needs `rsync` and Blood inside WSL. From PowerShell, in this folder:

```powershell
wsl -d Ubuntu -- bash scripts/wsl.sh blood test
wsl -d Ubuntu -- bash scripts/wsl.sh bash scripts/ui-views.sh site
wsl -d Ubuntu -- env BLOODYDOCS_CD=site bash scripts/wsl.sh blood run site.main -- dev
```

The server shows the copy. After an edit on the Windows side, run the script again. A built site is in the copy too,
at `~/.cache/bloodydocs/<name of this folder>/site/out`.

## Tests

| Command | What it checks |
|---|---|
| `blood check`, `blood test`, `blood lint` | The packages and the site's own code |
| `cd site && blood run site.main -- check` | Every page: links, pictures, components, settings. Compile the live views first |
| `scripts/check-examples.sh` | That the Blood examples in the pages compile, pass their tests and print what the page says |
| `scripts/new-test.sh` | That a site made by `bloodydocs new` compiles and builds |
| `scripts/reference.sh --check site` | That the captured API files match the code |
| `node scripts/search-test.mjs` | The part of search that runs in the browser |
| `node scripts/dev-test.mjs http://localhost:3000/docs` | How a running dev server treats slow and idle connections |

Only the last two need Node.js. No test runs by itself on a server yet.

## What to know first

- Blood is pre-alpha, and this is written for 0.0.19 alone. A newer Blood may need changes here.
- The dev server is for writing. Put the built files on a real host.
- [Coming from Fumadocs](<site/content/docs/(guide)/coming-from-fumadocs.md>) lists what there is not.

## License

This repository has no license yet, so the usual copyright rules apply: ask the owner before you use the code
in something you publish.

- Geist and Geist Mono, in `site/public/fonts`, are under the [SIL Open Font License](site/public/fonts/OFL.txt).
