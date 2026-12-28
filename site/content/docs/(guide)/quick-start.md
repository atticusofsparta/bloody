---
title: Quick start
description: From an empty folder to a docs site running on your machine.
---

You need [Blood](https://github.com/anomalyco/blood) 0.0.19 and Clang 16 or newer.

:::warning[Windows]
Blood 0.0.19 has no Windows build. Use WSL, and keep the project on the Linux filesystem
(under `~`, not `/mnt/c`): Blood's package cache needs Unix file permissions.
:::

:::steps

### Make a workspace

A workspace holds the Bloodydocs library and your site side by side.

```sh
mkdir my-docs && cd my-docs
```

```blood title="workspace.blood"
Workspace {
    members: ["bloodydocs", "docs"]
    toolchain: "0.0.19"
}
```

Copy the `bloodydocs` folder from the Bloodydocs repository into `my-docs`.

### Describe your site

```blood title="docs/package.blood"
Package {
    name: "docs"
    entry: "docs.main"
    deps: [Dep { name: "bloodydocs" }]
}
```

```blood title="docs/main.blood"
namespace docs

pub fn main() -> u8 needs { std.sys.Fs, std.sys.Net, std.sys.Clock, std.sys.Stdio, std.sys.Env } {
    bloodydocs.run(bloodydocs.Site {
        title: "My project",
        description: "What it is, in a sentence.",
    })
}
```

### Write a page

```md title="docs/content/docs/index.md"
---
title: Welcome
description: The first page of the docs.
---

Hello. This is **Markdown**.
```

### Run it

Lock the dependencies once, then start the dev server from the `docs` folder, where the
content is.

```sh
blood pkg lock
blood build docs.main -o docs/site
cd docs && ./site dev
```

Open `http://localhost:3000/docs`. Edit the page and the browser reloads.

### Build it

```sh
./site build
```

The site is in `out/`: plain files for any static host. See [deploying](./deploy.md).

:::

## Where things go

:::files
my-docs/
  workspace.blood
  bloodydocs/           The library
  docs/
    package.blood
    main.blood        Your site
    content/docs/     Markdown pages
    public/           Files copied as they are, such as images
    out/              The built site
:::
