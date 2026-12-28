---
title: Mermaid diagrams
description: Flowcharts, sequences, states, classes and entities, drawn when the site is built.
---

:::demo
```mermaid title="From a file to a page"
flowchart LR
  md[Markdown] --> parse(Parse)
  parse --> ok{Any problems?}
  ok -->|no| html[HTML]
  ok -->|yes| stop([Stop the build])
  html -.-> index[(Search index)]
```
::blood
```blood deps=bloodydocs
let html = bloodydocs.components.diagram(bloodydocs.Props {
    label: "From a file to a page",
    source: "flowchart LR\n  md[Markdown] --> html[HTML]\n",
})
```
:::

The page holds a finished SVG. It needs no JavaScript, is there with the text, and follows the theme.

## When to use it

For what goes where and in which order, when there are more than three things to keep in mind. Fewer read better as a sentence, and many
more as several diagrams.

## In a page

The first word of the block says which kind it is.

| Starts with | Draws |
|---|---|
| `flowchart` or `graph` | Steps and choices, with shapes, labels, subgraphs and styles |
| `sequenceDiagram` | Who says what to whom, in order |
| `stateDiagram-v2` | What a thing can be, and what changes it |
| `classDiagram` | Types with their members, and how they relate |
| `erDiagram` | Entities with their attributes, and how many of each there are |

Mermaid's other kinds, such as `gantt` and `pie`, are not drawn. A page with one shows a problem, and so does a line that cannot be
read, with its number.

### Sequences

:::demo
```mermaid title="Saving a file while the dev server runs"
sequenceDiagram
  actor W as Writer
  participant S as Dev server
  participant B as Browser
  W->>+S: Saves a page
  alt the page has a problem
    S-->>B: The problem, over the page
  else
    S->>S: Render the page
    S-->>-B: The new page
  end
  Note over S,B: One connection stays open
```
:::

A sequence can have `participant` and `actor`, all of Mermaid's arrows, `activate` and `deactivate`, notes, `create` and `destroy`,
`box`, `autonumber`, `title`, and the blocks `loop`, `alt`, `opt`, `par`, `critical`, `break` and `rect`.

### States

:::demo
```mermaid title="The life of a page"
stateDiagram-v2
  [*] --> Draft
  Draft --> Review : submit
  Review --> Draft : ask for changes
  Review --> Published : approve
  Published --> [*]
  note right of Review : Two people read it
```
:::

A state can hold others between braces, divided by `--` when they are active at the same time. `<<choice>>`, `<<fork>>` and
`<<join>>` draw their shapes, and `direction` turns the drawing.

### Classes

:::demo
```mermaid title="A component and what uses it"
classDiagram
  class Component {
    <<interface>>
    +str name
    +render(Props use) str
  }
  Component <|.. Callout
  Component <|.. Tabs
  Site "1" *-- "many" Component : calls
```
:::

### Entities

:::demo
```mermaid title="A shop"
erDiagram
  CUSTOMER ||--o{ ORDER : places
  ORDER ||--|{ LINE : contains
  CUSTOMER {
    uuid id PK
    string email UK "Lower case"
  }
  ORDER {
    uuid id PK
    uuid customer FK
  }
```
:::

## Settings

| Setting | What it does |
|---|---|
| `title="..."` | A caption under the drawing, which screen readers hear first |

Colors come from the theme, so the color of a `box` or a `rect` is left out. `click`, `linkStyle` and, outside flowcharts, `style` and
`classDef` are read and ignored.

## Keyboard and screen readers

The drawing is an image whose description says in sentences what is connected to what. One that is wider than the page shrinks a
little, and then scrolls: :kbd[Tab] goes to it, and the arrow keys move it.

## Restyle it

The drawing uses the tokens: `--bd-active` for a box, `--bd-line-strong` for its edge, `--bd-muted` for a line, `--bd-ink` for text.

| Class | What it is |
|---|---|
| `.bd-diagram` | The figure |
| `.bd-diagram-stage` | The ground the drawing lies on |

## Replace it

It is a component that also answers for a code block in the language of its name. The diagram's text is in `p.source`.

::replace[mermaid]
