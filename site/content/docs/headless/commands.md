---
title: Commands
description: What the command line of a site does, as functions that a program of yours or a test can call.
icon: terminal
---

`bloody.run` reads [the command](../(guide)/reference/cli.md) and calls these:

| Function | What it does |
|---|---|
| `site.load()` | Reads the content, and answers a `Source` |
| `site.render(source, index)` | Renders one page |
| `site.problems(sources, rendered)` | What `check` finds |
| `bloody.build(site)` | Checks everything and writes the site |
| `bloody.serve(site, at)` | Serves it as `dev` does |
| `bloody.preview(site, at)` | Serves the built files, to look at them |
| `bloody.serve_built(folder, at)` | Serves a built site in production, as `serve` does |
| `site.respond(path)` | The answer of the dev server for one address |

[The API](/docs/api/run) has the rest.

## Test a site

Files are read through `std.sys.Fs`, so a test can run a whole site in memory:

```blood deps=bloody
test "the first page is there" {
    provide { std.sys.MemFs } {
        std.sys.Fs.make_dir_all("/site")?
        std.sys.Fs.write_atomic("/site/index.md", std.bytes.of_str("# Hello\n\nWelcome.\n"))?
        let site = bloody.Site { theme: bloody.Theme.plain(), content: "/site" }
        assert site.respond("/docs").status == 200
        assert site.respond("/docs/nowhere").status == 404
    }
}
```

This is also how to test [a UI of your own](./own-ui.md): `respond` answers the document it drew.
