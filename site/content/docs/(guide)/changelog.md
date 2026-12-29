---
title: Changelog
description: Every release of Bloody, the newest first.
icon: clock
keywords: [releases, versions, what is new, breaking changes]
---

::include(../../../../CHANGELOG.md#changelog)

## Move to another release

::::steps
### Read what changed

Look at everything above the release that your site is on.

### Name the new one

Change the two tags in `package.blood`. When the release is for another version of Blood, change `toolchain` too.

### Fetch it and check

```sh
blood pkg lock
blood run -- check
```
::::
