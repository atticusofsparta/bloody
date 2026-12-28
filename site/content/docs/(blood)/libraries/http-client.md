---
title: HTTP clients
description: Send requests, decode the answers, handle failures and test without a network.
icon: arrow-right
---

After this page you can call a web API from Blood and test that code without a network.

```add
http
```

:::warning[TLS is not ready for production]
`https://` addresses use Blood's own TLS, an early version that nobody has audited. Do not send secrets
through it yet.
:::

## Fetch JSON

Functions that make requests need `http.Client`. They do not say how the request travels:

```blood title="weather.blood" deps=http
namespace weather

@derive(std.Json)
pub struct Forecast { city: str, high: i64, low: i64 }

pub fn forecast(city: str) -> Forecast
    needs { http.Client } fails { http.ClientError }
{
    let answer = http.Client.get("https://weather.example/v1/forecast?city=$city")?
    answer.filter_status_ok()?.json<Forecast>()?
}
```

`filter_status_ok` turns an answer with a status outside 200 to 299 into a failure. Leave it out to look
at `status` yourself.

`main` chooses the real client:

```blood title="weather.blood" cont
pub fn main() -> u8 needs { std.sys.Host } {
    provide { http.Client.Host } {
        match (try forecast("Lisbon")) {
            .Ok(today) => {
                std.sys.Stdio.eprintln("${today.low} to ${today.high} degrees")
                0
            },
            .Err(error) => {
                std.sys.Stdio.eprintln(error.describe())
                1
            },
        }
    }
}
```

`http.Client.Host` keeps connections open between requests. It refuses plain `http://` and addresses
inside your own network, so a URL from a stranger cannot reach them.

## Test it with prepared answers

```blood title="weather.blood" cont
test "a forecast is decoded" {
    provide { http.Client.Stub(http.ClientStubConfig.empty()) } {
        let answer = r#"{"city":"Lisbon","high":24,"low":15}"#
        http.ClientStubCtrl.on_get("/v1/forecast", 200, answer)
        assert forecast("Lisbon")?.high == 24
    }
}

test "an error status is a failure" {
    provide { http.Client.Stub(http.ClientStubConfig.empty()) } {
        http.ClientStubCtrl.on_get("/v1/forecast", 503, "")
        assert (try forecast("Lisbon")) is .Err(error) && error.status() == .Some(503)
    }
}
```

## Send data, headers and time limits

Build a `ClientRequest` for anything more than a plain `GET`:

```blood title="report.blood" deps=http
@derive(std.Json)
pub struct Reading { sensor: str, celsius: f64 }

pub fn report(reading: Reading, token: str)
    needs { http.Client } fails { http.ClientError, http.InvalidHeader }
{
    let request = http.ClientRequest.post("https://sensors.example/readings")
        .with_json(reading)
        .with_bearer(token)?
        .with_timeout(http.ClientTimeout { total_ms: 5000 })
    let _ = http.Client.execute(request)?.filter_status_ok()?
}

test "the reading is accepted" {
    provide { http.Client.Stub(http.ClientStubConfig.empty()) } {
        http.ClientStubCtrl.on_post("/readings", 204, "")
        report(Reading { sensor: "roof", celsius: 21.5 }, "secret")?
    }
}
```

Answers are limited to a size as well. `with_max_response_bytes` changes the limit.

Behavior that every request should share goes in a layer around the client:

| Layer | Adds |
|---|---|
| `http.Client.BaseUrl(url)` | A start for relative addresses |
| `http.Client.Bearer(token)` | An `Authorization` header |
| `http.Client.DefaultHeader(name, value)` | Any other header |
| `http.Client.Retry(config)` | New attempts after failures that may pass |
| `http.Client.Redirects(config)` | Following redirects, which is off otherwise |
| `http.Client.Cookies(jar)` | Cookies kept between requests |

## Call a Blood API

A service with `@derive(http.Api)` also has a client. Its methods have the names and types of the
service, and share its declaration:

```blood title="clock.blood" deps=http
@derive(std.Json, Eq, Show)
pub struct Moment { zone: str, hour: u64 }

@derive(http.Api)
pub service Clock {
    @http.get(path: "/time/{zone}")
    fn now(zone: str) -> Moment
}

pub layer NoonClock: Clock {
    fn now(zone: str) -> Moment { Moment { zone: zone.clone(), hour: 12 } }
}

test "server and client agree" {
    provide { NoonClock, Clock.App, http.Call.Loopback } {
        let client = Clock.Client { base: "http://local" }
        assert client.now("UTC")? == Moment { zone: "UTC", hour: 12 }
    }
}
```

In this test `http.Call.Loopback` hands the request to the server in memory. In a program, provide
`http.Client.Host` and `http.Call.FromClient` instead, and set `base` to the server's address.

## Reach a server on your own machine

`http.Client.Host` is a bundle of four parts. While you develop, spell them out and allow what it refuses:

```blood title="main.blood" deps=http
namespace probe

pub fn status_of(url: str) -> u16 needs { http.Client } fails { http.ClientError } {
    http.Client.get(url)?.status
}

pub fn main() -> u8 needs { std.sys.Host } {
    let local = http.ClientReactorConfig { allow_http: true, allow_private_ips: true }
    provide {
        std.sys.Host, std.tasks.PoolTasks, http.DnsLookup, http.Client.Reactor(local),
    } {
        match (try status_of("http://127.0.0.1:8080/notes")) {
            .Ok(status) => {
                std.sys.Stdio.eprintln("status $status")
                0
            },
            .Err(error) => {
                std.sys.Stdio.eprintln(error.describe())
                1
            },
        }
    }
}
```
