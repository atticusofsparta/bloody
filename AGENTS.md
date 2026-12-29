# Working on Bloody

This repository holds the docs framework and its site, bloodydocs.com. All of it is written in Blood 0.0.26. [CONTRIBUTING.md](CONTRIBUTING.md)
has the folders, the tests and what a pull request needs. Read it before the first change. On Windows everything runs in WSL.

To write docs with Bloody and not change Bloody, read [skills/bloody/SKILL.md](skills/bloody/SKILL.md).

## Commands

```sh
blood check                                    # types and effects, in seconds
blood test packages/bloody/site_tests.blood    # the tests of one file
blood test                                     # all tests
blood lint                                     # no new warnings
cd site && blood run site.main -- check        # every page of the site
scripts/reference.sh site                      # after a change to a public name or its comment
```

`blood guide` and `blood guide std` explain the language and its library, without a network.

## Rules

- A change comes with a test in the `_tests.blood` file beside it, a sentence in `site/content/docs` when a reader or an author can see it, and
  a line under "Unreleased" in [CHANGELOG.md](CHANGELOG.md).
- `new.blood` is a copy of `packages/cli/new.blood`. Change the second and copy it over the first.
- After a change to a setting, write `site/public/bloody.schema.json` again with `bloody schema`, and set it in one of the two sites in
  `scripts/settings-test`.
- After a change to a command, a component or a setting of a page, correct `skills/bloody`. `scripts/skill-test.py` finds what is missing.
- `packages` use Blood's own library only. The exception is `packages/otel`.
- The files in `site/reference` are made. Do not edit them.
- One idea in each commit, with a message in the style of `git log`.
