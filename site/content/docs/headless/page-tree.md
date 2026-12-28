---
title: Page tree
description: The sidebar as data, with the parts of the site, the way to a page, and its neighbors.
icon: list
---

`meta.json` files and folders become a tree of `Node` values. Every function here takes the address of the page that the reader is
on.

| Function | What it answers |
|---|---|
| `source.sidebar(url)` | The nodes to show beside the page: those of its part of the site, or the whole tree |
| `source.tabs(url)` | The parts of the site and the versions a reader can switch between, with the current one marked |
| `source.breadcrumb(url)` | The parts of the site and the folders around the page, each with its address, for a breadcrumb above the title |
| `source.neighbors(index)` | The places in `source.pages` of the page before and the page after |

## Draw it

A node is a page, a folder or a separator. A folder holds more nodes, so a function that draws one calls itself:

```blood deps=bloodydocs
fn outline(nodes: Vec<bloodydocs.Node>, indent: str) -> str {
    let out = ""
    for node in nodes {
        match node {
            bloodydocs.Node.Page { name, url, .. } => out.push("$indent$name ($url)\n")
            bloodydocs.Node.Folder { name, children, .. } => {
                out.push("$indent$name/\n")
                out.push(outline(children, "$indent  "))
            }
            bloodydocs.Node.Separator { name, .. } => out.push("$indent-- $name --\n")
        }
    }
    out
}

test "a folder is drawn with what is in it" {
    let page = bloodydocs.Node.Page { name: "Sorting", url: "/docs/sorting", icon: "", external: false }
    let tree: Vec<bloodydocs.Node> = [
        bloodydocs.Node.Folder { name: "Guides", url: "", icon: "", open: true, children: [page] },
    ]
    assert outline(tree, "") == "Guides/\n  Sorting (/docs/sorting)\n"
}
```

::type[bloodydocs.Node]

## Parts of the site

A tab is a [root folder](../(guide)/writing/navigation.md#parts-of-a-site). Tabs with the same `level` and `kind` belong
together, as one menu, and `source.tab_groups(url)` divides them so. For versions, `url` is the same page in the other version, when there is one.

::type[bloodydocs.Tab]
