---
title: Field table
description: The fields of a struct, or any list of options, as rows that open to a type, a default and an explanation.
---

:::demo
:::fields[Site]{#site}
/// The site's name, shown in the sidebar and in every page's title.
pub title: str
/// Links shown at the foot of the sidebar.
///
/// Each has a label, an address and, if you like, an icon.
pub links: Vec<Link> = []
/// Where the documentation starts.
pub base_url: str = "/docs"
/// Deprecated: Use `links`.
pub github: str = ""
:::
::blood
```blood deps=bloody
let html = bloody.ui.field_list("Site", "site", [
    bloody.ui.Field {
        name: "title",
        kind: "str",
        doc: "The site's name, shown in the sidebar and in every page's title.",
    },
    bloody.ui.Field {
        name: "base_url",
        kind: "str",
        default: "\"/docs\"",
        doc: "Where the documentation starts.",
    },
], false)
```
:::

## When to use it

For options that need more than a line each. A row shows the name and the type, so that a reader finds the right one, and opens to the
rest. For short explanations, a Markdown table is easier to scan.

To document a type of your own code, write `::type[docs.Site]` and let the
[reference tool](/docs/api/reference) read it from the source.

## In a page

Paste the fields of a Blood struct with their `///` comments, or write what else has a name, a type and a default in the same way, such as
`--dry-run: bool = false` for an option of a command. A comment is Markdown, and an empty `///` line starts a new
paragraph. Every field has an address, made from the id and its name: [`#site-links`](#site-links).

### Functions

On a field that holds a function, say what goes in and out of it. A type links to its page once you say where that is, on a
line of its own, the way Markdown defines a link.

:::demo
:::fields[Component]{open}
/// Turns one use of the component into HTML.
///
/// Param use: What the page wrote: the label, the settings and the content.
/// Returns: The HTML, or what `bloody.problem` answers.
pub render: fn(use: Props) -> str

[Props]: /docs/api/components#Props
:::
:::

| Line | What it does |
|---|---|
| `Param use: ...` | Explains a parameter. Its type is read from the field's |
| `Returns: ...` | Explains the answer |
| `Deprecated: ...` | Strikes the name through and gives the reason |
| `[Props]: ./props.md` | Links `Props` in every type and comment of the block |

## Settings

| Setting | What it does |
|---|---|
| `[Site]` | A name over the rows |
| `#site` | What the fields' addresses start with. Without it, the label |
| `open` | Starts with every row open |

From Blood, a row is a `Field`:

::type[bloody.ui.Field]

## Keyboard and screen readers

:kbd[Tab] goes from row to row, and :kbd[Enter] or :kbd[Space] opens one. The rows are `details` elements, which work without JavaScript,
and what they open to is a list of terms: Type, Default, Parameters, Returns. In print, all rows are open.

## Restyle it

:::restyle{#fields}
```css
.bd-fields { border-radius: 0; background: none; }
.bd-field { border-top: 1px solid var(--bd-line); }
.bd-field .bd-field-name { font-weight: 400; }
```
::result
:::fields[Options]{#restyled}
/// How round the corners are.
pub radius: Radius = .Standard
/// The color of marks.
pub accent: str = ""
:::
:::

| Class | What it is |
|---|---|
| `.bd-fields` | The table |
| `.bd-fields-head` | The names over the columns |
| `.bd-field` | A row. `.bd-field-old` for a deprecated one |
| `.bd-field-name` | The name |
| `.bd-field-type` | The type |
| `.bd-field-body` | What it opens to |

It draws with `--bd-raised`, `--bd-panel` and `--bd-radius-card`.

## Replace it

It reads its content itself: the text is in `p.source`, as the page wrote it.

::replace[fields]
