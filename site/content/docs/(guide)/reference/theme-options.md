---
title: Theme options
description: What `bloodydocs.theme.with` takes, and the values of each choice.
icon: sliders
---

[The theme page](../customize/theme.md) shows them in use.

```blood deps=bloodydocs
let theme = bloodydocs.theme.with(bloodydocs.theme.Options { radius: .Small })
```

## Options

::type[bloodydocs.theme.Options]

## Layout

::type[bloodydocs.theme.Layout]

## Radius

::type[bloodydocs.theme.Radius]

## Contents

::type[bloodydocs.theme.Contents]

## Face

::type[bloodydocs.theme.Face]

`Face.geist(file)` and `Face.geist_mono(file)` make one for each of the two typefaces, with their `stand_in`.

## Tokens

The custom properties the theme draws with, as they are in its stylesheet:

::include(../../../../../packages/theme/tokens.blood){lang=css title="Tokens"}
