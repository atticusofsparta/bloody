---
title: Choose a library
description: Every library that comes with Blood, what it does, and what it may touch.
icon: package
---

After this page you know whether Blood already has the library you need, and where its guide is.

Blood comes with two kinds of libraries. The standard library, `std`, is always there. First-party
packages are written by the same people and added one at a time:

```add
csv
```

`blood map 'csv.*' --docs` then lists everything the package offers.
[Packages](../tools/packages.md) explains versions, other sources and access.

## Start with a task

| You want to | Use | Guide |
| --- | --- | --- |
| read and write files | `std` | [Files and paths](./files.md) |
| walk or watch a folder | `walk`, `watch` | [Directory trees](./directory-trees.md) |
| write a command-line program | `std.cli` | [Command-line programs](./command-line.md) |
| read settings | `config` | [Configuration](./configuration.md) |
| read and write JSON | `std.json` | [JSON](./json.md) |
| answer HTTP requests | `http` | [HTTP servers](./http-server.md) |
| call an HTTP API | `http` | [HTTP clients](./http-client.md) |
| push events to a browser | `http` | [HTTP streaming](./http-streaming.md) |
| remember answers, limit callers | `cache`, `ratelimit` | [Caches and rate limits](./caches-and-limits.md) |
| calculate with money | `decimal` | [Money and decimals](./decimals.md) |
| store data | `sql`, `bsqlite`, `pg` | [SQL](./sql.md) |
| draw a terminal interface | `tui` | [Terminal interfaces](./terminal-interfaces.md) |
| open a window | `ui` | [Native UI](../../ui/index.md) |

The [API reference](/docs/reference/std) lists every name in `std`.

## Read the tables

**May touch** is the access a package asks for, which you approve when you add it. A package that shows
"nothing" cannot reach files, the network or the clock, whatever its code says.

All of Blood is in an early state and any API can change. Two marks say more:

- :badge[alpha]{tone=warning} means that the package itself says it is an early or partial version.
- :badge[unaudited]{tone=danger} means that no independent expert has checked its cryptography. Do not
  protect anything real with it.

## Data formats

| Package | What it does | May touch |
| --- | --- | --- |
| `arrow` | Holds columns of data in the Apache Arrow layout, calculates on them and reads and writes its files. | nothing |
| `cbor` | Reads and writes CBOR, a compact binary cousin of JSON. | nothing |
| `config` | Merges settings from `.env`, TOML and the environment into one struct. | environment, files |
| `csv` | Reads and writes CSV and TSV. | nothing |
| `gguf` | Reads the header, metadata and tensor table of a GGUF model file. | nothing |
| `md` | Turns Markdown into HTML or terminal text. | nothing |
| `mermaid` | Lays out Mermaid diagrams and writes them as SVG. | nothing |
| `msgpack` | Reads and writes MessagePack. | nothing |
| `parquet` :badge[alpha]{tone=warning} | Reads Apache Parquet files. It does not write them. | nothing |
| `pdf` :badge[alpha]{tone=warning} | Checks, splits and merges PDFs, and extracts raw text. | nothing |
| `proto`, `proto.gen` | Reads and writes Protocol Buffers, and generates code from a schema. | nothing |
| `semver` | Compares semantic versions and checks them against requirements. | nothing |
| `toml` | Reads and writes TOML, and edits it without losing comments. | nothing |
| `xml` | Reads XML piece by piece. It does not build a tree. | nothing |
| `yaml` | Reads and writes YAML 1.2. | nothing |

## Compression and archives

Gzip, Deflate and Zstandard are in `std.compress`. See [Compression](./compression.md).

| Package | What it does | May touch |
| --- | --- | --- |
| `brotli` | Unpacks Brotli. It does not compress. | nothing |
| `lz4` | Compresses and unpacks LZ4. | nothing |
| `snappy` | Compresses and unpacks Snappy. | nothing |
| `tar` | Reads and writes tar archives. | nothing |
| `xz` | Compresses and unpacks XZ. | nothing |
| `zip` | Reads and writes ZIP archives. | nothing |

## Databases

| Package | What it does | May touch |
| --- | --- | --- |
| `sql` | One interface for SQL databases, with values kept apart from the query. | clock |
| `sql.sqlite` | Runs `sql` on `bsqlite`. | clock, files, output |
| `sql.pg` | Runs `sql` on PostgreSQL. | clock, files, network, random |
| `bsqlite`, `bsqlite.cabi` | Reads and writes SQLite 3 files, written in Blood. | clock, files, output |
| `pg` | Speaks to PostgreSQL directly. | clock, files, network, random |
| `redis` | Speaks to Redis. | clock, files, network, random |
| `kv` | Stores keys and values in a folder, without a server. | files |

## Networking

| Package | What it does | May touch |
| --- | --- | --- |
| `http` | HTTP/1.1 and HTTP/2 servers and clients, with server-sent events and WebSockets. | clock, files, network, processes, random, scheduler |
| `http.tls` :badge[unaudited]{tone=danger} | HTTPS for the clients of `http`. | as `http` |
| `http.h3` | HTTP/3 on top of `quic`. | clock, network |
| `quic` | QUIC, through the C libraries ngtcp2 and OpenSSL. | clock, network, C code |
| `grpc` | gRPC clients and servers on top of `http`. | as `http` |
| `jsonrpc` | JSON-RPC 2.0 messages, for any connection. | nothing |
| `jwt` :badge[unaudited]{tone=danger} | Signs and checks JSON Web Tokens. | nothing |
| `tls`, `tls.io` :badge[unaudited]{tone=danger} | TLS 1.3 and certificate checks. | files, and network for `tls.io` |

## Text and search

| Package | What it does | May touch |
| --- | --- | --- |
| `ansi` | Finds terminal control codes in text. | nothing |
| `diff` | Compares texts, applies patches and merges three versions. | C code |
| `fuzzy` | Ranks names by how well they match a few typed letters. | nothing |
| `grammar` | Keeps the output of a language model inside a JSON Schema, regex or grammar. | C code |
| `regex` | Regular expressions that take linear time, and a second engine for Perl features. | nothing |
| `syntax` | Colors source code in ten languages, line by line. | nothing |
| `tree_sitter` :badge[alpha]{tone=warning} | Runs Tree-sitter grammars and builds full syntax trees. | random |

## Collections and numbers

| Package | What it does | May touch |
| --- | --- | --- |
| `bitmap` | Sets of integers, dense or in the Roaring format. | nothing |
| `cache` | Keeps a limited number of values and forgets the least useful. | nothing |
| `decimal` | Exact decimal numbers, for money. | nothing |
| `graph` | Graphs, walks over them and shortest paths. | nothing |
| `kmeans` | Groups points into clusters. | scheduler |
| `math` | Vectors, matrices and quaternions for 2D and 3D. | nothing |
| `math.tex` | Reads LaTeX formulas and lays them out. | nothing |
| `blas`, `blas.cblas` | Vector and matrix routines, in Blood or through a C library. | nothing, or C code for `blas.cblas` |
| `pool` | Shares a limited number of connections or other resources. | nothing |
| `ratelimit` | Limits how often something may happen. | nothing |
| `rational` | Exact fractions. | nothing |
| `schedule` | Retries and repeats with pauses, and reads cron expressions. | clock |
| `sketch` | Estimates counts and membership of huge sets in little memory. | nothing |
| `trie` | Finds words by prefix and networks by IP address. | nothing |
| `uint` | Unsigned integers of 128, 256 and 512 bits. | nothing |

## Cryptography

Hashes, signatures and encryption are in `std.crypto`. See [Cryptography](./cryptography.md).

| Package | What it does | May touch |
| --- | --- | --- |
| `bls` :badge[unaudited]{tone=danger} | BLS12-381 signatures, through the C library `blst`. | C code |
| `kzg` :badge[unaudited]{tone=danger} | KZG polynomial commitments, on top of `blst`. | C code |
| `merkle` :badge[unaudited]{tone=danger} | Merkle trees and proofs that something is in one. | nothing |
| `secp256k1` :badge[unaudited]{tone=danger} | Checks ECDSA signatures and recovers keys, through `libsecp256k1`. | C code |

## Interfaces

| Package | What it does | May touch |
| --- | --- | --- |
| `ui` | Native windows. See [Native UI](../../ui/index.md), which covers its smaller packages too. | C code |
| `tui` | Full-screen and inline terminal programs. | environment, C code |
| `terminal` | The screen, keys and mouse of a terminal, below `tui`. | environment, C code |
| `pty` | Starts a program in a terminal of its own. | C code |
| `vt` | A terminal emulator without a window. | environment |

## Graphics, sound and time

| Package | What it does | May touch |
| --- | --- | --- |
| `image`, `image.cabi` | Reads, resizes, compares and writes images. | nothing |
| `svg` :badge[alpha]{tone=warning} | Draws SVG files into pixels. | nothing |
| `shader` | Draws WGSL fragment shaders on the processor. | nothing |
| `color` | Converts between color spaces and applies color tables. | nothing |
| `noise` | Procedural noise that is the same for the same seed. | nothing |
| `materials` | Twenty ready materials and surfaces for 3D rendering. | nothing |
| `motion` | Springs, easing and sequences for animation. | nothing |
| `timeline` | Exact frame and shutter times for video. | nothing |
| `gpu` | Parts for programs that drive a graphics card, with a simulator for tests. | nothing |
| `audio`, `audio.sfx` | Makes sound, plays scores and has ready effects. | files |
| `flac` | Reads and writes FLAC audio. | nothing |
| `ffv1` | Reads and writes frames of FFV1 lossless video. | nothing |
| `time` | Named time zones. | files |

## Systems and testing

| Package | What it does | May touch |
| --- | --- | --- |
| `log` | Sends `std.Log` events to the terminal, a file or memory. | clock, environment, files, output |
| `log.otlp` | Sends them to an OpenTelemetry collector. | as `log` and `http` |
| `metrics` | Counters, gauges and histograms for Prometheus. | nothing |
| `otel` | Records traces and sends them to OpenTelemetry. | as `http`, and environment |
| `git` | Reads a local Git repository. It does not change it. | environment, files |
| `verify` | Property tests, model checks and simulated failures. | nothing |
| `walk` | Lists a folder and respects `.gitignore`. | environment, files, C code |
| `watch`, `watch.cabi` | Reports changes in a folder. | clock, environment, files, C code |
| `abi` | Writes C, Metal, WGSL and HLSL headers for Blood structs. | nothing |
| `binfmt` | Reads and writes executables, object files and line tables. | nothing |
| `objc`, `jni` | Calls Objective-C and Java. | C code |

## Write in Blood, call from C

A name that ends in `cabi`, such as `bsqlite.cabi` or `image.cabi`, is the same library with functions
that C, WebAssembly and other languages can call.

## When nothing fits

Any Git repository can hold a Blood package, and C libraries can be called through a package of your own.
There is no central registry to search. See [Packages](../tools/packages.md#add-a-package) for sources
other than Blood itself.
