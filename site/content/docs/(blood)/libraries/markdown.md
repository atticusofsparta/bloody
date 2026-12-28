---
title: Markdown and source code
description: Render Markdown to HTML or to a terminal, and color source code line by line.
icon: markdown
---

After this page you can turn Markdown into HTML or styled terminal text, and highlight code.

## Render Markdown

```add
md
```

```blood title="render.blood" deps=md
test "render to HTML" {
    let html = md.to_html("# Release notes")
    assert html == "<h1 id=\"release-notes\">Release notes</h1>\n"
    assert md.to_html("Click <b>here</b>") == "<p>Click &lt;b&gt;here&lt;/b&gt;</p>\n"
}
```

HTML inside the Markdown is escaped, and links may only be relative or use `http:`, `https:` or
`mailto:`. That makes the result safe to show even when a stranger wrote the text. For text of your own,
set `unsafe_html: true` in the options to let HTML through.

`md.to_html_with` takes the flavor:

| Options | Flavor |
|---|---|
| `md.Options.plain()` | What `to_html` uses: tables, task lists and an id on every heading |
| `md.Options.commonmark()` | CommonMark, nothing else |
| `md.Options.gfm()` | GitHub's flavor |

`md.to_ansi(text, 80)` renders for a terminal that is 80 columns wide.

## Render while the text arrives

A chat or a long file comes in pieces. `md.HtmlStream` gives you the finished part after each one:

```blood title="stream.blood" deps=md
test "finished blocks come out early" {
    let stream = md.HtmlStream.new(md.Options.plain())
    assert stream.render("First para") == ""
    assert stream.render("graph.\n\nSecond") == "<p>First paragraph.</p>\n"
    assert stream.finish() == "<p>Second</p>\n"
}
```

`md.EventStream` works the same way and gives you headings, paragraphs and lists as values instead of
HTML, for a renderer of your own.

## Color source code

```add
syntax
```

`syntax` splits a line into spans and says what each one is. You choose the colors:

```blood title="highlight.blood" deps=syntax
/// Marks keywords in `code` with asterisks.
pub fn mark_keywords(language: str, code: str) -> str {
    let lexer = syntax.start(language)
    let spans: Vec<syntax.Span> = []
    let out = ""
    for line in std.text.lines(code) {
        syntax.lex_line(mut lexer, line, mut spans)
        for span in spans {
            let piece = line[span.start..span.end]
            out = if span.tone == .Keyword { "$out*$piece*" } else { "$out$piece" }
        }
        out = "$out\n"
    }
    out
}

test "find keywords" {
    let marked = mark_keywords("python", "def go():\n    return 1")
    assert marked == "*def* go():\n    *return* 1\n"
}
```

Use one lexer for a whole file and feed it the lines in order. It remembers comments and strings that go
on over several lines.

It knows Blood, Rust, TypeScript and JavaScript, Python, shell scripts, JSON, C, SQL and diffs. A name it
does not know gives plain text.
