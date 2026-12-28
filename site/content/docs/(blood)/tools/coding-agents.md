---
title: Coding agents
description: Help an AI assistant write Blood that compiles, by letting it look things up.
icon: sparkle
---

After this page your coding agent knows where to look instead of guessing.

Blood is new, so most models have seen little of it, and some have learned older versions. An agent does
well when it can read the current rules and run the compiler.

## Give it the skill

The Blood repository has a skill: a folder of instructions, examples and error explanations for agents.
Paste this into yours:

```text
Set up Blood from https://github.com/anomalyco/blood and read its skill.
```

To install it yourself, copy `skills/blood` to where your agent keeps its skills. For Claude Code, that is
`~/.claude/skills/blood`. Take it from the tag of your compiler, so that both speak about the same version:

```sh
git clone --depth 1 --branch v0.0.19 https://github.com/anomalyco/blood
```

## Keep the project notes

`blood new` writes an `AGENTS.md`, which many agents read at the start. It names the commands that matter.
Add what is special in your project: how it is divided, what must not change, and which tests take long.

## Commands that agents use well

| Command | Why |
| --- | --- |
| `blood guide std` | exact signatures of the everyday functions |
| `blood guide effects` | the rules of one topic on one page |
| `blood map 'http.*' --sig` | what a package really has, in the version you use |
| `blood show --docs NAME` | how to call one function |
| `blood test` | checks and runs what the last change affects |

Errors name what is wrong, where, and often what to write instead. An agent that runs `blood test` after
each step corrects itself.

Output is shorter when it goes to a program and not to a terminal, which saves reading. Add `--json` for
data.

## Let an agent read these pages

Every page here is available as Markdown. Add `.md` to its address, or start from
[`/llms.txt`](/llms.txt), which lists them all.

## Review what it wrote

- Look at changes to `package.blood` first. A new line in `caps`, a `Grant` or `allow_ffi` gives code more
  rights. See [Approve access](./packages.md#approve-access).
- Read the tests. A test that asserts little proves little. `blood lint` reports tests without any
  assertion.
- Watch for `catch { _ => ... }`, which hides failures.
