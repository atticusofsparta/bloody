---
title: Differences and fuzzy search
description: Show what changed between two texts, apply a patch, and rank a list by what a user types.
icon: branch
---

After this page you can produce and apply patches with `diff`, and build the search box of a picker with
`fuzzy`.

## Compare two texts

```add
diff
```

`diff` can also be built as a C library. For that reason it asks for the right to export C functions, and
`blood pkg add diff` prints the lines to approve.

```blood title="patch.blood" deps=diff
test "make and apply a patch" {
    let before = "port = 8000\nhost = local\n"
    let after = "port = 8080\nhost = local\n"

    let patch = diff.format_unified(before, after, "old.toml", "new.toml", 3)
    assert patch.to_str()? == """
        --- old.toml
        +++ new.toml
        @@ -1,2 +1,2 @@
        -port = 8000
        +port = 8080
         host = local

        """
    assert diff.apply_unified(before, patch)?.to_str()? == after
}
```

The number is how many unchanged lines to show around each change. Two equal texts give an empty patch,
which `apply_unified` refuses, so check for that first. `apply_unified` never guesses: when the text
around a change differs from what the patch expects, it fails with the line of the patch.

To show changes in your own way, `diff.diff_lines` returns runs of lines that are equal, deleted or
inserted:

```blood title="count.blood" deps=diff
/// How many lines were added and removed.
pub fn changed_lines(before: str, after: str) -> (u64, u64) {
    let added: u64 = 0
    let removed: u64 = 0
    for edit in diff.diff_lines(before, after) {
        match edit.op {
            .Insert => added += edit.b_len,
            .Delete => removed += edit.a_len,
            .Equal => {},
        }
    }
    (added, removed)
}

test "count changes" {
    assert changed_lines("a\nb\nc\n", "a\nx\ny\nc\n") == (2, 1)
}
```

`diff.compare` takes options, for example to ignore changes in spaces.

## Rank a list by what someone types

```add
fuzzy
```

```blood title="picker.blood" deps=fuzzy
/// The best matches for `typed`, best first.
pub fn pick(typed: str, choices: [str]) -> Vec<str> {
    let matcher = fuzzy.Matcher.new(.Smart)
    let hits = matcher.rank_lines(typed, choices, 10, .Fuzzy)
    [choices[hit.index].clone() for hit in hits]
}

test "letters may be apart" {
    let files = ["src/main.blood", "src/markdown.blood", "docs/index.md"]
    assert pick("mkd", files) == ["src/markdown.blood"]
}
```

`.Smart` ignores case until the user types a capital letter. Words separated by spaces must all match,
and the usual signs of `fzf` work: `^src`, `blood$`, `!test`.

To mark the letters that matched, ask for their positions with `matcher.match_indices(typed, choice)`.
Keep one `Matcher` for as long as the picker is open: it reuses its memory.
