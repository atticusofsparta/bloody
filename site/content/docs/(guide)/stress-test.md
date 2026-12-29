---
title: Stress test
description: A gigabyte of Markdown, made up and rendered in your browser by the engine that builds this site.
icon: flask
keywords: [performance, speed, benchmark, large, opentelemetry, trace]
---

Choose how much, and scroll through it. The text is Latin that means nothing, with everything in it that a page can have: 18 languages
of code, accordions in accordions, tabs, diagrams, tables, footnotes and formulas.

:::stress[engine]
:::accordion
::item[How does it work?]
The engine is Bloody's own Markdown and components, compiled to WebAssembly: a download of about half a megabyte. It makes up the text
as well, so nothing else is loaded. A thread for each core of your computer renders every section and counts what came out.

The page itself has only the sections near your screen, and makes the others when you get there. **Keep all of it on the page** leaves
that to the browser instead, for up to 10 MB.

::item[What is in the trace?]
**Save the trace** gives you the run as [OpenTelemetry](https://opentelemetry.io) writes traces: which thread rendered what and when,
how long each section took to show, and every frame that took more than 50 ms. Any viewer that reads OTLP as JSON opens it.

::item[Can I run it through a normal build?]
In a copy of [the repository](https://github.com/madster456/bloody), this makes 100 MB on 1,000 pages and builds a site of it:

```sh
blood run stress.main -- text 100 1000
STRESS_CONTENT=text blood run --release stress.site -- build
```
:::
:::
