# Bloodydocs

A docs framework for [Blood](https://github.com/anomalyco/blood), in the spirit of Fumadocs:
a library you compose, not a generator you configure from outside. Your docs site is a small
Blood program that builds a `Site` value and hands it to `bloodydocs.run`. The same program
serves the site while you write and builds the static files you deploy.

```blood
namespace docs

pub fn main() -> u8 needs { std.sys.Fs, std.sys.Net, std.sys.Clock, std.sys.Stdio, std.sys.Env } {
    bloodydocs.run(bloodydocs.Site { title: "My project" })
}
```

## What it does

- Loads a folder of Markdown into pages and a sidebar tree, ordered by `meta.json`.
- Renders Markdown with Blood's `md` package.
- Has components: Blood functions that a page calls by name, as a `:::name` block, a `::name`
  line, or `:name[text]` inside a line. Callouts, tabs, cards, steps, details, accordions,
  file trees, struct field tables, badges and keys are built in, and GitHub-style
  `> [!NOTE]` alerts work too.
- Runs live views: small programs written with Blood's `ui` package, compiled to
  WebAssembly and shown in a page with `::ui[name]`, so readers can use what the code draws.
- Highlights code with Blood's `syntax` package: Blood, Rust, TypeScript and JavaScript,
  Python, shell, JSON, C, SQL and diffs.
- Ships a default theme with light and dark, a contents rail, previous and next links, and a
  mobile menu. No web fonts, no network requests.
- Builds a search index with the site and searches it in the browser.
- Writes `llms.txt` and `llms-full.txt`.
- `dev` serves on localhost and reloads the page when content changes. `build` writes plain
  files for any static host.

## Components

A component is a function from what the page wrote to HTML. A site adds its own by name:

```blood
/// `:pkg[md]`: the name of one of Blood's packages, linked to its source.
pub fn pkg(p: bloodydocs.Props) -> str {
    let name = bloodydocs.html.escape(p.label)
    "<a href=\"https://github.com/anomalyco/blood/tree/v0.0.19/pkg/$name\"><code>$name</code></a>"
}
```

```blood
bloodydocs.Site {
    title: "My project",
    components: [bloodydocs.Component { name: "pkg", render: docs.pkg, inline: true }],
}
```

`Props` holds the label, the address, the settings in braces, the content rendered to HTML,
the content as written, and the content divided into parts. A page that calls a component
wrongly shows the problem in the dev server and stops `build`. The built-in ones are in
`bloodydocs/components.blood`; the docs site's own are in `docs/components.blood`.

## Layout

| Path | What it is |
|---|---|
| `bloodydocs/` | The library |
| `bloodydocs/components.blood` | The built-in components |
| `bloodydocs/ui/` | The default theme: layout, stylesheet, script |
| `docs/` | The documentation site for Bloodydocs, built with Bloodydocs |
| `docs/components.blood` | The docs site's own components, `demo` and `pkg` |
| `docs/content/docs/` | Its pages. Start with `quick-start.md` |
| `docs/ui/` | The docs site's live views, one Blood file each |
| `scripts/ui-views.sh` | Compiles a site's live views to WebAssembly |
| `scripts/wasm/` | What that script builds with: the view glue, the frame page, and a linker shim |
| `scripts/wsl.sh` | Runs Blood on a copy of the project inside WSL's Linux filesystem |

## Requirements

Blood 0.0.19 and Clang 16 or newer, on Linux or macOS. Blood 0.0.19 has no Windows build; on
Windows use WSL (see below).

## Run the docs site

On Linux or macOS, from this folder:

```sh
blood test
cd docs
blood run docs.main -- dev
```

Open `http://localhost:3000/docs`.

To build the static site into `docs/out`:

```sh
cd docs
blood run docs.main -- build
```

## On Windows

Blood's package cache needs Unix file permissions, which a Windows drive mounted in WSL
(`/mnt/c/...`) cannot give, so Blood fails if it is run on the project where it sits.
`scripts/wsl.sh` copies the project to `~/.cache/bloodydocs/` inside WSL, runs the command
there, and copies `package.lock` back. It needs `rsync` and Blood installed in the WSL
distribution. From PowerShell, in this folder:

```powershell
wsl -d Ubuntu -- bash scripts/wsl.sh blood test
```

```powershell
wsl -d Ubuntu -- env BLOODYDOCS_CD=docs bash scripts/wsl.sh blood run docs.main -- dev
```

The dev server serves the copy, so it reloads when the copy changes: run the script again to
bring over edits made on the Windows side. A build's `out` folder is also in the copy.

## Live views

A view is a Blood file in the site's `ui` folder with a `Model`, a `Msg`, and the functions
`draw` and `on`. Compile the views, then build or serve the site as usual:

```sh
scripts/ui-views.sh docs
```

On Windows, through WSL:

```powershell
wsl -d Ubuntu -- bash scripts/wsl.sh bash scripts/ui-views.sh docs
```

This needs Clang and `wasm-ld`, version 19 or newer, and fetches Blood's `ui` packages on the
first run. Blood 0.0.19 links WebAssembly with ThinLTO, which on LLVM 19 to 22 drops two
16-bit float routines the `ui` package calls. `scripts/wasm/wasm-ld` wraps the linker and
adds them back from `scripts/wasm/half_float.c`; the script uses it unless `wasm-ld-23` is
installed.

## Tests

`blood test` runs 48 tests: content loading and `meta.json`, the Markdown pipeline, the
components, live views, highlighting, the search index, the static build, the dev server's responses, and
the command line. The file system tests run on Blood's in-memory `std.sys.MemFs`. `blood lint` reports no
warnings.

## Limits

- Blood is pre-alpha and this is written against 0.0.19 only.
- The dev server answers one request at a time and listens on localhost only. It is for
  writing, not for hosting.
- Search is substring matching over an index loaded whole in the browser: fine for hundreds
  of pages, not for tens of thousands.
- Using Bloodydocs from another project means copying the `bloodydocs` folder into that
  project's workspace. It is not published as a package.
- A live view is drawn on a canvas, so its words cannot be selected or searched, and it does
  not follow the site's light and dark switch. The views are compiled by a script, not by
  `build`.
- A component returns its HTML as a string and cannot read files or other pages. A block
  component is always at the top level of a page, not inside a list item or a quote.
