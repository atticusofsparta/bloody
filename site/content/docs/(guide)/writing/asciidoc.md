---
title: AsciiDoc
description: Pages can be AsciiDoc files. They have the same sidebar, search, components and checks as pages in Markdown.
icon: file-code
keywords: [adoc, asciidoctor, antora, asciimath]
---

A file under `content/docs` that ends in `.adoc` or `.asciidoc` is a page, like one that ends in `.md`. A site can have both, side by
side, and pages of one kind can link to those of the other. [A page in AsciiDoc](./asciidoc-example.adoc) shows what it looks like, next to
its source.

```asciidoc title="content/docs/install.adoc"
= Install Tidy
:description: Get Tidy onto your computer.
:page-icon: download

Download it, then run it. After that, read xref:first-run.md[how to start].

NOTE: You need 20 MB of space.
```

The engine reads AsciiDoc itself. There is no Ruby and nothing to install.

## Bring a folder of AsciiDoc

1. Copy the folder into `content/docs`, with its pictures.
2. Run `bloody check`. It names each file and line where something is missing, or is not read here.
3. Put the pages in order with [`meta.json`](./navigation.md). Without one, they are listed by file name.

Files that other pages include are not pages of their own: put them in a folder that starts with `_`. A `partials` folder without
the underscore would become pages.

Bloody does not read the parts of Antora: `antora.yml`, `nav.adoc`, and names with a module or a family, such as
`admin:page.adoc` and `partial$note.adoc`. Links and includes are written as files, seen from the page. `check` lists each one that is not.

## The lines at the top

The document header sets what [the lines at the top](./pages.md#the-lines-at-the-top) of a Markdown page set:

| You write | Sets |
|---|---|
| `= Install Tidy` | `title` |
| `:description: Get Tidy.` | `description` |
| `:keywords: setup, brew` | `keywords` |
| `:page-icon: download` | `icon`. `:page-` and the name works for every setting: `:page-draft:`, `:page-tags: [reference]`, `:page-index: false` |
| `:!toc:` | `toc: false` |
| `:revdate: 2026-12-28`, or the line under the author | `updated`, when it is a day in that form |

An attribute without a value is `true`. Front matter between two `---` lines may stand above the title as well, and what it sets counts
before the header.

[Variables of the site](./includes.md#variables) are attributes in every page: with `version` among the site's `vars`, `{version}` is its value,
and `ifdef::version[]` holds.

## Links and pictures

Link to pages by their files, with either ending. All of these lead to `/docs/install`:

```asciidoc
xref:install.adoc[Install it]
<<install.adoc#mac,On a Mac>>
link:install.md[Install it]
```

An `xref` without a text reads as the title of its page. `check` finds links to pages, sections and files that are not there, with the line
they stand on. Pictures are found from the page, or in the folder that `:imagesdir:` names.

A section's address is its title in lower case with hyphens, as on every page here. A reference to the name Asciidoctor would give it,
such as `<<_get_started>>`, or to its title, `<<Get started>>`, finds it too. `:idprefix:` and `:idseparator:` make the addresses
themselves the way Asciidoctor does.

## Components

Every [component](./components.md) can be called, yours too. Its name stands in brackets, above the block that it is made of:

```asciidoc
[tabs]
====
[tab,Mac]
Use `brew install tidy`.

[tab,Windows]
--
Use `winget install tidy`.

Then open a new terminal.
--
====
```

| In Markdown | In AsciiDoc |
|---|---|
| `:::note` … `:::` | `NOTE: ` and the text, or `[NOTE]` above a block. So with `TIP`, `IMPORTANT`, `WARNING` and `CAUTION` |
| `:::tip[Try it]` | `.Try it` and `[TIP]` above a block |
| `:::details[More]` | `.More` and `[%collapsible]` above a block |
| `:::name[Label](address){key=value flag}` | `[name%flag,Label,link=address,key=value]` above a block |
| `::tab[Label]`, a part of a component | `[tab,Label]` above a block. A list of `Label:: text` in the component makes one part of each entry, unless a style such as `[horizontal]` stands above it |
| `:::steps` | `[steps]` above a numbered list, or above a block with headings |
| `::github[owner/name]`, a component on its own | `github::owner/name[]` |
| `:badge[New]{tone=tip}`, in a line | `badge:[New,tone=tip]` |
| `:icon[rocket]`, `:kbd[Ctrl+K]` | `icon:rocket[]`, `kbd:[Ctrl+K]` |

A block is what stands between two lines of `====` or `--`, or one paragraph, list or listing. The label can be written as the block's
title too, `.Label`. For a component in a component, use lines of another length, such as `=====`.

A name that AsciiDoc has a meaning for, such as `[quote]`, keeps it.

## Includes

`include::` puts in other files, with `lines=`, `tag=`, `tags=`, `leveloffset=` and `indent=`:

```asciidoc
include::_parts/requirements.adoc[leveloffset=+1]

[source,toml]
----
include::_examples/tidy.toml[tag=target]
----
```

A file is found from the one that includes it. It has to be in the folder of the site, and an address of another site is
not read. Links and pictures in an included file are seen from the page that includes it, as in Asciidoctor. A file in Markdown can be shown as
code, and not be put into a page in AsciiDoc.

## What is read

| Part | What works |
|---|---|
| Header | Title, authors, revision, attributes, comments |
| Attributes | Setting, unsetting, `{name}`, values over several lines, `pass:q[]`, `{set:}`, `{counter:}`, the characters such as `{nbsp}`, `attribute-missing` |
| Sections | `=` to `======` and `#`, ids, `[discrete]`, `:sectnums:`, `[appendix]`, `:leveloffset:`, `[.notoc]` |
| Text | Bold, italic, code, highlights, roles, sub- and superscript, curved quotes, `(C)`, `->` and the like, line breaks, `:hardbreaks:` |
| Passthroughs | `+a+`, `++a++`, `+++a+++`, `pass:[]`, `++++` blocks, `subs=` |
| Links | Addresses, `link:`, `mailto:`, `xref:`, `<<id>>`, `[[id]]`, `[#id]`, `window=`, `:xrefstyle:` |
| Macros | `image:` and `image::`, `video::`, `audio::`, `kbd:`, `btn:`, `menu:`, `icon:`, `footnote:`, `toc::[]`, `indexterm:` |
| Lists | Bullets, numbers, letters and roman numbers, checklists, terms, `[horizontal]`, `[qanda]`, callouts, `+` between an item's blocks |
| Blocks | Listing, `[source]`, literal, example, sidebar, quote, verse, open, passthrough, comment, admonition, `[%collapsible]`, `[abstract]`, fenced code |
| Code | Language, `%linenums`, `start=`, `highlight=`, `indent=`, callouts. It is highlighted like [any code](./code.md) |
| Tables | `cols=`, header and footer, alignment, spans, repeated cells, the styles `a` `d` `e` `h` `l` `m` `s`, CSV, DSV and TSV, tables in tables, `frame=`, `grid=`, `stripes=`, `width=` |
| Formulas | `stem:[]`, `[stem]`, `latexmath` and `asciimath`, drawn without a script |
| Conditions | `ifdef`, `ifndef`, `ifeval` |

Blocks take a title, an id, roles and options, as `.Title` and `[#id.role%option]`. The roles `lead`, `text-center`, `underline`,
`line-through`, `small`, `big`, `left`, `right` and the others that Asciidoctor draws have their look here too.

## What is different

The language is that of [docs.asciidoctor.org](https://docs.asciidoctor.org/asciidoc/latest/). These are the
differences from what Asciidoctor makes of a page, as far as we know them:

- **The page is one of this site.** The title is drawn by the theme, admonitions are [callouts](../../ui/components/callout.md), and the HTML
  has the classes of Bloody.
- **There is no clock.** `{docyear}`, `{localdate}` and what else changes from one build to the next is not set.
- **Tables lose no cells.** When the last row has too few, it is shown, and `check` says so. Asciidoctor leaves it out.
- **A titled admonition** shows its title in the place of the word "Tip".
- **Titles of code blocks** are plain text.
- **An attribute** holds 16 KB at most.
- **Sections in a block** become headings that are not in the list beside the page. `check` notes them.
- **Every document is an article.** With `:doctype: book`, a part is a section like the chapters after it.
- **Extensions and converters** written for Asciidoctor, its templates and `docinfo` files have no effect. A `[mermaid]` block is
  [drawn here](../../ui/components/mermaid.md). Other diagrams are shown as their source.

`check` notes a macro, a style or an attribute that is not known, with its line, and the page shows it as it is written:

```console
$ bloody check
bloody: note: content/docs/install.adoc:12: There is no attribute `versoin`; did you mean `version`? `{versoin}` is shown as it is. Set it, as `:versoin: ...`, or write `\{versoin}` if that is what you mean.
```

[Every page as Markdown](../language-models.md) holds for these pages too: `/docs/install.md` is Markdown that is made from the AsciiDoc.
