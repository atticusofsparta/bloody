---
title: Search
description: The index is built with the site and searched in the reader's browser.
---

## How it works

Every build writes `assets/search.json`. It holds one record for each page and one for each
heading, with the text under it. Code blocks are left out, so a search for a word finds
prose, not every listing that happens to contain it.

The search box loads the index the first time it is opened, then filters it as you type.
Every word you type has to match; a match in a heading counts for more than one in the text.

Open it with <kbd>Ctrl K</kbd>, <kbd>⌘ K</kbd> or <kbd>/</kbd>. Arrow keys move through the
results and <kbd>Enter</kbd> opens one.

## The index in your own code

`Site.search_index` gives you the same JSON, and `bloodydocs.search.Index` builds one record
set at a time:

```blood
let index = bloodydocs.search.Index.new()
for i in 0..source.pages.len() {
    index.add(source.pages[i], site.render(source, i))
}
let json = index.finish()
```

Each record has the address (`u`), the page's title (`p`), the heading (`h`, empty for the
page itself) and the text (`t`).

## For language models

A build also writes `llms.txt`, a list of every page with its description, and
`llms-full.txt`, the Markdown of the whole site in reading order.
