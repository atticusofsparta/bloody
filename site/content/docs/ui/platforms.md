---
title: Platforms
description: What ui needs on each system to build and to run.
icon: cpu
---

`ui` brings its own code for each system and is compiled along with your program.

| System | Draws with | You need |
|---|---|---|
| macOS 15 or newer, Apple silicon | Metal | Xcode Command Line Tools 16.3 or newer |
| Linux, Wayland or X11 | Vulkan, through `wgpu-native` | Clang 19 or newer, a Vulkan driver, `wgpu-native` 29 in `/usr/local`, and the development packages of Wayland, XCB, xkbcommon, FreeType, HarfBuzz and Fontconfig |
| Windows 10 and 11, x86-64 | Direct3D 12 | Visual Studio Build Tools with the C++ workload and a Windows SDK. Blood calls its Windows support experimental |
| A browser | WebGPU, or a 2D canvas | Clang and `wasm-ld` 19 or newer |

This list is taken from Blood 0.0.19. Of these, only the browser was tried for these pages.

## Differences

- `ui.Mods { cmd: true }` is Command on a Mac, and Ctrl on Linux and Windows.
- Frosted glass behind a panel is drawn on macOS only.
- Triangles have rough edges on Linux.
- Symbols come from the system, and look like it. [The browser draws none](/docs/ui/browser#what-is-different).

## Phones

`ui.ios` and `ui.android` draw a `ui` program on a surface in your app. These pages do not cover them.
