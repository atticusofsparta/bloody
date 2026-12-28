---
title: Rules
description: Say what goes where, in a file of a few lines.
updated: 2026-12-02
---

Rules are lines in `tidy.toml`. The first one that fits a file decides.

```toml title="tidy.toml"
[[rule]]
match = "*.pdf"
to = "Documents/{year}"

[[rule]]
match = "*.jpg"
to = "Pictures/{year}"
```

## Patterns

`*` stands for any letters, and `{year}` for the year the file was made.

## Order

Put special rules over general ones.
