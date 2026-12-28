---
title: Compression and archives
description: Compress bytes, unpack input from strangers safely, and read and write zip and tar files.
icon: box
---

After this page you can compress and unpack data, and make and open archives.

## Compress and unpack

gzip, DEFLATE and Zstandard are part of `std`:

```blood title="gzip.blood"
test "gzip there and back" {
    let text = "the same words, the same words, the same words"
    let small = std.compress.gzip.compress(text)
    assert small.len() < text.len()
    assert std.text.from_utf8(std.compress.gzip.decompress(small, 1_000_000)?)? == text
}
```

The second argument of `decompress` is the largest result you accept, in bytes. A small file can unpack
to gigabytes, so every decoder in Blood asks for this limit and fails when the data goes past it. Pick
the largest size that makes sense for your program.

| Format | Where | Compresses | Unpacks |
|---|---|---|---|
| gzip | `std.compress.gzip` | yes | yes |
| DEFLATE and zlib | `std.compress.deflate` | yes | yes |
| Zstandard | `std.compress.zstd` | yes | yes |
| Brotli | package `brotli` | no | yes |
| LZ4 | package `lz4` | yes | yes |
| Snappy | package `snappy` | yes | yes |
| xz | package `xz` | yes | yes |

For most data, take gzip. Every other tool can read it. If you compress a lot, take Zstandard. With 12 MB of
source code, both came out at 2.4 MB, Zstandard packed twice as fast, and gzip unpacked twice as fast. Use
the others when something else asks for them.

## Write a zip file

```add
zip
```

```blood title="export.blood" deps=zip
/// Puts a report and its data into one zip file.
pub fn export_report(report: str, rows: str) -> Vec<u8> fails { zip.Error } {
    let archive = zip.Archive.new()
    archive.put("report.md", report, .Deflated)?
    archive.put("data/rows.csv", rows, .Deflated)?
    archive.to_bytes()
}

test "the files are inside" {
    let archive = zip.Archive.from_bytes(export_report("# May", "a,b\n1,2\n")?)?
    let names = [entry.path.clone() for entry in archive.entries()]
    assert names == ["report.md", "data/rows.csv"]
    let report = archive.bytes("report.md", zip.Options.default())?
    assert std.text.from_utf8(report)? == "# May"
}
```

Use `.Stored` for files that are compressed already, such as photos. The same input always gives the same
bytes, because the times inside the archive are fixed.

## Read and write tar

```add
tar
```

A tar file is a stream. Write one entry after the other into a buffer:

```blood title="pack.blood" deps=tar
pub fn pack(files: [(str, str)]) -> Vec<u8> fails { tar.Error } {
    let out: Vec<u8> = []
    let writer = tar.Writer.new()
    for (path, text) in files {
        writer.write_entry(tar.Header.file(path, text.len()), text, mut out)?
    }
    writer.finish(mut out)?
    out
}
```

Read it back in steps. The reader asks for more input until it has seen the end:

```blood title="pack.blood" cont
pub fn unpack(data: [u8]) -> Vec<(str, str)> fails { tar.Error, std.Malformed } {
    let files: Vec<(str, str)> = []
    let reader = tar.Reader.with_options(tar.Options.extract())
    reader.push(data)
    reader.finish()
    let path = ""
    let content = std.bytes.Bytes.new()
    while true {
        match reader.next()? {
            .Entry(header) => {
                path = header.path.clone()
                content.clear()
            },
            .Data { at, len } => content.push_bytes(reader.buffer()[at..at + len]),
            .EntryEnd => files.push((path.clone(), content.to_str()?)),
            .End | .NeedMore => break,
        }
    }
    reader.expect_end()?
    files
}

test "there and back" {
    let data = pack([("notes/a.txt", "first"), ("notes/b.txt", "second")])?
    assert unpack(data)? == [("notes/a.txt", "first"), ("notes/b.txt", "second")]
}
```

`tar.Options.extract()` refuses names that lead out of the folder, such as `../../etc/passwd`, names that
occur twice, and files placed behind a symbolic link. Use it for every archive you did not make yourself.

For a `.tar.gz`, unpack the gzip layer first. For a file too large for memory, call `reader.push` with one
piece at a time and go on until `next` answers `.NeedMore`.

:::warning[zip leaves the names to you]
`zip` returns names as they are stored. Before you write an entry to disk, check that its name does not
start with `/` and has no `..` in it.
:::
