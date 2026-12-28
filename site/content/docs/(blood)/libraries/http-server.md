---
title: HTTP servers
description: Serve a JSON API from a typed service, answer errors with the right status, and test it without a socket.
icon: globe
---

After this page you have a small web service with typed routes, and tests for it that open no port.

```add
http
```

`http` needs access to the network, the clock and a few other things, so `blood pkg add http` prints the
lines to approve before it changes anything. [Packages](../tools/packages.md#approve-access) explains
them.

:::warning[TLS is not ready for production]
The TLS in this package is an early version that nobody has audited. Put a server that you run for others
behind a proxy that handles HTTPS.
:::

## Describe the API

Each function of a `service` is one route. `@derive(http.Api)` writes the code that reads the request and
encodes the answer:

```blood title="main.blood" deps=http
namespace notes

@derive(std.Json, Eq, Show)
pub struct Note { id: u64, text: str }

@derive(std.Json)
pub struct NewNote { text: str }

pub enum NoteError { Missing { id: u64 }, Empty }

impl http.Status for NoteError {
    fn status(e: NoteError) -> u16 {
        match e { .Missing { .. } => 404, .Empty => 422 }
    }
}

@derive(http.Api)
@http.api(prefix: "/notes")
pub service Notes {
    /// Lists the notes that contain `q`, or all of them.
    @http.get(path: "/")
    fn list(q: Option<str>) -> Vec<Note>

    /// Returns one note.
    @http.get(path: "/{id}")
    fn read(id: u64) -> Note fails { NoteError }

    /// Saves a note.
    @http.post(path: "/", status: 201)
    fn add(input: NewNote) -> Note fails { NoteError }
}
```

Where a parameter comes from follows from its name and type:

- A name in the path, like `{id}`, is read from the path.
- A plain value that is not in the path, like `q`, is read from the query string. `Option` makes it
  optional.
- A struct is read from the JSON body.

`@http.headers(tenant: "X-Tenant")`, `@http.cookies(session: "sid")`, `@http.form(input)` and
`@http.raw_body(data)` on a function choose another source.

An error type says its status through `http.Status`. The client sees the status and nothing from inside
the error.

## Write the handlers and serve

A `layer` implements the service. This one keeps its notes in memory, behind a lock because requests may
overlap:

```blood title="main.blood" cont
/// Notes that last until the program ends.
pub layer NotesInMemory(): Notes {
    let saved: std.sync.Mutex<Vec<Note>> = std.sync.Mutex.new([])

    fn list(q: Option<str>) -> Vec<Note> {
        let wanted = q ?? ""
        saved.with { mut notes =>
            [note.clone() for note in notes if note.text.contains(wanted)]
        }
    }
    fn read(id: u64) -> Note fails { NoteError } {
        let found = saved.with { mut notes => notes.find { note => note.id == id } }
        match found { .Some(note) => note, .None => fail NoteError.Missing { id } }
    }
    fn add(input: NewNote) -> Note fails { NoteError } {
        if input.text.trim() == "" { fail NoteError.Empty }
        saved.with { mut notes =>
            let note = Note { id: notes.len() + 1, text: input.text.clone() }
            notes.push(note.clone())
            note
        }
    }
}

pub fn main() -> u8 needs { std.sys.Host } {
    try {
        provide { NotesInMemory(), Notes.App } { http.serve(8080)? }
        0
    } catch {
        std.sys.IoError { .. } => {
            std.sys.Stdio.eprintln("cannot listen on port 8080")
            1
        },
        _ => 1,
    }
}
```

`Notes.App` is generated. It turns your layer into an application that `http.serve` can run.

```console
$ blood run notes.main &
$ curl localhost:8080/notes -d '{"text":"Buy tea"}'
{"id":1,"text":"Buy tea"}
$ curl "localhost:8080/notes?q=tea"
[{"id":1,"text":"Buy tea"}]
$ curl localhost:8080/notes/9
{"title":"Not Found","status":404}
$ curl localhost:8080/notes -d '{"txt":"Buy tea"}'
{"title":"Unprocessable Content","status":422,"detail":"invalid JSON at byte 0 in field `text`: expected str, found missing value","at":0,"field":"text","expected":"str","found":"missing value"}
```

`http.serve` listens on this machine only. To accept connections from others, use `http.serve_with` with
`addr: http.ANY_ADDR` in its `http.ServeOptions`, where the limits on size, time and connections are too.

## Test without a socket

`http.call_req` sends a request through the real parser and router, all in memory:

```blood title="main.blood" cont
test "add and read a note" {
    provide { NotesInMemory(), Notes.App } {
        let tea = http.TestReq.post("/notes").json(NewNote { text: "Buy tea" })
        let added = http.call_req(tea)
        assert added.status == 201
        assert added.json<Note>()? == Note { id: 1, text: "Buy tea" }

        let read = http.call_req(http.TestReq.get("/notes/1"))
        assert read.json<Note>()?.text == "Buy tea"
        assert http.call_req(http.TestReq.get("/notes/2")).status == 404
        let empty = http.TestReq.post("/notes").json(NewNote { text: " " })
        assert http.call_req(empty).status == 422
    }
}
```

`TestReq` has methods for headers, a bearer token and other bodies. `TestRes` gives the status, the
headers and the body.

## Do more

- Answer with headers of your own: return `http.With<Note>` and build it with
  `http.With.ok(note).with_header("ETag", tag)`.
- Put one API below another: `@http.mount(path: "/teams/{team}/notes")`.
- Publish a description of the API: `Notes.contract().openapi()` returns an OpenAPI document as a
  string.
- Send a long answer in pieces, or push events: see [HTTP streaming](./http-streaming.md).
- Refuse callers who ask too often: see [Caches and rate limits](./caches-and-limits.md#limit-how-often).
- Call the API from another Blood program: [the generated client](./http-client.md#call-a-blood-api)
  comes with the same `derive`.
