---
title: Directory trees
description: Walk a project the way git sees it with the walk package, and react to changes with watch.
icon: folder-open
---

After this page you can list the files of a project without its ignored folders, and be told when one of
them changes.

`std.fs_ops.walk_dir`, shown in [files and paths](./files.md), lists everything. These two packages do
what development tools need: `walk` follows `.gitignore`, and `watch` reports changes.

## Walk a project

```add
walk
```

```blood title="sources.blood" deps=walk
/// The Blood files below `root`, without hidden files and what `.gitignore` lists.
pub fn sources(root: str) -> Vec<str> needs { std.sys.Fs } {
    let options = walk.Options.new([root.clone()])
    options.excludes.push(walk.Glob.parse("vendor/**"))
    let files: Vec<str> = []
    let walker = walk.Walk.new(options)
    while walker.next() is .Some(entry) {
        if entry.kind == .File && entry.name.ends_with(".blood") {
            files.push(entry.rel.clone())
        }
    }
    files
}

test "ignored folders are skipped" {
    provide { std.sys.MemFs } {
        for dir in ["app/.git", "app/src", "app/out", "app/vendor"] {
            std.sys.Fs.make_dir_all(dir)?
        }
        std.sys.write_text("app/.gitignore", "out/\n")?
        for file in ["app/src/a.blood", "app/out/b.blood", "app/vendor/c.blood"] {
            std.sys.write_text(file, "")?
        }
        assert sources("app") == ["src/a.blood"]
    }
}
```

An entry has the full `path`, the path below its root as `rel`, the bare `name`, the `kind` and the
`depth`. The walker keeps going when it meets a directory it cannot open; `walker.all_errors()` lists
those afterwards.

By default `.gitignore` counts only inside a Git repository, as in ripgrep. The options that change what
is listed:

| Option | Effect |
|---|---|
| `hidden: true` | Includes names that start with a dot |
| `no_ignore: true` | Ignores the ignore files |
| `gitignore: .Always` | Follows `.gitignore` outside a repository too |
| `max_depth: 2` | Stops two levels below the root |
| `excludes` | Extra patterns to leave out, such as `*.lock` or `dist/**` |

## Watch for changes

```add
watch
```

`watch` uses the system's own notifications: inotify on Linux, FSEvents on macOS and change
notifications on Windows. It calls the C library, so the package that uses it needs an `ffi` field:

```blood title="package.blood"
Package {
    name: "rebuild"
    entry: "rebuild.main"
    ffi: Ffi {}
    deps: [
        Dep {
            name: "watch"
            source: .Blood
            caps: [.Clock, .Env, .Fs]
            allow_ffi: true
        }
    ]
    grants: [
        Grant { via: ["watch", "walk"], caps: [.Env, .Fs], allow_ffi: true }
    ]
}
```

```blood title="main.blood" cont
namespace rebuild

/// Waits up to `wait_ms` for changes and returns one line for each.
pub fn changes(mut watcher: watch.Watch, wait_ms: u64) -> Vec<str>
    needs { std.os.Libc, std.sys.Fs, std.sys.Clock } fails { std.sys.IoError }
{
    let batch: Vec<watch.Event> = []
    let _ = watcher.next_batch(mut batch, wait_ms)?
    let missed: Vec<watch.Overflow> = []
    let lines = [match event.kind {
        .Create => "new ${event.path}",
        .Update => "changed ${event.path}",
        .Delete => "gone ${event.path}",
    } for event in batch]
    if watcher.take_overflow(mut missed) > 0 { lines.push("too many, scan again") }
    lines
}

pub fn main() -> u8 needs { std.os.Libc, std.sys.Host } {
    try {
        let config = watch.Config.new()
        config.gitignore = true
        config.ignore = [".git", "out"]
        let watcher = watch.Watch.open(move config)?
        defer watch.Watch.close(move watcher)
        if watcher.attach(".") is .None {
            std.sys.Stdio.eprintln("cannot watch this folder")
            return 1
        }
        while true {
            for line in changes(mut watcher, 1000)? {
                std.sys.Stdio.write_out("$line\n")?
            }
        }
        0
    } catch { std.sys.IoError { .. } => 1 }
}

test "a new file is reported" {
    provide { std.os.Libc, std.sys.Host } {
        std.test.with_temp_dir("watch") { dir =>
            let watcher = watch.Watch.open(watch.Config.new())?
            defer watch.Watch.close(move watcher)
            assert watcher.attach(dir) is .Some(_)
            std.sys.write_text(std.path.join(dir, "a.txt"), "hello")?
            let seen = changes(mut watcher, 2000)?
            assert seen.any { line => line == "new ${std.path.join(dir, "a.txt")}" }
        }?
    }
}
```

Changes that arrive close together come as one batch, with one event for each path. `coalesce_ms` sets
how long it waits for more, 50 ms unless you change it.

:::note[Files that come and go]
Many programs save a file by writing a second one beside it and renaming that over the first. Blood's own
`std.sys.write_text` does. You then also see a `gone` event for the temporary name, so match the names
you care about instead of counting events.
:::

When changes arrive faster than your program reads them, the system drops some. `take_overflow` tells
you: walk the tree again, since the lost events cannot be asked for.
