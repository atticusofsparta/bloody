#!/usr/bin/env bash
# Runs examples/telemetry against scripts/otlp-receiver.py, a collector that is strict about the
# protocol and can be told to answer badly, and looks at what came and at what was said.
#
#   scripts/otel-test.sh
#
# Needs python3 and curl. Uses the ports 4338 and 4339 of this machine, or PORT and the one after it.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export PATH="$PATH:$HOME/.blood/bin"
port="${PORT:-4338}" web=$((${PORT:-4338} + 1))
work="$(mktemp -d)" collector=""
trap '[[ -z "$collector" ]] || kill "$collector"; rm -rf "$work"' EXIT
fail() { echo "otel-test: $*" >&2; cat "$work"/*.txt >&2; exit 1; }
for name in $(compgen -e | grep -E '^(OTEL_|TRACEPARENT$|TRACESTATE$)' || true); do unset "$name"; done

(cd "$root" && blood build telemetry.main -o "$work/site" >/dev/null)
cp -r "$root/examples/telemetry/content" "$work/content"
cd "$work"

collect() { # Starts a collector with these options and nothing received.
    if [[ -n "$collector" ]]; then kill "$collector"; wait "$collector" 2>/dev/null || true; fi
    : >got.jsonl
    python3 "$root/scripts/otlp-receiver.py" --port "$port" --out got.jsonl "$@" 2>wrong.txt &
    collector=$!
    until curl -s -o /dev/null "http://127.0.0.1:$port/"; do sleep 0.05; done
}
# try STATUS WORDS COMMAND...: the program ends with STATUS, and says WORDS (none when empty).
try() {
    local status=$1 words=$2 got=0
    shift 2
    OTEL_EXPORTER_OTLP_ENDPOINT="http://127.0.0.1:$port" env "$@" 2>"$work/said.txt" >"$work/out.txt" || got=$?
    [[ $got -eq $status ]] || fail "$*: ended with $got and not $status"
    if [[ -n "$words" ]]; then grep -qF -- "$words" "$work/said.txt" || fail "$*: did not say: $words"
    elif grep -q telemetry "$work/said.txt"; then fail "$*: said something"; fi
    if grep -v listening "$work/wrong.txt"; then fail "$*: sent what breaks the protocol"; fi
}
# has COUNT PYTHON: that many requests came, and the expression is true of them (`spans`, `metrics`, `logs`, `got`).
has() {
    python3 - "$1" "$2" <<'P' || fail "wrong in what came: $2"
import json, sys
got = [json.loads(line) for line in open('got.jsonl', encoding='utf-8')]
def all_of(*names):
    def walk(value, names):
        if not names: return [value]
        return [one for part in value.get(names[0], []) for one in walk(part, names[1:])]
    return [one for g in got for one in walk(g['body'], names)]
spans = all_of('resourceSpans', 'scopeSpans', 'spans')
metrics = all_of('resourceMetrics', 'scopeMetrics', 'metrics')
logs = all_of('resourceLogs', 'scopeLogs', 'logRecords')
of = lambda thing: {a['key']: next(iter(a['value'].values())) for a in thing.get('attributes', [])}
named = lambda name: [s for s in spans if s['name'] == name]
if len(got) != int(sys.argv[1]) and int(sys.argv[1]) >= 0:
    sys.exit(f'{len(got)} requests came and not {sys.argv[1]}')
if not eval(sys.argv[2]):
    sys.exit(json.dumps(got, indent=1)[:6000])
P
}

echo "otel-test: the collector refuses what breaks the protocol"
collect
refuse() { # refuse SIGNAL CONTENT-TYPE BODY
    local got
    got="$(printf "$3" | curl -s -o /dev/null -w '%{http_code}' -H "Content-Type: $2" --data-binary @- "http://127.0.0.1:$port/v1/$1")"
    [[ "$got" == 400 ]] || fail "the collector answered $got to $3"
}
refuse logs application/json '{"resource_logs":[]}'
refuse logs application/json '{"resourceLogs":[{"scopeLogs":[{"logRecords":[{"timeUnixNano":5,"severityNumber":9,"body":{"stringValue":"a"}}]}]}]}'
refuse logs application/json '{"resourceLogs":[{"scopeLogs":[{"logRecords":[{"timeUnixNano":"5","severityNumber":9,"body":{"stringValue":"a"},"traceId":"4BF92F3577B34DA6A3CE929D0E0E4736"}]}]}]}'
refuse traces application/json '{"resourceSpans":[{"scopeSpans":[{"spans":[{"traceId":"4bf92f3577b34da6a3ce929d0e0e4736","spanId":"00f067aa0ba902b7","name":"a","kind":"SPAN_KIND_SERVER","startTimeUnixNano":"1","endTimeUnixNano":"2"}]}]}]}'
refuse metrics application/x-protobuf '\x0a\x02\x20\x01'
refuse metrics application/x-protobuf '\x0a\x7f\x01'

echo "otel-test: a build and a check, as protobuf, as JSON and squeezed"
for how in "OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf" "OTEL_EXPORTER_OTLP_PROTOCOL=http/json" "OTEL_EXPORTER_OTLP_COMPRESSION=gzip"; do
    collect
    try 0 "bloody: telemetry: sent " "$how" ./site build
    has 3 "len({s['traceId'] for s in spans + logs}) == 1 and [s['name'] for s in spans if 'parentSpanId' not in s] == ['build']"
    has 3 "{'read', 'render', 'page', 'search', 'write', 'sweep'} <= {s['name'] for s in spans} and of(named('page')[0]) == {'bloody.page.url': '/docs', 'bloody.page.file': 'index.md'}"
    has 3 "{'bloody.build.duration', 'bloody.pages', 'bloody.page.render.duration', 'bloody.problems'} <= {m['name'] for m in metrics} and 'wrote 1 pages' in logs[0]['body']['stringValue']"
    has 3 "'Hello' not in json.dumps(got)"
done
collect
try 0 "bloody: telemetry: sent " ./site check
has 3 "[s['name'] for s in spans if 'parentSpanId' not in s] == ['check']"

echo "otel-test: a build that fails"
collect
mkdir -p bad/content/docs
printf -- '---\ntitle: One\n---\n\n[a](/docs/gone)\n' >bad/content/docs/index.md
(cd bad && try 1 "links to \`/docs/gone\`" ../site check) || exit 1
has 3 "any(s.get('status', {}).get('code') == 2 and s.get('events', [{}])[0].get('name') == 'exception' for s in spans) and any(l['severityText'] == 'ERROR' for l in logs)"

echo "otel-test: what the variables ask for"
collect
try 0 "" OTEL_SDK_DISABLED=true ./site build
try 0 "" OTEL_TRACES_EXPORTER=none OTEL_METRICS_EXPORTER=none OTEL_LOGS_EXPORTER=none ./site build
try 0 "" -u OTEL_EXPORTER_OTLP_ENDPOINT ./site build
has 0 "True"
try 0 "sent " TRACEPARENT=00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01 OTEL_METRICS_EXPORTER=none OTEL_LOGS_EXPORTER=none ./site build
has 1 "{s['traceId'] for s in spans} == {'4bf92f3577b34da6a3ce929d0e0e4736'} and named('build')[0]['parentSpanId'] == '00f067aa0ba902b7'"
collect
try 0 "sent 8 metrics and 1 log record" OTEL_TRACES_SAMPLER=always_off OTEL_SERVICE_NAME=mine OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=ci ./site build
has 2 "of(got[0]['body']['resourceMetrics'][0]['resource'])['service.name'] == 'mine' and 'deployment.environment.name' in json.dumps(got)"
try 0 "" -u OTEL_EXPORTER_OTLP_ENDPOINT OTEL_TRACES_EXPORTER=console ./site build
grep -q "^span build " out.txt || fail "no span on the console"

echo "otel-test: a collector that is away, slow, busy or wrong"
collect --status 500; try 0 "answered with HTTP 500, so" ./site build
collect --status 404; try 0 "answered with HTTP 404 at /v1/traces, /v1/metrics and /v1/logs, so" ./site build
collect --status 429; try 0 "answered with HTTP 429, so" ./site build
collect --status 429 --times 3; try 0 "sent " ./site build; has 3 "True"
collect --partial 2; try 0 "left some out: too many, so 2 spans, 2 metrics and 1 log record were not sent" ./site build
collect --delay 9
before=$(date +%s%N)
try 0 "did not answer within 700 ms, so" OTEL_EXPORTER_OTLP_TIMEOUT=700 ./site build
took=$((($(date +%s%N) - before) / 1000000))
[[ $took -lt 1500 ]] || fail "a slow collector cost a build $took ms"
kill "$collector"; wait "$collector" 2>/dev/null || true; collector=""
[[ $(grep -c telemetry said.txt) -eq 1 ]] || fail "said more than one line"
try 0 "did not take the connection, so" ./site build

echo "otel-test: a server"
collect
OTEL_EXPORTER_OTLP_ENDPOINT="http://127.0.0.1:$port" ./site dev --port "$web" 2>said.txt &
server=$!
until curl -s -o /dev/null "http://127.0.0.1:$web/"; do sleep 0.05; done
curl -s -D head.txt -o /dev/null -H 'traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01' "http://127.0.0.1:$web/docs?q=private"
grep -qi '^server-timing: traceparent;desc="00-4bf92f3577b34da6a3ce929d0e0e4736-' head.txt || fail "no trace in the answer: $(cat head.txt)"
sleep 0.3
printf -- '---\ntitle: One\n---\n\nMore.\n' >content/docs/index.md
sleep 0.5
curl -s -o /dev/null "http://127.0.0.1:$web/docs"
got=0; kill -TERM "$server"; wait "$server" || got=$?
[[ $got -eq 143 ]] || fail "a server that is stopped ended with $got and not 143"
has -1 "any(s['name'] == 'GET /docs' and s.get('parentSpanId') == '00f067aa0ba902b7' and s['kind'] == 2 for s in spans) and named('reload')"
has -1 "any(m['name'] == 'http.server.request.duration' for m in metrics) and 'private' not in json.dumps(got)"
echo "otel-test: all of it as it should be"
