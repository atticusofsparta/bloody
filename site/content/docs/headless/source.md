---
title: Content source
description: Load Markdown files, or pages that your program makes, as a list of pages with their settings.
icon: folder
---

A `Source` is the content in memory: every page in reading order, and the tree that orders them.

```blood deps=bloodydocs
test "a folder becomes pages" {
    provide { std.sys.MemFs } {
        std.sys.Fs.make_dir_all("/content/guides")?
        std.sys.Fs.write_atomic("/content/index.md", std.bytes.of_str("# Welcome\n\nHello.\n"))?
        std.sys.Fs.write_atomic("/content/guides/sorting.md", std.bytes.of_str("---\ntitle: Sorting\nlevel: easy\n---\n\nSort it.\n"))?

        let source = bloodydocs.Source.load("/content", "/docs")?
        assert source.pages.len() == 2
        let page = source.pages[source.find("/docs/guides/sorting") ?? 0]
        assert page.title == "Sorting"
        assert page.body.trim() == "Sort it."
        assert page.extra[0].name == "level" && page.extra[0].value == "easy"
    }
}
```

`Source.load` takes a folder and an address. `site.load()` does the same with the settings of a site: its folder, its languages, and the
pages it makes itself. A folder that cannot be read, a wrong line of frontmatter and two pages with one address are errors,
`bloodydocs.Error`, with the file and the reason.

The rules for files and addresses are those of [the guides](../(guide)/writing/pages.md), whichever UI you use.

## A page

::type[bloodydocs.Page]{only="url, file, title, description, icon, body, updated, tags, toc, full, index, extra"}

`extra` holds the keys of the frontmatter that the core does not know, as text. Use it for settings of your own UI.

## Pages from somewhere else

Pages do not have to be files. `Site.files` takes texts with a path, and loads them as if they were in the folder. They can come from a
list in your program, a database or another format:

```blood deps=bloodydocs
/// A page for each release, and the names of the folder.
fn releases(all: Vec<(str, str)>) -> Vec<bloodydocs.File> {
    let files: Vec<bloodydocs.File> = [bloodydocs.File {
        path: "releases/meta.json",
        text: "{\"title\": \"Releases\", \"pages\": [\"z...a\"]}",
    }]
    for (version, notes) in all {
        files.push(bloodydocs.File {
            path: "releases/$version.md",
            text: "---\ntitle: Version $version\n---\n\n$notes\n",
        })
    }
    files
}
```

[API pages](../(guide)/blood-code.md) are made this way.

## In parts

| Function | What it does |
|---|---|
| `bloodydocs.split_frontmatter(text)` | One file, as its frontmatter and its Markdown |
| `site.read_content()` | Reads the files, and puts in what pages include |
| `bloodydocs.load_language(site, content)` | Makes the source from them, for one language |
| `bloodydocs.read_history(folder)` | The day of the last commit of each file, from Git |

[The API](/docs/api/content) has all of them.
