---
title: Metrics and tracing
description: Count and time what a service does for Prometheus, and send traces to an OpenTelemetry collector.
icon: graph
---

After this page your service reports numbers that a monitoring system can collect, and traces that show
where a request spent its time.

## Count and time

```add
metrics
```

A `Registry` holds the metrics of a program and writes them in the text format Prometheus reads:

```blood title="stats.blood" deps=metrics
pub struct Stats {
    registry: metrics.Registry,
    requests: metrics.CounterVec,
    seconds: metrics.Histogram,
}

pub fn Stats.new() -> Stats fails { metrics.Error } {
    let registry = metrics.Registry.with_prefix("shop")?
    errdefer registry.close()
    let requests = registry.counter_vec(
        "requests_total", "Requests answered.", ["route", "status"],
    )?
    errdefer requests.close()
    let seconds = registry.histogram(
        "request_seconds", "Time to answer.", [0.01, 0.1, 1.0],
    )?
    Stats { registry: move registry, requests: move requests, seconds: move seconds }
}

pub fn Stats.close(move s: Stats) {
    let Stats { registry, requests, seconds } = move s
    seconds.close()
    requests.close()
    registry.close()
}

test "the export has every series" {
    let stats = Stats.new()?
    defer stats.close()
    stats.requests.inc(["/cart", "200"])?
    stats.requests.inc(["/cart", "200"])?
    stats.seconds.observe(0.02)
    let text = stats.registry.export_prometheus()
    assert text.contains("shop_requests_total{route=\"/cart\",status=\"200\"} 2\n")
    assert text.contains("shop_request_seconds_bucket{le=\"0.1\"} 1\n")
}
```

There are three kinds to choose from:

| Use | For | Example |
| --- | --- | --- |
| `Counter` | something that only goes up | requests answered |
| `Gauge` | something that goes up and down | open connections |
| `Histogram` | how values are spread | seconds per request |

A name that ends in `Vec` has labels. Every handle can be used from several tasks at once, and needs a
`close` when you are done with it.

:::warning[Keep labels few]
Each combination of label values is a series of its own that is kept in memory. A route or a status is a
good label. A user ID or a full URL is not.
:::

Serve the text at `/metrics` with the content type `metrics.CONTENT_TYPE_PROMETHEUS`. It says how busy you
are, so do not leave it open to the internet.

## Trace a request

```add
otel
```

A trace is a tree of spans, one for each step of a request. The `otel` package records spans and sends
them to anything that accepts OpenTelemetry over HTTP:

```blood title="trace.blood" deps=otel
pub fn handle(
    mut tracer: otel.Tracer,
    mut done: otel.BatchProcessor,
    parent: otel.SpanContext,
) needs { std.sys.Clock } {
    let span = tracer.start_now("GET /cart", .Server, parent)
    span.set_int("http.response.status_code", 200)
    std.sys.Clock.sleep(std.time.millis(30))
    if span.finish_now() is .Some(data) { let _ = done.on_end(move data) }
}

test "a request leaves one span" {
    let config = otel.TracerConfig {
        scope: otel.Scope.new("shop"),
        sampler: otel.Sampler.always_on(),
    }
    let tracer = otel.Tracer.seeded(config, 1)
    let done = otel.BatchProcessor.new(otel.Resource.with_service_name("shop"))
    provide { std.sys.Clock.Test } {
        handle(mut tracer, mut done, otel.SpanContext.invalid())
    }
    let spans = done.drain_all()
    assert spans.len() == 1
    assert spans[0].name == "GET /cart" && spans[0].duration_ns() == 30_000_000
}
```

- **The parent** connects services. `otel.extract_trace_context` reads it from the headers of a request,
  and `otel.inject_trace_context` adds it to the ones you send. `SpanContext.invalid()` starts a new
  trace.
- **The sampler** decides which traces to keep. `otel.Sampler.parent_based(otel.SampleRule.ratio(0.1))`
  keeps one in ten and follows the decision of the service that called.
- **The batch** collects finished spans. Send it from time to time with `flush_batch` of an
  `otel.OtlpHttpExporter`, and once more before the program ends.

`otel.OtlpHttpConfig.from_env()` reads the usual variables, such as `OTEL_EXPORTER_OTLP_ENDPOINT`.

The package does traces only. For metrics use `metrics`. To send log events and their spans to the same
collector, use `log.otlp` under [the log layers](./logging.md).
