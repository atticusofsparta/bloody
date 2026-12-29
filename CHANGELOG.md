# Changelog

What changed in each release of Bloody, for people who write docs with it or build on its packages. A site stays on
its release until you move it to another one.

## Unreleased

### Added

- **The program `bloody`.** It makes a site from Markdown and a settings file, `bloody.json`, with nothing to compile
  and no Blood to install. A site of 100 pages builds in less than a tenth of a second. Its commands are `new`, `dev`,
  `build`, `check`, `preview`, `eject` and `schema`.
- **`install.sh`** puts that program on Linux on x86-64, and in WSL, with one command. It checks the download first.
- **`bloody eject`** turns the settings into a program in Blood, for a site that needs components of its own. The
  built site stays the same.
- **A JSON Schema of `bloody.json`**, so that editors complete the settings and explain them. A mistake in the file is
  reported with its line and with what is allowed there.
- **OpenTelemetry.** The new package `bloody.otel` sends traces, metrics and logs of builds and of the dev server to a
  collector. The standard `OTEL_` variables switch it on, and without them nothing is sent.
- A site that is a program in Blood can give `bloody.run` a service of its own, `bloody.Watch`, which is told what a
  build or the dev server does and when.
- An OpenAPI file can be given as text, with `bloody.openapi.add_text`.
- Components, code blocks and the contents list work in content that a script adds to a page. The script sends the
  event `bd-arrive` for new content, and `bd-page` when the article is another one.
- `bloody.live_part` marks a part of a page, such as a list of its headings, that `dev` can change in place. It is for a
  UI of your own.

### Changed

- **`bloody.serve` and `bloody.preview` need `std.sys.Poll` too.** Only a program that calls one of them itself has to
  change, and only when it lists what it needs one by one: add `std.sys.Poll`, or write `needs { bloody.System }`. A
  site that calls `bloody.run`, as every site does that `bloody new` or `new.blood` made, stays as it is.
- `dev` shows an edit in the open page as soon as the file is saved, and leaves the rest of the page as it was: where
  you scrolled to, what you opened and what you typed. Before, it loaded the page again. It does that still when more
  than the text of a page changes. On systems other than Linux, and in a Windows folder used from WSL, an edit takes a
  fraction of a second to show, and a new page about a second.
- A script of your own that sets up blocks when a page loads has to listen for `bd-arrive` too, because in `dev` an edit
  no longer loads the page again.
- `dev` and `preview` use no processor time while nothing happens. Only where the system does not tell of changes, such
  as in a Windows folder used from WSL, `dev` looks at the files while a page is open.
- Large sites build in about two thirds of the time. A single page of 100 MB needs less than half the memory.
- From a checkout, `blood run bloody.cli.main -- new` starts a site with a `bloody.json`. Add `--blood` for a site that
  is a program in Blood. `new.blood` starts such a site as before.

### Fixed

- Line numbers above 9999 have room beside the code.
- When a component names an address that the page has already, the second one gets a number, as headings do.

## 0.1.0 - 2026-12-29

The first release, for Blood 0.0.26.

### Added

- The headless core, `bloody`: content, Markdown, navigation, search, the dev server, `check` and the static build.
- The docs UI, `bloody.ui`: four layouts, light and dark, and components such as tabs, callouts, cards, steps, file
  trees and diagrams.
- API pages from Blood code with `bloody.reference`, and from an OpenAPI file with `bloody.openapi`.
- Sites in several languages and several versions.
- `llms.txt`, and every page as Markdown.
- `new.blood`, one file that starts a site.
