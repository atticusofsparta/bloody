---
title: JSON
description: Turn structs and enums into JSON and back, explain bad input, and read documents of unknown shape.
icon: file-code
---

After this page you can read and write JSON with your own types, and handle documents whose shape you do
not know in advance.

JSON is part of `std`. Derive `std.Json` on a type and it can be encoded and decoded.

## Encode and decode a type

```blood title="order.blood"
@derive(std.Json, Eq, Show)
pub struct Order {
    id: u64,
    items: Vec<str>,
    note: Option<str> = .None,
    express: bool = false,
}

test "there and back" {
    let order = Order { id: 7, items: ["tea", "cups"], note: .Some("ring") }
    let text = std.json.encode(order)
    assert text == r#"{"id":7,"items":["tea","cups"],"note":"ring","express":false}"#
    assert std.json.decode<Order>(text)? == order
}

test "missing fields take their defaults" {
    let order = std.json.decode<Order>(r#"{"id": 8, "items": [], "color": "red"}"#)?
    assert order.note is .None && !order.express
}
```

A field with a default may be missing from the input. Every other field is required. Keys the type does
not know are skipped.

`std.json.decode_bytes` reads a `[u8]`, such as a request body, without turning it into a `str` first.
`std.json.encode_pretty` writes indented output.

## Match the names in the document

Attributes on a field change how it appears in JSON:

```blood title="user.blood"
@derive(std.Json, Eq, Show)
pub struct User {
    @std.Json(rename_all: "camelCase") display_name: str,
    @std.Json(rename: "type") kind: str,
    @std.Json(alias: "mail") email: str,
}

test "renamed keys" {
    let text = r#"{"displayName": "Ana", "type": "admin", "mail": "a@b.example"}"#
    let user = std.json.decode<User>(text)?
    assert user == User { display_name: "Ana", kind: "admin", email: "a@b.example" }
    let again = r#"{"displayName":"Ana","type":"admin","email":"a@b.example"}"#
    assert std.json.encode(user) == again
}
```

`rename_all` belongs on the type when it should cover every field, as the next example shows. An `alias`
is accepted when reading and never written.

## Enums

An enum variant with fields becomes an object with one key, the variant's name. With `tag`, the name goes
into a key of its own beside the fields, which is what most web APIs send:

```blood title="event.blood"
@derive(std.Json, Eq, Show)
@std.Json(tag: "type", rename_all: "snake_case")
pub enum Event {
    SignedIn { user: u64 },
    PageOpened { user: u64, path: str },
}

test "tagged" {
    let event = Event.PageOpened { user: 3, path: "/docs" }
    assert std.json.encode(event) == r#"{"type":"page_opened","user":3,"path":"/docs"}"#
    let text = r#"{"type":"signed_in","user":3}"#
    assert std.json.decode<Event>(text)? == .SignedIn { user: 3 }
}
```

## Explain bad input

A failed decode is a `std.json.Bad`. `format_in` turns it into a sentence with a line and column:

```blood title="parse.blood"
@derive(std.Json)
pub struct Point { x: i64, y: i64 }

/// The point in `text`, or a message that says what is wrong with it.
pub fn parse_point(text: str) -> Result<Point, str> {
    try { .Ok(std.json.decode<Point>(text)?) } catch {
        bad => .Err(bad.format_in(text)),
    }
}

test "a message for people" {
    let result = parse_point("{\n  \"x\": 1,\n  \"y\": \"two\"\n}")
    let .Err(message) = result else { assert false; return }
    assert message == "field `y`: expected i64, found Token.Str at 3:8 (byte 19)"
}
```

## Read a document of unknown shape

`std.json.Doc` parses a document once and lets you walk it. Each step gives an `Option`, so a missing key
is not an error:

```blood title="lookup.blood"
/// The version of `name` in the text of a package.json file.
pub fn version_of(package_json: str, name: str) -> Option<str> fails { std.json.Bad } {
    let doc = std.json.Doc.parse(package_json)?
    let .Some(dependencies) = doc.root().get("dependencies") else { return .None }
    let .Some(version) = dependencies.get(name) else { return .None }
    version.as_str()
}

test "look something up" {
    let text = r#"{"name": "site", "dependencies": {"marked": "^12.0.0"}}"#
    assert version_of(text, "marked")? == .Some("^12.0.0")
    assert version_of(text, "react")? is .None
}
```

To build or change such a document, use `std.json.Value`, an owned tree:

```blood title="build.blood"
test "build a value" {
    let author = std.json.object()
    author.push("name", .Str("Ana"))
    let object = std.json.object()
    object.push("ok", .Bool(true))
    object.push("author", author.finish())
    assert std.json.encode(object.finish()) == r#"{"ok":true,"author":{"name":"Ana"}}"#
}
```

## Choose an entry point

| You have | Use |
|---|---|
| A type that matches the document | `@derive(std.Json)`, `decode`, `encode` |
| A few values to pick out of one document | `std.json.Doc` |
| A document to change or build | `std.json.Value` |
| A large input that you read once, front to back | `std.json.Pull` or `std.json.Cursor`, which do not allocate |
| Values that arrive in pieces, such as JSON lines from a socket | `std.json.Framer` |
| Output too large to hold in memory | `std.json.Writer` |

For an API that accepts a partial update, give the fields the type `std.FieldPatch<T>`. It tells a key
that is missing from a key that is `null`.
