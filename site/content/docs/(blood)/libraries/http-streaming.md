---
title: HTTP streaming
description: Send a long answer in pieces, push events to browsers as they happen, and read such streams in a client.
icon: arrow-up-right
---

After this page you can answer a request bit by bit, and keep a connection open to tell the other side about
news.

[HTTP servers](./http-server.md) with `@derive(http.Api)` build each answer in memory and send it once. For
streams, write a layer for `http.Exchange`. It has one function for the routes and one that answers.

## Send a long answer in pieces

`Outcome.Pull` sends the head of the answer. Then `pull` is called again and again, whenever the connection
can take more:

```blood title="export.blood" deps=http
/// Sends the squares of the numbers below a million as CSV.
pub layer SquaresCsv: http.Exchange {
    let next: std.sync.Mutex<std.Map<u64, u64>> = std.sync.Mutex.new(std.Map.new())

    fn routes(mut routes: http.RouterBuilder) fails { http.RouteConflict } {
        routes.add(.Get, "/squares.csv", 1)?
    }

    fn handle(
        _meta: http.RequestMeta,
        mut request: http.Request,
        _body: http.CompletedBody,
    ) -> http.Outcome {
        if http.unmatched_response(request) is .Some(answer) { return .Reply(answer) }
        let ok = http.ResponseHead.ok()
        .Pull { head: ok.clone().with_content_type("text/csv") ?? ok }
    }

    fn pull(
        meta: http.RequestMeta,
        _flight: http.FlightId,
        mut out: std.bytes.Bytes,
    ) -> http.PullStep {
        let from = next.with { mut all => all.get(meta.request_id) ?? 0 }
        let to = std.num.min<u64>(from + 1000, 1_000_000)
        for number in from..to { out.push_str("$number,${number * number}\n") }
        next.with { mut all => all.put(meta.request_id, to) }
        if to == 1_000_000 { .Done } else { .More }
    }

    fn on_close(meta: http.RequestMeta, _reason: http.StreamCloseReason) {
        next.with { mut all => let _ = all.remove(meta.request_id) }
    }
}

test "all lines arrive" {
    provide { SquaresCsv } {
        let request = http.TestReq.get("/squares.csv")
        let answer = http.call_exchange(request, http.Config {})
        assert answer.status == 200
        let text = answer.body_text()?
        assert text.starts_with("0,0\n1,1\n2,4\n")
        assert text.ends_with("999999,999998000001\n")
    }
}
```

One layer serves many requests at once, so what belongs to a request is kept under `meta.request_id`, and
`on_close` clears it when the reader is done or gone.

`pull` answers with one of these:

| Step | Meaning |
| --- | --- |
| `.More` | There is more. Call again when the connection has room. |
| `.Wait` | Nothing to send yet. Call again later. |
| `.Done` | The answer is complete. |
| `.Abort` | Something went wrong. The reader sees that the answer was cut off. |

## Push events

Server-sent events are the simple way to tell a browser about news. The browser opens one request with
`new EventSource("/events")`, and the server writes to it whenever it likes.

`http.SseHub` knows who listens to what. Subscribe the connection to a topic, and publish to that topic from
anywhere:

```blood title="main.blood" deps=http
namespace chat

/// Everyone who reads /events gets what anyone sends to /say.
pub layer Room: http.Exchange needs { http.SseHub } {
    fn routes(mut routes: http.RouterBuilder) fails { http.RouteConflict } {
        routes.add_stream(.Get, "/events", 1)?
        routes.add(.Post, "/say", 2)?
    }

    fn handle(
        meta: http.RequestMeta,
        mut request: http.Request,
        _body: http.CompletedBody,
    ) -> http.Outcome {
        if http.unmatched_response(request) is .Some(answer) { return .Reply(answer) }
        if request.route_id == 1 {
            if !http.SseHub.subscribe(meta.conn_id, "room") {
                return .Reply(http.Response.status(503))
            }
            let config = http.SseConfig { heartbeat_ms: 15_000 }
            return .Sse { head: http.ResponseHead.sse(), config }
        }
        let text = std.text.from_utf8_slice(request.body_bytes()) ?? ""
        let frame = http.SseFrame { event: "said", data: text }
        let readers = http.SseHub.publish("room", frame)
        .Reply(http.Response.text(200, "$readers\n"))
    }
}

pub fn main() -> u8
    needs { std.sys.Host, http.Ticker, http.WorkerLane, http.PipeLane }
{
    try {
        provide { http.SseHub.Memory(http.SseHubConfig {}), Room } {
            http.serve_exchange(8080)?
        }
        0
    } catch {
        _ => {
            std.sys.Stdio.eprintln("cannot listen on port 8080")
            1
        },
    }
}
```

Start it, listen in one terminal, and talk in another:

```console title="Terminal 1"
$ curl -N localhost:8080/events
event: said
data: hello

event: said
data: still there?
```

```console title="Terminal 2"
$ curl localhost:8080/say -d "hello"
1
$ curl localhost:8080/say -d "still there?"
1
```

A reader that leaves is unsubscribed for you. One that reads too slowly is disconnected when its queue is
full, so it cannot use up the memory of the server. `heartbeat_ms` sends an empty comment now and then,
which keeps proxies from closing a quiet connection.

`http.serve_exchange` listens on this machine only, like `http.serve`.

The layer works in a test without a socket too:

```blood title="main.blood" cont
test "talking to an empty room" {
    provide { std.sys.Random.Fixed, http.SseHub.Memory(http.SseHubConfig {}), Room } {
        let hello = http.TestReq.post("/say").body_text("hello")
        let said = http.call_exchange(hello, http.Config {})
        assert said.body_text()? == "0\n"
        let events = http.call_exchange(http.TestReq.get("/events"), http.Config {})
        assert events.header("content-type") == .Some("text/event-stream")
    }
}
```

## Read events

`http.stream_request_sse` calls your closure for each event. Return `false` to stop:

```blood title="listen.blood" deps=http
namespace listen

/// Prints the first `count` events from `url`.
pub fn print_events(url: str, count: u64)
    needs {
        http.Tls, http.HostLookup,
        std.sys.Net, std.sys.Poll, std.sys.Clock, std.sys.Stdio,
    }
    fails { http.ClientError }
{
    let request = http.ClientRequest.get(url)
        .with_timeout(http.ClientTimeout.streaming())
    let config = http.StreamConfig { allow_http: true, allow_private_ips: true }
    let seen: u64 = 0
    let _ = http.stream_request_sse(request, config, |event| {
        std.sys.Stdio.eprintln("${event.event}: ${event.data}")
        seen += 1
        seen < count
    })?
}

pub fn main() -> u8 needs { std.sys.Host } {
    provide { std.sys.Host, std.tasks.PoolTasks, http.DnsLookup, http.TlsNone } {
        match (try print_events("http://127.0.0.1:8080/events", 2)) {
            .Ok(_) => 0,
            .Err(error) => {
                std.sys.Stdio.eprintln(error.describe())
                1
            },
        }
    }
}
```

```console
$ blood run listen.main
said: hello
said: still there?
```

`allow_http` and `allow_private_ips` are there because this server runs on your own machine. Leave them out
for a public address, and provide `http.tls.Live` from the package `http.tls` in place of `http.TlsNone`.

`http.stream_request_body` does the same for any long answer, with the bytes as they arrive.

## Talk in both directions

Events go one way. For the other way, ordinary requests are enough in most programs, as in the room above.

For servers that speak WebSocket, the package has a client, `http.WsConn`. There is no finished WebSocket
server: after `Outcome.Upgrade` you get the connection and read and write the frames yourself.
