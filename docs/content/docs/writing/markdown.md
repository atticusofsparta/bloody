---
title: Markdown
description: What a page is written in: headings, lists, tables, task lists and highlighted code.
---

Pages are rendered by Blood's `md` package: headings, lists, links, images, tables, task lists
and strikethrough all work. Raw HTML is passed through, because you wrote it.

## Code

Name the language after the opening fence. Add `title="..."` to label the block.

````md
```blood title="shapes.blood"
@derive(Copy)
pub enum Shape { Dot, Line { a: Point, b: Point } }
```
````

```blood title="shapes.blood"
@derive(Copy)
pub enum Shape { Dot, Line { a: Point, b: Point } }

/// The area a shape covers.
pub fn area(s: Shape) -> i64 {
    match s {
        Shape.Line { a, b } => (b.x - a.x) * (b.y - a.y),
        Shape.Dot => 0, // a dot has none
    }
}
```

Highlighting comes from Blood's `syntax` package, which knows Blood, Rust, TypeScript and
JavaScript, Python, shell, JSON, C, SQL and diffs. Other languages are shown plain.

```diff
- let total = rows / 25
+ let total = (rows + 24) / 25
```

## Tables and task lists

| Syntax | Result |
|---|:-:|
| `**bold**` | **bold** |
| `~~gone~~` | ~~gone~~ |

- [x] Write the page
- [ ] Publish it

## Components

For anything Markdown has no syntax for, such as callouts, tabs and file trees, a page calls
a [component](./components.md).
