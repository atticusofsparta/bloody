---
title: Binary formats
description: Exchange compact messages with CBOR, MessagePack and Protocol Buffers.
icon: box
---

After this page you can write and read the three common binary formats, and turn a `.proto` file into
Blood types.

:::note[Which one]
Use Protocol Buffers when both sides share a schema that will grow. Use CBOR or MessagePack for data that
describes itself, as JSON does. Of those two, take the one the other side already speaks.
:::

## CBOR

```add
cbor
```

Write values in order, after the size of the map or list that holds them. Read them back with a
`cbor.Doc`:

```blood title="reading.blood" deps=cbor
pub struct Reading { sensor: str, celsius: f64 }

pub fn write_reading(reading: Reading) -> Vec<u8> {
    let encoder = cbor.Encoder.new()
    encoder.map(2)
    encoder.text("sensor")
    encoder.text(reading.sensor)
    encoder.text("celsius")
    encoder.float_preferred(reading.celsius)
    encoder.finish()
}

pub fn read_reading(data: [u8]) -> Option<Reading> fails { cbor.Error } {
    let doc = cbor.Doc.parse(data)?
    let .Some(sensor) = doc.get_text(doc.root(), data, "sensor") else { return .None }
    let .Some(celsius) = doc.get_text(doc.root(), data, "celsius") else { return .None }
    .Some(Reading {
        sensor: doc.as_str(sensor, data) ?? "",
        celsius: doc.as_f64(celsius) ?? 0.0,
    })
}

test "there and back" {
    let data = write_reading(Reading { sensor: "roof", celsius: 21.5 })
    let .Some(reading) = read_reading(data)? else { assert false; return }
    assert reading.sensor == "roof" && reading.celsius == 21.5
}
```

When you sign or hash a message, both sides must produce the same bytes. `cbor.encode_deterministic`
writes the one standard form, and `cbor.Doc.parse_deterministic` refuses any other.

## MessagePack

```add
msgpack
```

```blood title="message.blood" deps=msgpack
test "write and read a map" {
    let writer = msgpack.Writer.new()
    writer.write_map_len(2)
    writer.write_str("id")?
    writer.write_uint64(42)
    writer.write_str("name")?
    writer.write_str("Ana")?

    let doc = msgpack.Doc.decode(writer.view_of())?
    assert doc.get(doc.root(), "id") is .Some(id) && doc.as_uint64(id) == .Some(42)
    let .Some(name) = doc.get(doc.root(), "name") else { assert false; return }
    assert doc.as_str(name) == .Some("Ana")
}
```

`msgpack.Framer` splits a stream of messages that arrives in arbitrary pieces.

Decoders of both packages have limits on depth, size and number of items, so input from strangers cannot
make your program run out of memory. The `Options` types list them.

## Protocol Buffers

A `.proto` file describes the messages. `bproto` turns it into Blood code, and the `proto` package reads
and writes the bytes.

### Build the generator [step]

`bproto` is one of the programs in Blood's own repository. In a checkout of it, run:

```console
$ blood build bproto.main -o bproto
ok: built bproto.main -> bproto
```

### Generate the code [step]

```proto title="schemas/track.proto"
syntax = "proto3";
package music;

message Track {
  string title = 1;
  uint32 seconds = 2;
  repeated string artists = 3;
}
```

```console
$ bproto generate --out gen --proto-path schemas track.proto
```

This writes `gen/track.pb.blood` and a list of what it made, `gen/bproto.manifest`. Commit both. In
continuous integration, `bproto check` with the same arguments exits 1 when they are out of date.

### Use the types [step]

```add
proto
```

```blood title="main.blood" deps=proto with=track.pb
namespace player

test "encode and decode a track" {
    let track = music.Track { title: "Tide", seconds: 214, artists: ["Ana", "Ben"] }
    let data = track.encode()
    let copy = music.Track.decode(data, proto.Options.standard())?
    assert copy == track
}
```

Fields that your copy of the schema does not know are kept in `unknown` and written back, so an older
program can pass on newer messages.
