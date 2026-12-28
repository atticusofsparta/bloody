---
title: Tokens
description: Every custom property the theme and the components draw with, light and dark.
---

Set one again in `Site.style`, and everything that uses it follows. A color holds both of its values in
`light-dark()`, and `color-scheme` picks one: a part of a page with `color-scheme: dark` is dark in
both themes.

```css
:root { --bd-panel: light-dark(#fffdf8, #161412); }
```

::tokens
