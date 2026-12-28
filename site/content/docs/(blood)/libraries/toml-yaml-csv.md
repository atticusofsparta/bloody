---
title: TOML, YAML and CSV
description: Read and write the three text formats that people edit by hand.
icon: file-text
---

After this page you can read these formats, find the line of a mistake, and change a TOML file without
losing its comments.

For settings of your own program, start with [configuration](./configuration.md) instead: it reads TOML
into a struct for you.

## Read TOML

```add
toml
```

```blood title="read.blood" deps=toml
pub struct Job { name: str, steps: Vec<str> }

pub fn read_jobs(text: str) -> Vec<Job> fails { toml.Error } {
    let document = toml.parse(text)?
    let jobs: Vec<Job> = []
    for job in document.get_array("job") ?? [] {
        let steps: Vec<str> = []
        for step in job.get_array("steps") ?? [] {
            if step is .Str(name) { steps.push(name.clone()) }
        }
        jobs.push(Job { name: job.get_str("name") ?? "unnamed", steps })
    }
    jobs
}

test "read an array of tables" {
    let jobs = read_jobs("[[job]]\nname = 'docs'\nsteps = ['build', 'ship']\n")?
    assert jobs[0].name == "docs" && jobs[0].steps == ["build", "ship"]
}

test "a mistake has a line" {
    let result = try read_jobs("[[job]]\nname = docs\n")
    assert result is .Err(error) && error.line == 2
}
```

`get_str`, `get_int` and the others return `.None` both when the key is missing and when the value has
another type. `toml.Value.query(move document, "job[0].name")` follows a path in one step.

## Change TOML and keep the comments

`set_value` replaces one value in the text and leaves everything else as it was. The new value is TOML, so
a string needs its quotes:

```blood title="edit.blood" deps=toml
test "comments stay" {
    let before = "# Released by hand\nversion = '1.0.0' # keep in step\n"
    let after = toml.set_value(before, "version", "'1.1.0'")?
    assert after == "# Released by hand\nversion = '1.1.0' # keep in step\n"
}
```

`toml.delete_path` removes a key or a table, `toml.edit` applies several changes at once, and
`toml.format` tidies a whole file.

## Read YAML

```add
yaml
```

A `yaml.Doc` is one block of nodes. You hold a node's id and ask the document about it:

```blood title="workflow.blood" deps=yaml
/// The names of the jobs that run on `system`.
pub fn jobs_on(text: str, system: str) -> Vec<str> fails { yaml.Error } {
    let doc = yaml.parse(text)?
    let names: Vec<str> = []
    let .Some(root) = doc.root_id() else { return names }
    let .Some(jobs) = doc.get(root, "jobs") else { return names }
    for i in 0..doc.child_count(jobs) {
        let .Some(job) = doc.at(jobs, i) else { continue }
        let .Some(runs_on) = doc.get(job, "runs-on") else { continue }
        let .Some(name) = doc.get(job, "name") else { continue }
        if (doc.as_str(runs_on) ?? "") == system { names.push(doc.as_str(name) ?? "") }
    }
    names
}

test "read a list of jobs" {
    let text = "jobs:\n  - name: test\n    runs-on: linux\n"
    text.push("  - name: sign\n    runs-on: macos\n")
    assert jobs_on(text, "macos")? == ["sign"]
}
```

`yaml.parse` reads one document, and `yaml.parse_all` a stream with `---` between documents. Aliases are
not followed until you call `doc.resolve(id)`. `yaml.emit(doc)` writes a document back.

:::note[Duplicate keys]
A repeated key is accepted by default. Set `allow_duplicate_keys: false` in `yaml.Options` and use
`yaml.parse_with` to refuse it.
:::

## Read CSV

```add
csv
```

A cursor walks the rows. It fills the same record each time, so copy what you keep:

```blood title="totals.blood" deps=csv
/// Adds up the numbers in the second column, below a header line.
pub fn total(data: [u8]) -> u64 fails { csv.Error, std.Malformed, std.Overflow } {
    let options = csv.Options.rfc4180()
    let cursor = csv.Cursor.new(csv.bom_len(data), 1)
    let record = csv.OwnedRecord.new()
    let _ = cursor.next_record(data, options, mut record)?
    let sum: u64 = 0
    while cursor.next_record(data, options, mut record)? is .Some(_) {
        sum += std.num.parse_u64(std.text.from_utf8_slice(record.field(1))?)?
    }
    sum
}

test "quoted fields may hold commas and line breaks" {
    assert total("item,count\n\"tea, green\",4\n\"cup\n(large)\",12\n")? == 16
}
```

`bom_len` skips the invisible mark that spreadsheet programs like to put at the start of a file.

For a file that does not fit in memory, `csv.StreamReader` takes one chunk at a time. `csv.Options.tsv()`
reads tab-separated text, and the `delimiter` field covers the rest.

## Write CSV

`write_field` adds the quotes a field needs. You write the separators and line ends:

```blood title="export.blood" deps=csv
pub fn to_csv(rows: [Vec<str>]) -> std.bytes.Bytes {
    let options = csv.Options.rfc4180()
    let out = std.bytes.Bytes.new()
    for row in rows {
        for i in 0..row.len() {
            if i > 0 { out.push_str(",") }
            csv.write_field(mut out, row[i], options)
        }
        out.push_str("\r\n")
    }
    out
}

test "only fields that need quotes get them" {
    assert to_csv([["tea, green", "4.50"]]).to_str()? == "\"tea, green\",4.50\r\n"
}
```
