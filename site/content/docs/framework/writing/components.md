---
title: Components
description: Callouts, tabs, cards, steps, file trees, diagrams and more, called from Markdown by name.
---

A component is a piece of a page that Markdown has no syntax of its own for: a callout, a set
of tabs, a file tree. A page calls one by name. Each is a Blood function, and
[you can add your own](../customize/components.md).

::toc[Every component]{depth=2}

## Call a component

The number of colons says where the component goes.

| You write | Where | Used for |
|---|---|---|
| `:::name` and, after the content, `:::` | Around a block of content | Callouts, tabs, steps |
| `::name` | On a line of its own | A component with no content, or a part of the block it is in |
| `:name[text]` | Inside a line of text | Badges, keys, icons |

After the name a component takes up to three things, in this order:

```md
:::name[Label](address){key=value flag #id}
```

| Part | Holds |
|---|---|
| `[Label]` | The component's text, such as a title. Text between backticks is set as code |
| `(address)` | Where it links to. A link to a `.md` file becomes that page's address |
| `{key=value flag}` | Settings. Quote a value that has spaces: `{title="Two words"}` |
| `{#id}` | A name that links can point to: `[see this](#id)` |

Blocks nest, and every `:::name` needs its own closing `:::`.

A page that calls a component that does not exist, gives it a setting it does not have or
never closes it shows the problem where it happens. `build` stops and names the file and the
reason.

## Callouts

A callout sets a remark apart from the text around it.

:::demo
:::note
Blood reads the whole page before it draws anything.
:::
:::tip[Keep it short]
A callout holds any Markdown: `code`, [links](./pages.md) and lists.
:::
:::important[Back up first]
The upgrade rewrites files in place.
:::
:::warning[The port may be taken]
`dev` stops when another program listens on 3000.
:::
:::danger[This cannot be undone]
Removing the folder removes the built site.
:::
:::

Leave out the label for the kind's own name, or hide the title with `notitle`. `:::callout`
is the general form, for a tone and an icon of your choice. A GitHub-style alert gives the
same result as the block of its name.

:::demo
:::tip{notitle}
One sentence needs no title.
:::
:::callout[Written in Blood]{tone=danger icon=droplet}
From the parser to the page.
:::

> [!NOTE]
> This is an alert as GitHub writes them.
:::

| Setting | On | Does |
|---|---|---|
| `icon=bug` | All | Draws another [icon](#icons) |
| `notitle` | All | Hides the title. Screen readers still hear it |
| `tone=tip` | `:::callout` | One of `note`, `tip`, `important`, `warning` and `danger` |

## Tabs

Tabs show one of several versions of the same thing.

:::demo
:::tabs{group=os default=macOS}
::tab[Linux]{icon=terminal}
Install Clang with `apt install clang`.
::tab[macOS]{icon=command #macos}
Install the Xcode Command Line Tools with `xcode-select --install`.
::tab[Windows]{icon=window}
Use the Windows Subsystem for Linux, then follow the steps for Linux.
:::
:::

Tabs in the same `group` switch together, on this page and on every other, and the reader's
choice is remembered. A tab with an id can be linked to: [open the macOS tab](#macos).

Tabs nest, and a tab that holds only a code block gives it the whole panel:

:::demo
:::tabs
::tab[Program]
```blood
fn greet(name: str) -> str {
    "Hello, $name"
}
```
::tab[Tests]
:::tabs
::tab[Pass]
Every assertion held.
::tab[Fail]
The first one that did not is printed with its line.
:::
:::
:::

| Setting | On | Does |
|---|---|---|
| `group=os` | `:::tabs` | Switches with every other set of tabs in the group |
| `default=macOS` | `:::tabs` | The tab shown first. Without it, the first one |
| `icon=terminal` | `::tab` | Draws an icon before the label |
| `#macos` | `::tab` | Lets links open the tab |

The arrow keys, :kbd[Home] and :kbd[End] move between tabs. Without JavaScript, and in print,
the panels stand under one another with their labels.

## Cards

Cards are links with room for a sentence.

:::demo
:::cards
::card[Pages](./pages.md){icon=file-text}
How files become pages.
::card[Navigation](./navigation.md){icon=list}
How folders become the sidebar.
::card[Blood](https://github.com/anomalyco/blood){icon=droplet wide}
The language the site and this framework are written in. A link to another site opens in a new tab.
::card[A plain card]{icon=box}
Without an address, a card is a box.
::card[No icon](./markdown.md)
An icon is optional.
:::
:::

| Setting | On | Does |
|---|---|---|
| `cols=2` | `:::cards` | Sets 1 to 4 columns on wide screens. Without it, as many as fit |
| `icon=book` | `::card` | Draws an icon before the title |
| `wide` | `::card` | Takes the whole row |

## Steps

Wrap a run of `###` headings to number them.

:::demo
:::steps
### Install Blood

Run the installer.

### Create a project

Run `blood new`.

### Start it

Run `blood run`.
:::
:::

The headings are ordinary ones: they have links and appear in the contents. `:::steps` has no
settings.

## Details

Details hide what most readers can skip.

:::demo
:::details[Why does `move` come first?]
The answer, hidden until it is asked for.
:::
:::details[Open from the start]{open icon=lightbulb #open-details}
With an icon, and with an id to link to.
:::
:::

| Setting | Does |
|---|---|
| `open` | Shows the content from the start |
| `icon=lightbulb` | Draws an icon before the label |
| `#open-details` | Lets links open it. The address follows when a reader does |

## Accordions

An accordion is a run of details that belong together.

:::demo
:::accordion{single}
::item[Does it need JavaScript?]{#needs-javascript}
No. The items open and close without it.
::item[Can two be open at once?]
Not with `{single}`. Leave it out and each item opens on its own.
::item[Can I link to an item?]
Give it an id. [This link](#needs-javascript) opens the first one.
:::
:::

| Setting | On | Does |
|---|---|---|
| `single` | `:::accordion` | Closes the open item when another opens |
| `open` `icon` `#id` | `::item` | The same as on `:::details` |

## Contents

`::toc` lists the headings of the page it is on, for a page that is read by jumping around.
The one at the top of this page is `::toc[Every component]{depth=2}`.

:::demo
::toc[Open from the start]{open depth=2}
:::

| Setting | Does |
|---|---|
| `depth=2` | The lowest level of heading to list, from 2 to 4. Without it, 3 |
| `open` | Shows the list from the start |

## File trees

:::demo
:::files
my-docs/
  workspace.blood
  package.lock
  bloodydocs/           The library {closed}
    source.blood
    search.blood
  docs/
    main.blood          Your site {highlight}
    style.css
    public/
      logo.svg
    content/docs/
      index.md          Becomes `/docs`
:::
:::

Indent a line to put it inside the folder above it. A name that ends in `/` is a folder, which
the reader can open and close. Text after two or more spaces is a note beside the name, and
settings for one line go in braces at its end. What the `tree` command prints can be pasted as
it is.

| Setting | On | Does |
|---|---|---|
| `closed` | `:::files`, a folder | Closes every folder, or that one |
| `open` | A folder | Opens it in a tree that is `closed` |
| `highlight` | A line | Marks the entry the text is about |
| `icon=database` | A line | Draws another icon than the one its name gives it |

A tree can also be a real folder of your project, so that it cannot go out of date. Name the
folders that pages may show in the site's program:

```blood
components: [bloodydocs.components.files_from(["content/docs/framework/writing"])],
```

Then a page draws one with `from`:

:::demo
::files{from="content/docs/framework/writing" only=".md"}
:::

The folder is read when the program starts, from where it runs. Hidden files are left out.

| Setting | On | Does |
|---|---|---|
| `from="..."` | `::files` | Draws that folder, named as in the program |
| `only=".md .json"` | `::files` | Keeps files with these names or endings |

## Struct fields

Paste the fields of a Blood struct, `///` comments included, and get a row for each. The rows
open to show the comment and the default.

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
:::

A comment is Markdown. A line that starts with `Deprecated:` strikes the name through and puts
the reason first. Every field has an address, made from the id and its name:
[`site-links`](#site-links).

| Setting | Does |
|---|---|
| `[Site]` | Names the struct over the rows |
| `#site` | What the fields' ids start with. Without it, the label |
| `open` | Opens every row |

When a field holds a function, say what goes in and out of it: `Param name:` and `Returns:` each
start a part that lasts until the next empty line. A type links to its page once you say where
that is, on a line of its own, the way Markdown defines a link.

:::demo
:::fields[Component]{open}
/// Turns one use of the component into HTML.
///
/// Param use: What the page wrote: the label, the settings and the content.
/// Returns: The HTML, or what `bloodydocs.problem` answers.
pub render: fn(use: Props) -> str

[Props]: /docs/framework/reference/api/components#Props
:::
:::

| Line | Does |
|---|---|
| `Param use: ...` | Explains a parameter. Its type is read from the field's |
| `Returns: ...` | Explains the answer |
| `Deprecated: ...` | Strikes the name through and gives the reason |
| `[Props]: ./api.md` | Links `Props` in every type and comment of the block |

## Comparisons

Two sides show a change, or a right way and a wrong one.

:::demo
:::compare
::side[Avoid]{tone=danger}
```blood
let name = user.name.clone()
greet(name)
```
::side[Prefer]{tone=tip}
```blood
greet(user.name)
```
:::
:::

With `slider`, two pictures of one size lie on top of each other under a handle.

:::demo
:::compare{slider}
::side[Smooth]
![A red disc with a smooth shadow](/img/cell-smooth.png)
::side[Dithered]
![The same disc drawn in two colors of square pixels](/img/cell-dithered.png)
:::
:::

| Setting | On | Does |
|---|---|---|
| `slider` | `:::compare` | Lays two pictures over each other. The arrow keys move the handle |
| `[Label]` | `::side` | Names the side. Without it, Before and After |
| `tone=tip` | `::side` | Colors the icon: a check for `tip`, a cross for `danger` |
| `icon=eye` | `::side` | Draws another icon |

## Pictures

A picture opens at full size when it is clicked, or with :kbd[Enter] when it has the focus.
:kbd[Esc] closes it.

:::demo
![A red disc drawn in square pixels](/img/cell-dithered.png "The quoted text is a caption."){width=480}
:::

A picture that is a link stays a link. `{zoom=off}` leaves one alone.

A gallery holds pictures that belong together. Enlarge one and the others follow: with
:kbd[Left] and :kbd[Right], the buttons and small pictures under it, or a swipe.

:::demo
:::gallery{cols=2}
![A red disc with a smooth shadow](/img/cell-smooth.png "Smooth")

![The same disc drawn in square pixels](/img/cell-dithered.png "Dithered")
:::
:::

| Setting | On | Does |
|---|---|---|
| `cols=2` | `:::gallery` | Sets 1 to 4 columns on wide screens. Without it, as many as fit |
| `width=480` | A picture | The width in pixels. `height` works the same way |
| `zoom=off` | A picture | Does not enlarge it |

## Diagrams

A `mermaid` code block is drawn when the site is built. It needs no JavaScript, and it follows
the theme. The first word says which kind of diagram it is:

| Starts with | Draws |
|---|---|
| `flowchart` or `graph` | Steps and choices, with shapes, labels, subgraphs and styles |
| `sequenceDiagram` | Who says what to whom, in order |
| `stateDiagram-v2` | What a thing can be, and what changes it |
| `classDiagram` | Types with their members, and how they relate |
| `erDiagram` | Entities with their attributes, and how many of each there are |

Mermaid's other kinds, such as `gantt` and `pie`, are not drawn: a page with one shows a problem.
So does a line that cannot be read, with its number.

:::demo
```mermaid title="From a file to a page"
flowchart LR
  md[Markdown] --> parse(Parse)
  parse --> ok{Any problems?}
  ok -->|no| html[HTML]
  ok -->|yes| stop([Stop the build])
  html -.-> index[(Search index)]
```
:::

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

A sequence can have `participant` and `actor` with another name after `as`, all of Mermaid's
arrows, `activate` and `deactivate` or `+` and `-`, notes, `create` and `destroy`, `box`,
`autonumber`, `title`, and the blocks `loop`, `alt`, `opt`, `par`, `critical`, `break` and `rect`.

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

A state can hold others between braces, divided by `--` when they are active at the same time.
`<<choice>>`, `<<fork>>` and `<<join>>` draw their shapes, and `direction` turns the drawing.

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

The colors come from the theme, so a color for a `box` or a `rect` is left out. `click`,
`linkStyle` and, outside flowcharts, `style` and `classDef` are read and ignored.

| Setting | Does |
|---|---|
| `title="..."` | A caption under the diagram, read first by screen readers |

A screen reader hears what is connected to what as sentences. A drawing that is wider than its
place shrinks a little, and then scrolls.

## The graph of pages

`::graph` draws each page of the site as a square and every link between two pages as a line.
Drag a page to move it, or follow it with a click. On a site with more pages than fit, a folder
is a block of small squares, and a click opens it.

:::demo
::graph[The whole site]{height=440}
:::

:::demo
::graph[Around this page]{height=260 near=1}
:::

| Setting | Does |
|---|---|
| `[Label]` | The title. Without it, Pages |
| `height=380` | The height in pixels, from 160 to 1200. Without it, 400 |
| `under="..."` | Keeps the pages whose address starts that way, such as `/docs/framework` |
| `near=1` | Keeps the pages within that many links of this one, up to 6 |
| `all` | Draws every page, with no folders |

The folders around the page you are on start open. The List button shows every page as a link,
which is how to reach them with a keyboard or a screen reader.

## GitHub

:::demo
::github[anomalyco/blood]{description="A systems language"}
:::

The card is a plain link, and showing it asks nothing of GitHub. With `live` the reader's
browser asks GitHub for the description and the numbers of stars and forks, once per visit.

| Setting | Does |
|---|---|
| `description="..."` | A sentence under the name |
| `live` | Loads the numbers from `api.github.com` |

## Banners

A banner is one line of news.

:::demo
:::banner{#banner-example icon=rocket}
Blood 0.0.19 is out. [Read what changed](./pages.md).
:::
:::banner
Without an id, a banner stays.
:::
:::banner{#dithered-example dithered}
**Version 2** has a new look.
:::
:::

| Setting | Does |
|---|---|
| `#banner-example` | Lets the reader dismiss it. It stays away for as long as the id stays the same |
| `icon=rocket` | Draws an icon before the text |
| `dithered` | Ends the banner in cells of the accent color |

A banner across the top of the whole site is a setting of the site: see
[Site](../reference/site.md). The theme has the same dithered look for it:

```blood title="site/main.blood"
theme: bloodydocs.theme.with(bloodydocs.theme.Options { banner: .Dithered }),
banner: "Version 2 is out. <a href=\"/docs\">See what is new</a>",
```

## Live views

`::ui[name]` runs one of the site's [live views](./live-views.md): a Blood `ui` program that
the reader can use.

:::demo
::ui[counter]{height=72}
:::

::ui[checklist]{height=280 title="A release checklist" source}

| Setting | Does |
|---|---|
| `height=200` | The height in pixels, from 40 to 2000. The reader can drag the lower edge |
| `title="..."` | The title. Without it, the view's name |
| `source` | Shows the Blood source from the start |
| `nosource` | Leaves out the source and its button |
| `theme=light` | Holds the view to one theme. Without it the view follows the page |

A view follows the page's theme when its `Model` has a field `theme: ui.tokens.Theme`, which the
page sets. One without the field is shown on a dark ground.

## Badges

:::demo
Search :badge[New]{tone=tip} works offline :badge[Beta]{tone=warning}, and the old index
:badge[Removed]{tone=danger icon=x} is gone. :badge[v0.0.19] :badge[Stable]{tone=note}
:badge[Pro]{tone=important}
:::

| Setting | Does |
|---|---|
| `tone=tip` | Colors it: `note`, `tip`, `important`, `warning` or `danger`. Without it, gray |
| `icon=x` | Draws an icon before the text |

## Keys

:::demo
Press :kbd[Mod+K] to search, :kbd[Shift+?] for help, or :kbd[Ctrl++] to zoom in.
:::

A `+` separates keys that are held together. `Mod` is :kbd[⌘] on Apple's computers and
:kbd[Ctrl] on others.

## Icons

:::demo
Open the :icon[menu] menu and choose :icon[sliders]{label="Settings"}.
:icon[droplet]{size=28}
:::

| Setting | Does |
|---|---|
| `label="Settings"` | Says what the icon means, where no text beside it does |
| `size=28` | The size in pixels, from 8 to 128. Without it, the size of the text |

These are the names, here and wherever a component takes `icon=`:

::icons

## Terms

A term explains itself where it is used: on hover, on focus and on a tap.

:::demo
Every value has one :term[owner]{def="The name a value belongs to. When it goes out of scope, the value is dropped."}.
To read a value without taking it, :term[borrow](./pages.md){def="A look at a value that leaves its owner in place."} it.
:::

| Setting | Does |
|---|---|
| `def="..."` | The definition, one or two sentences of plain text |
| `(address)` | Makes the term a link as well. On a touch screen the first tap explains and the second follows |

## Where components work

Write `:::` and `::` lines at the start of a line, outside a code fence. A block is always at
the top level of the page: it cannot sit inside a list item or a quote. An inline component
can go anywhere text can, headings and table cells included.

Nothing is called inside a code fence or a code span. To write an inline component's syntax as
plain text, put a backslash before the colon: `\:badge[text]`.
