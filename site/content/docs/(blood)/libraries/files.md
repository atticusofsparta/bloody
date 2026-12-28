---
title: Files and paths
description: Read, write, list and copy files with std.sys.Fs, build paths, and test file code without a disk.
icon: folder
---

After this page you can read and write files, walk a directory, build paths, and test all of it in memory.

Everything here is in `std`. File access goes through one service, `std.sys.Fs`, so a function that
touches files says so with `needs { std.sys.Fs }`. A program gets the real file system by providing
`std.sys.Host` in `main`; a test provides `std.sys.MemFs` instead.

## Read and write text

```blood title="notes.blood"
/// Adds a line to a notes file and returns how many lines it holds.
pub fn add_note(path: str, note: str) -> u64
    needs { std.sys.Fs } fails { std.sys.IoError, std.Malformed }
{
    let text = if std.sys.Fs.exists(path)? { std.sys.Fs.read_text(path)? } else { "" }
    text.push("$note\n")
    std.sys.write_text(path, text)?
    text.lines().len()
}

test "notes pile up" {
    provide { std.sys.MemFs } {
        assert add_note("notes.txt", "buy milk")? == 1
        assert add_note("notes.txt", "sharpen pencils")? == 2
        assert std.sys.Fs.read_text("notes.txt")? == "buy milk\nsharpen pencils\n"
    }
}
```

`read_text` checks that the file is UTF-8 and fails with `std.Malformed` when it is not. For any other
file use `std.sys.Fs.read`, which returns a `Vec<u8>`, and `std.sys.Fs.write`, which takes one.

Both replace the file in one step: another program reading it sees the old contents or the new, never
half of each. They also wait until the data is on the disk. When you write many small files and can
afford to lose the last ones in a power cut, `std.sys.Fs.write_atomic(path, bytes)` skips that wait.

## Handle a missing file

Every operation fails with `std.sys.IoError`, which holds the `path` and a `kind`. Match on the kind to
treat one case and pass the rest on:

```blood title="settings.blood"
/// The settings file's text, or the defaults when there is no file yet.
pub fn load_settings(path: str) -> str
    needs { std.sys.Fs } fails { std.sys.IoError, std.Malformed }
{
    try { std.sys.Fs.read_text(path)? } catch {
        std.sys.IoError { kind: .NotFound, .. } => "theme = \"dark\"\n",
        _ => ?,
    }
}

test "a missing file means the defaults" {
    provide { std.sys.MemFs } {
        assert load_settings("app.toml")? == "theme = \"dark\"\n"
    }
}
```

The other kinds you are likely to meet are `Denied`, `Exists`, `IsDir`, `NotDir` and `NotEmpty`.

## List a directory

`std.sys.Fs.list` returns the entries of one directory. `std.fs_ops.walk_dir` returns everything below
it, in the same order on every run, and never follows symbolic links.

```blood title="report.blood"
/// The total size of the `.log` files below `root`.
pub fn log_bytes(root: str) -> u64 needs { std.sys.Fs } fails { std.sys.IoError } {
    let total: u64 = 0
    for entry in std.fs_ops.walk_dir(root)? {
        if entry.is_dir || !entry.path.ends_with(".log") { continue }
        total += std.sys.Fs.stat(entry.path)?.len
    }
    total
}

test "only logs count" {
    provide { std.sys.MemFs } {
        std.sys.Fs.make_dir_all("var/app")?
        std.sys.write_text("var/app/today.log", "12345")?
        std.sys.write_text("var/app/readme.md", "not a log")?
        assert log_bytes("var")? == 5
    }
}
```

To skip what `.gitignore` lists, or to be told when files change, use the
[`walk` and `watch` packages](./directory-trees.md).

## Read a large file in pieces

Open the file, read into a buffer you reuse, and close it with `defer`. An open file is a `linear`
value: the compiler refuses a program that forgets to close it.

```blood title="count.blood"
/// Counts line breaks without holding the file in memory.
pub fn count_lines(path: str) -> u64 needs { std.sys.Fs } fails { std.sys.IoError } {
    let file = std.sys.Fs.open(path, .Read)?
    defer std.sys.Fs.close_quiet(move file)
    let chunk = std.bytes.Bytes.with_capacity(65536)
    let lines: u64 = 0
    while std.sys.Fs.read_some(file, mut chunk)? > 0 {
        for byte in chunk.view_of() {
            if byte == '\n' { lines += 1 }
        }
        chunk.clear()
    }
    lines
}

test "three lines" {
    provide { std.sys.MemFs } {
        std.sys.write_text("poem.txt", "one\ntwo\nthree\n")?
        assert count_lines("poem.txt")? == 3
    }
}
```

`.Read` is one of the ways to open a file. `.Append` adds to the end, `.Truncate` starts it over, and
`.CreateNew` fails when the file is already there.

## Build paths

`std.path` works on text and never touches the disk. It uses the separator of the system the program
runs on.

```blood title="paths_tests.blood"
test "paths" {
    let photo = std.path.join("albums/2026", "beach.jpeg")
    assert photo == "albums/2026/beach.jpeg"
    assert std.path.file_name(photo)? == "beach.jpeg"
    assert std.path.extension(photo)? == "jpeg"
    assert std.path.with_extension(photo, "png")? == "albums/2026/beach.png"
    assert std.path.parent(photo)? == "albums/2026"
    assert std.path.normalize("albums/./2025/../2026") == "albums/2026"
    assert std.path.relative("/srv/app", "/srv/app/logs/today.log") == "logs/today.log"
}
```

A `str` is always UTF-8, and file names on Linux do not have to be. When you must handle every name a
disk can hold, use `std.path.OsPath` and the operations that end in `_os`, such as `read_into_os`.

:::warning[Paths from outside]
`join` returns its second argument unchanged when that is an absolute path, and `..` is kept. Before you
open a path that came from a request or an archive, normalize it and check that it is still under the
folder you meant.
:::

## Test with files

`provide { std.sys.MemFs }` gives each test an empty file system in memory, as above. When the code under
test starts another program, or you want the real disk, use a temporary directory. `with_temp_dir`
removes it afterwards:

```blood title="disk_tests.blood"
test "copies keep their contents" {
    provide { std.sys.Host } {
        std.test.with_temp_dir("copy") { dir =>
            let source = std.path.join(dir, "a.txt")
            let target = std.path.join(dir, "b.txt")
            std.sys.write_text(source, "hello")?
            assert std.sys.Fs.copy_file_with(source, target, .{})? == 5
            assert std.sys.Fs.read_text(target)? == "hello"
        }?
    }
}
```
