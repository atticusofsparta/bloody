#!/usr/bin/env python3
"""A collector for tests: takes OTLP over HTTP, as protobuf or JSON, and is strict about both.

    scripts/otlp-receiver.py [--port 4318] [--out FILE] [--status 200] [--retry-after S]
                             [--delay S] [--times N] [--partial N]

It answers 400 to a body that breaks a rule of the protocol and says which one on stderr. Every
request that is right goes to FILE (stdout when there is none) as one line of JSON: its path, its
headers, and its body in the names of OTLP JSON, whichever way it came. --status answers something
else, --times N for the first N requests only; --delay waits before the answer; --partial says that
N things were left out. The field numbers are those of opentelemetry-proto 1.x. Python alone is
enough to run it.
"""
import argparse
import gzip
import json
import re
import struct
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# Every message: field number -> (name, kind). A kind in brackets repeats, and one in capitals is a message.
MESSAGES = {
    "TRACES": {1: ("resourceSpans", ["RESOURCE_SPANS"])},
    "RESOURCE_SPANS": {1: ("resource", "RESOURCE"), 2: ("scopeSpans", ["SCOPE_SPANS"]), 3: ("schemaUrl", "string")},
    "SCOPE_SPANS": {1: ("scope", "SCOPE"), 2: ("spans", ["SPAN"]), 3: ("schemaUrl", "string")},
    "SPAN": {1: ("traceId", "id16"), 2: ("spanId", "id8"), 3: ("traceState", "string"), 4: ("parentSpanId", "id8"),
             5: ("name", "string"), 6: ("kind", "enum"), 7: ("startTimeUnixNano", "fixed64"), 8: ("endTimeUnixNano", "fixed64"),
             9: ("attributes", ["KEY_VALUE"]), 10: ("droppedAttributesCount", "uint32"), 11: ("events", ["EVENT"]),
             12: ("droppedEventsCount", "uint32"), 13: ("links", ["LINK"]), 14: ("droppedLinksCount", "uint32"),
             15: ("status", "STATUS"), 16: ("flags", "fixed32")},
    "EVENT": {1: ("timeUnixNano", "fixed64"), 2: ("name", "string"), 3: ("attributes", ["KEY_VALUE"]), 4: ("droppedAttributesCount", "uint32")},
    "LINK": {1: ("traceId", "id16"), 2: ("spanId", "id8"), 3: ("traceState", "string"), 4: ("attributes", ["KEY_VALUE"]),
             5: ("droppedAttributesCount", "uint32"), 6: ("flags", "fixed32")},
    "STATUS": {2: ("message", "string"), 3: ("code", "enum")},
    "METRICS": {1: ("resourceMetrics", ["RESOURCE_METRICS"])},
    "RESOURCE_METRICS": {1: ("resource", "RESOURCE"), 2: ("scopeMetrics", ["SCOPE_METRICS"]), 3: ("schemaUrl", "string")},
    "SCOPE_METRICS": {1: ("scope", "SCOPE"), 2: ("metrics", ["METRIC"]), 3: ("schemaUrl", "string")},
    "METRIC": {1: ("name", "string"), 2: ("description", "string"), 3: ("unit", "string"), 5: ("gauge", "GAUGE"), 7: ("sum", "SUM"),
               9: ("histogram", "HISTOGRAM"), 12: ("metadata", ["KEY_VALUE"])},
    "GAUGE": {1: ("dataPoints", ["NUMBER_POINT"])},
    "SUM": {1: ("dataPoints", ["NUMBER_POINT"]), 2: ("aggregationTemporality", "enum"), 3: ("isMonotonic", "bool")},
    "HISTOGRAM": {1: ("dataPoints", ["HISTOGRAM_POINT"]), 2: ("aggregationTemporality", "enum")},
    "NUMBER_POINT": {2: ("startTimeUnixNano", "fixed64"), 3: ("timeUnixNano", "fixed64"), 4: ("asDouble", "double"), 6: ("asInt", "sfixed64"),
                     7: ("attributes", ["KEY_VALUE"]), 8: ("flags", "uint32")},
    "HISTOGRAM_POINT": {2: ("startTimeUnixNano", "fixed64"), 3: ("timeUnixNano", "fixed64"), 4: ("count", "fixed64"), 5: ("sum", "double"),
                        6: ("bucketCounts", ["fixed64"]), 7: ("explicitBounds", ["double"]), 9: ("attributes", ["KEY_VALUE"]),
                        10: ("flags", "uint32"), 11: ("min", "double"), 12: ("max", "double")},
    "LOGS": {1: ("resourceLogs", ["RESOURCE_LOGS"])},
    "RESOURCE_LOGS": {1: ("resource", "RESOURCE"), 2: ("scopeLogs", ["SCOPE_LOGS"]), 3: ("schemaUrl", "string")},
    "SCOPE_LOGS": {1: ("scope", "SCOPE"), 2: ("logRecords", ["LOG_RECORD"]), 3: ("schemaUrl", "string")},
    "LOG_RECORD": {1: ("timeUnixNano", "fixed64"), 2: ("severityNumber", "enum"), 3: ("severityText", "string"), 5: ("body", "ANY_VALUE"),
                   6: ("attributes", ["KEY_VALUE"]), 7: ("droppedAttributesCount", "uint32"), 8: ("flags", "fixed32"), 9: ("traceId", "id16"),
                   10: ("spanId", "id8"), 11: ("observedTimeUnixNano", "fixed64"), 12: ("eventName", "string")},
    "RESOURCE": {1: ("attributes", ["KEY_VALUE"]), 2: ("droppedAttributesCount", "uint32")},
    "SCOPE": {1: ("name", "string"), 2: ("version", "string"), 3: ("attributes", ["KEY_VALUE"]), 4: ("droppedAttributesCount", "uint32")},
    "KEY_VALUE": {1: ("key", "string"), 2: ("value", "ANY_VALUE")},
    "ANY_VALUE": {1: ("stringValue", "string"), 2: ("boolValue", "bool"), 3: ("intValue", "int64"), 4: ("doubleValue", "double"),
                  5: ("arrayValue", "ARRAY"), 7: ("bytesValue", "bytes")},
    "ARRAY": {1: ("values", ["ANY_VALUE"])},
}
SIGNALS = {"/v1/traces": "TRACES", "/v1/metrics": "METRICS", "/v1/logs": "LOGS"}
# How each kind is written in protobuf: 0 a varint, 1 eight bytes, 2 a length and that many bytes, 5 four bytes.
WIRE = {"enum": 0, "uint32": 0, "int64": 0, "bool": 0, "fixed64": 1, "sfixed64": 1, "double": 1, "fixed32": 5}


class Wrong(Exception):
    """A rule of the protocol that the body breaks."""


def varint(data, at):
    value = shift = 0
    while True:
        if at >= len(data) or shift > 63:
            raise Wrong("a varint without an end")
        byte = data[at]
        value |= (byte & 127) << shift
        at += 1
        shift += 7
        if byte < 128:
            return value, at


def from_wire(kind, raw):
    if kind == "enum":
        return raw
    if kind == "uint32":
        return raw
    if kind == "bool":
        return bool(raw)
    if kind == "int64":
        return str(raw - (1 << 64) if raw >> 63 else raw)
    if kind == "fixed64":
        return str(struct.unpack("<Q", raw)[0])
    if kind == "sfixed64":
        return str(struct.unpack("<q", raw)[0])
    if kind == "double":
        return struct.unpack("<d", raw)[0]
    if kind == "fixed32":
        return struct.unpack("<I", raw)[0]
    if kind == "string":
        return raw.decode("utf-8")
    if kind in ("id8", "id16"):
        return raw.hex()
    return raw.hex()


def decode(name, data):
    """The message `name` in `data`, in the names and kinds of OTLP JSON."""
    out, at = {}, 0
    while at < len(data):
        key, at = varint(data, at)
        number, wire = key >> 3, key & 7
        if number not in MESSAGES[name]:
            raise Wrong(f"{name} has no field {number}")
        field, kind = MESSAGES[name][number]
        many = isinstance(kind, list)
        kind = kind[0] if many else kind
        if wire == 0:
            raw, at = varint(data, at)
        elif wire in (1, 5):
            size = 8 if wire == 1 else 4
            raw, at = data[at:at + size], at + size
        elif wire == 2:
            size, at = varint(data, at)
            raw, at = data[at:at + size], at + size
        else:
            raise Wrong(f"{name}.{field} has the wire type {wire}")
        if at > len(data):
            raise Wrong(f"{name}.{field} is longer than the body")
        if many and wire == 2 and WIRE.get(kind) == 1:
            out.setdefault(field, []).extend(from_wire(kind, raw[i:i + 8]) for i in range(0, len(raw), 8))
            continue
        if wire != WIRE.get(kind, 2):
            raise Wrong(f"{name}.{field} is a {kind} with the wire type {wire}")
        value = decode(kind, raw) if kind.isupper() else from_wire(kind, raw)
        if many:
            out.setdefault(field, []).append(value)
        else:
            out[field] = value
    return out


def check_kind(kind, value, where):
    def need(right, what):
        if not right:
            raise Wrong(f"{where} should be {what}, and is {value!r}")
    whole = isinstance(value, int) and not isinstance(value, bool)
    if kind in ("fixed64", "sfixed64", "int64"):
        need(isinstance(value, str) and re.fullmatch(r"-?\d+" if kind != "fixed64" else r"\d+", value), "a whole number in quotes")
    elif kind in ("enum", "uint32", "fixed32"):
        need(whole and 0 <= value < 1 << 32, "a whole number without quotes")
    elif kind == "bool":
        need(isinstance(value, bool), "true or false")
    elif kind == "double":
        need(whole or isinstance(value, float) or value in ("NaN", "Infinity", "-Infinity"), "a number")
    elif kind in ("id8", "id16"):
        length = 16 if kind == "id8" else 32
        need(isinstance(value, str) and (value == "" or re.fullmatch(r"[0-9a-f]{%d}" % length, value)), f"{length} digits of lowercase hex")
        need(value == "" or set(value) != {"0"}, "an id that is not all zeros")
    else:
        need(isinstance(value, str), "text")


def check(name, body, where=""):
    """Whether `body` is a right message `name`, in the names and kinds of OTLP JSON."""
    if not isinstance(body, dict):
        raise Wrong(f"{where or name} should be an object")
    fields = dict(MESSAGES[name].values())
    for key, value in body.items():
        at = f"{where}.{key}" if where else key
        if key not in fields:
            raise Wrong(f"{at}: {name} has no such field")
        kind = fields[key]
        if isinstance(kind, list):
            if not isinstance(value, list):
                raise Wrong(f"{at} should be a list")
            for i, one in enumerate(value):
                check(kind[0], one, f"{at}[{i}]") if kind[0].isupper() else check_kind(kind[0], one, f"{at}[{i}]")
        elif kind.isupper():
            check(kind, value, at)
        else:
            check_kind(kind, value, at)
    RULES.get(name, lambda b, w: None)(body, where)


def rule(right, where, what):
    if not right:
        raise Wrong(f"{where}: {what}")


def span_rules(s, where):
    rule(s.get("traceId") and s.get("spanId"), where, "a span needs a trace and an id")
    rule(s.get("name"), where, "a span needs a name")
    rule(1 <= s.get("kind", 0) <= 5, where, "a span needs a kind")
    rule(0 < int(s.get("startTimeUnixNano", 0)) <= int(s.get("endTimeUnixNano", 0)), where, "a span ends after it starts")
    rule(s.get("parentSpanId") != s["spanId"], where, "a span is not its own parent")


def histogram_rules(p, where):
    counts, bounds = p.get("bucketCounts", []), p.get("explicitBounds", [])
    rule(len(counts) == len(bounds) + 1, where, "a histogram has one bucket more than bounds")
    rule(bounds == sorted(set(bounds)), where, "the bounds go up")
    rule(sum(map(int, counts)) == int(p.get("count", 0)), where, "the buckets add up to the count")
    point_rules(p, where)


def point_rules(p, where):
    rule(int(p.get("timeUnixNano", 0)) > 0, where, "a point needs a time")
    rule(int(p.get("startTimeUnixNano", 0)) <= int(p["timeUnixNano"]), where, "a point ends after it starts")


def attribute_rules(body, where):
    keys = [a.get("key") for a in body.get("attributes", [])]
    rule(all(keys) and len(keys) == len(set(keys)), where, "attributes have names, each once")


RULES = {
    "SPAN": lambda b, w: (span_rules(b, w), attribute_rules(b, w)),
    "EVENT": lambda b, w: (rule(b.get("name") and int(b.get("timeUnixNano", 0)) > 0, w, "an event needs a name and a time"), attribute_rules(b, w)),
    "STATUS": lambda b, w: rule(0 <= b.get("code", 0) <= 2, w, "a status is 0, 1 or 2"),
    "METRIC": lambda b, w: rule(b.get("name") and sum(k in b for k in ("gauge", "sum", "histogram")) == 1, w, "a metric has a name and one kind of data"),
    "SUM": lambda b, w: rule(b.get("aggregationTemporality") in (1, 2), w, "a sum says what it adds up"),
    "HISTOGRAM": lambda b, w: rule(b.get("aggregationTemporality") in (1, 2), w, "a histogram says what it adds up"),
    "HISTOGRAM_POINT": lambda b, w: (histogram_rules(b, w), attribute_rules(b, w)),
    "NUMBER_POINT": lambda b, w: (rule(("asInt" in b) != ("asDouble" in b), w, "a point has one value"), point_rules(b, w), attribute_rules(b, w)),
    "LOG_RECORD": lambda b, w: (rule(1 <= b.get("severityNumber", 0) <= 24, w, "a severity is 1 to 24"), rule("body" in b, w, "a record says something"),
                                rule(not b.get("spanId") or b.get("traceId"), w, "a span id needs a trace id"), attribute_rules(b, w)),
    "RESOURCE": lambda b, w: (rule(any(a["key"] == "service.name" for a in b.get("attributes", [])), w, "a resource names its service"), attribute_rules(b, w)),
    "KEY_VALUE": lambda b, w: rule("value" in b, w, "an attribute has a value"),
    "ANY_VALUE": lambda b, w: rule(len(b) == 1, w, "a value is one thing"),
}


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--port", type=int, default=4318)
    args.add_argument("--out")
    args.add_argument("--status", type=int, default=200)
    args.add_argument("--retry-after")
    args.add_argument("--delay", type=float, default=0)
    args.add_argument("--times", type=int, default=1 << 60)
    args.add_argument("--partial", type=int, default=0)
    args = args.parse_args()
    out = open(args.out, "a", encoding="utf-8") if args.out else sys.stdout
    lock, seen = threading.Lock(), [0]

    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def answer(self, status, body=b"", kind="application/json", **headers):
            self.send_response(status)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            for name, value in headers.items():
                self.send_header(name.replace("_", "-"), value)
            self.end_headers()
            self.wfile.write(body)

        def do_POST(self):
            raw = self.rfile.read(int(self.headers.get("Content-Length", 0)))
            with lock:
                seen[0] += 1
                bad = seen[0] <= args.times
            if bad and args.delay:
                time.sleep(args.delay)
            try:
                if self.path not in SIGNALS:
                    return self.answer(404)
                if bad and args.status != 200:
                    return self.answer(args.status, **({"Retry_After": args.retry_after} if args.retry_after else {}))
                body = gzip.decompress(raw) if self.headers.get("Content-Encoding") == "gzip" else raw
                kind = self.headers.get("Content-Type")
                name = SIGNALS[self.path]
                if kind == "application/json":
                    said = json.loads(body)
                elif kind == "application/x-protobuf":
                    said = decode(name, body)
                else:
                    raise Wrong(f"the content type {kind}")
                check(name, said)
            except (Wrong, ValueError, KeyError) as wrong:
                print(f"otlp-receiver: {self.path}: {wrong}", file=sys.stderr, flush=True)
                return self.answer(400)
            with lock:
                out.write(json.dumps({"path": self.path, "headers": dict(self.headers), "size": len(raw), "body": said}) + "\n")
                out.flush()
            field = {"TRACES": "rejectedSpans", "METRICS": "rejectedDataPoints", "LOGS": "rejectedLogRecords"}[name]
            if kind == "application/json":
                answer = json.dumps({"partialSuccess": {field: str(args.partial), "errorMessage": "too many"}} if args.partial else {}).encode()
            else:
                message = b"\x08" + bytes([args.partial]) + b"\x12\x08too many"
                answer = b"\x0a" + bytes([len(message)]) + message if args.partial else b""
            self.answer(200, answer, kind)

        def log_message(self, *_):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    server.daemon_threads = True
    print(f"otlp-receiver: listening on http://127.0.0.1:{args.port}", file=sys.stderr, flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
