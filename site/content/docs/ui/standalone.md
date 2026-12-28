---
title: One without the rest
description: Take a component, or a few, into a page or a program that is not a Bloodydocs site.
---

A component is a function that answers HTML. It needs a stylesheet, for some things a script, and nothing else: no
site, no theme, no folder of pages.

## In a page of your own

Add the packages, and put three constants in your page: the [tokens](./theme/tokens.md), the style of the components
and their script.

```blood deps=bloodydocs title="help.blood"
pub fn help_page() -> str {
    let questions = bloodydocs.components.accordion(bloodydocs.Props {
        attrs: [bloodydocs.Attr { name: "single" }],
        parts: [
            bloodydocs.Part { label: "How do I sign in?", body: "<p>With the link in the mail.</p>" },
            bloodydocs.Part { label: "How do I leave?", body: "<p>In the settings, at the end.</p>" },
        ],
    })
    "<!doctype html>
<html lang=\"en\">
<meta charset=\"utf-8\">
<meta name=\"viewport\" content=\"width=device-width\">
<title>Help</title>
<style>${bloodydocs.theme.TOKENS}${bloodydocs.components.STYLE}</style>
$questions
<script>${bloodydocs.components.SCRIPT}</script>
</html>"
}
```

Any server or tool can send that page. The text is set in the page's own typeface. On more than one page, write the constants to files and link them, so that a browser
fetches them once.

| Constant | What it holds |
|---|---|
| `bloodydocs.theme.TOKENS` | The custom properties, light and dark |
| `bloodydocs.components.STYLE` | The style of all components |
| `bloodydocs.components.SCRIPT` | What they do beyond HTML |
| `bloodydocs.components.CODE_STYLE` | The style of [code blocks](./components/code-block.md) |
| `bloodydocs.components.CODE_SCRIPT` | Their copy buttons and tabs |

Pictures enlarge inside an element with the class `bd-prose`, so that a logo elsewhere on the page does not.

## With colors you have

The style reads tokens and sets none, so a page with colors of its own can leave `TOKENS` out and give the names your
values. For an accordion, these are all of them:

```css
:root {
  color-scheme: light dark;
  --bd-ink: light-dark(#1c1b1a, #f0eeeb);
  --bd-muted: light-dark(#6b6762, #a8a39c);
  --bd-raised: light-dark(#f4f2ee, #22201e);
  --bd-panel: light-dark(#ffffff, #161412);
  --bd-active: light-dark(#e6e2db, #2e2b28);
  --bd-radius-card: 10px;
}
```

Text takes `--bd-ink` and `--bd-muted` in every component, and each one's page names what else it draws with.

## Without the script

Most components are finished without it. These do less:

| Component | Without the script |
|---|---|
| [Tabs](./components/tabs.md) and [code tabs](./components/code-tabs.md) | All panels stand under each other, with their labels |
| [Banner](./components/banner.md) | It cannot be dismissed |
| [Comparison](./components/compare.md) | Two pictures stand beside each other |
| [Pictures](./components/image.md) and [galleries](./components/gallery.md) | They do not enlarge |
| [Code blocks](./components/code-block.md) | They have no copy button |
| [Graph](./components/graph.md) | It says that it needs JavaScript |

## Markdown with some of them

The Markdown renderer takes a list of components. Give it only those you want, and it reports every other name as a mistake.

```blood deps=bloodydocs
let page = bloodydocs.markdown.render(":::tip\nSave often.\n:::\n", bloodydocs.markdown.Options {
    components: [
        bloodydocs.Component { name: "tip", render: bloodydocs.components.callout },
        bloodydocs.Component { name: "tabs", render: bloodydocs.components.tabs, part: "tab" },
    ],
})
assert page.problems.len() == 0
assert page.html.contains("bd-callout-tip")
```

`page.html` goes into the page like the accordion above. The [headless core](../headless/index.md) has the rest: a tree of pages, search,
and the server.

## A site without the components

`Site.components` adds to the built-in ones. A theme of your own does not have to use their style and script:
[Replace the theme](./layouts/index.md#your-own-layout) shows what one is made of.
