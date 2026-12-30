"""Tests `serve` over the network: with callers that are slow, broken or up to no good, and that it ends
in order. It starts the program itself.

  python3 scripts/serve-test.py <program> <a built site> [--long]

The site has to have a page at /docs/quick-start and one with more than 100 kB. --long also waits for
the time that a caller has. On Linux it runs the program once more as the first process of an empty
system that holds nothing but the program, the libraries it is linked to and the site, which is what a
container without a shell is. It needs nothing but Python 3.
"""
import json, os, random, re, resource, shutil, signal, socket, subprocess, sys, tempfile, time

if len(sys.argv) < 3:
    sys.exit(__doc__)
program, folder = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
port = int(os.environ.get("PORT", "3329"))
page = b"/docs/quick-start"
line = b"GET " + page + b" HTTP/1.1\r\nHost: x\r\n"


def connect(timeout=10):
    c = socket.create_connection(("127.0.0.1", port), timeout)
    c.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
    return c


def rest(c):
    """All that comes until the connection is closed."""
    got = b""
    try:
        while piece := c.recv(65536):
            got += piece
    except (ConnectionError, TimeoutError):
        pass
    c.close()
    return got


def raw(text, pause=0.0, end=False):
    c = connect()
    try:
        if pause:
            for i in range(len(text)):
                c.sendall(text[i : i + 1])
                time.sleep(pause)
        else:
            c.sendall(text)
        if end:
            c.shutdown(socket.SHUT_WR)
    except ConnectionError:
        pass
    return rest(c)


def get(target, headers=b""):
    head, _, body = raw(b"GET " + target + b" HTTP/1.1\r\nHost: x\r\nConnection: close\r\n" + headers + b"\r\n").partition(b"\r\n\r\n")
    return int(head.split(b" ")[1]), head, body


def ask(message, headers=b""):
    body = message if isinstance(message, bytes) else json.dumps(message).encode()
    head, _, said = raw(b"POST /mcp HTTP/1.1\r\nHost: x\r\nConnection: close\r\nContent-Type: application/json\r\nContent-Length: %d\r\n" % len(body) + headers + b"\r\n" + body).partition(b"\r\n\r\n")
    return int(head.split(b" ")[1]), said


def call(name, arguments):
    status, said = ask({"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": name, "arguments": arguments}})
    assert status == 200, said
    return json.loads(said)["result"]


def start(command, files=1024):
    limit = lambda: resource.setrlimit(resource.RLIMIT_NOFILE, (files, files))
    child = subprocess.Popen(command, stdin=subprocess.DEVNULL, stderr=subprocess.PIPE, preexec_fn=limit)
    for _ in range(100):
        try:
            if get(page)[0] == 200:
                return child
        except OSError:
            pass
        assert child.poll() is None, child.stderr.read().decode()
        time.sleep(0.05)
    raise AssertionError("it does not answer")


def memory(child):
    try:
        with open(f"/proc/{child.pid}/status") as f:
            return int(re.search(r"VmRSS:\s+(\d+)", f.read())[1])
    except OSError:
        return 0


def same_answers():
    """Several requests on one connection, in pieces, and from callers that end their half of it."""
    ping = b'{"jsonrpc":"2.0","id":1,"method":"ping"}'
    parts = b"%x\r\n" % 10 + ping[:10] + b"\r\n%x\r\n" % (len(ping) - 10) + ping[10:] + b"\r\n0\r\n\r\n"
    got = raw(line + b"\r\nGET /llms.txt HTTP/1.1\r\nHost: x\r\n\r\nPOST /mcp HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\n" + parts)
    assert got.count(b"HTTP/1.1 200 OK") == 3 and got.endswith(b'{"jsonrpc":"2.0","result":{},"id":1}'), got[-300:]
    assert raw(line + b"Connection: close\r\n\r\n", pause=0.002).endswith(text)
    for _ in range(30):
        assert raw(line + b"\r\n", end=True).endswith(text)
    assert raw(b"HEAD " + page + b" HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n").endswith(b"\r\n\r\n")
    # A connection that is used again after a rest.
    c = connect()
    for _ in range(3):
        c.sendall(b"HEAD " + page + b" HTTP/1.1\r\nHost: x\r\n\r\n")
        assert c.recv(4096).startswith(b"HTTP/1.1 200 OK")
        time.sleep(0.05)
    c.close()
    # Who waits for a word before it sends the body.
    c = connect()
    c.sendall(b"POST /mcp HTTP/1.1\r\nHost: x\r\nExpect: 100-continue\r\nConnection: close\r\nContent-Length: %d\r\n\r\n" % len(ping))
    assert c.recv(4096) == b"HTTP/1.1 100 Continue\r\n\r\n"
    c.sendall(ping)
    assert b"HTTP/1.1 200 OK" in rest(c)


def refused():
    get_, post = b"GET " + page + b" HTTP/1.1\r\n", b"POST /mcp HTTP/1.1\r\nHost: x\r\n"
    for status, wrong in [
        (400, b"nonsense\r\n\r\n"),
        (400, b"\x16\x03\x01\x02\x00\x01\x00\x01\xfc\r\n\r\n"),
        (400, get_ + b"\r\n"),
        (400, get_ + b"Host: x\r\nHost: y\r\n\r\n"),
        (505, b"GET / HTTP/9.9\r\nHost: x\r\n\r\n"),
        (400, post + b"Content-Length: 4\r\nTransfer-Encoding: chunked\r\n\r\n0\r\n\r\nGET /docs HTTP/1.1\r\nHost: x\r\n\r\n"),
        (431, get_ + b"Host: x\r\nX: " + b"a" * 40000 + b"\r\n\r\n"),
        (431, b"GET /" + b"a" * 40000),
        (413, post + b"Content-Length: 100000000\r\n\r\n"),
        (413, post + b"Transfer-Encoding: chunked\r\n\r\nfffffff\r\n"),
        (501, post + b"Transfer-Encoding: gzip\r\n\r\n"),
    ]:
        got = raw(wrong)
        assert got.startswith(b"HTTP/1.1 %d " % status) and got.count(b"\r\n\r\n") == 1, (wrong[:60], got[:200])
    for target in [b"/../../../../etc/passwd", b"/docs/../../../etc/passwd", b"/%2e%2e/%2e%2e/etc/passwd", b"/..%2f..%2fetc%2fpasswd", b"/%252e%252e/etc/passwd", b"//etc/passwd", b"/.bloody-files", b"/.bloody-site.json", b"/docs/\\..\\..\\etc\\passwd", b"/%00", b"/etc/passwd%00.md", b"/\xff\xfe"]:
        assert get(target)[0] == 404, target


def noise():
    """Bytes at random, and good requests with some of them changed."""
    chance = random.Random(7)
    good = b'POST /mcp HTTP/1.1\r\nHost: x\r\nContent-Length: 40\r\n\r\n{"jsonrpc":"2.0","id":1,"method":"ping"}'
    for i in range(600):
        if i % 3:
            text = bytearray(good)
            for _ in range(1 + i % 4):
                text[chance.randrange(len(text))] = chance.randrange(256)
        else:
            text = chance.randbytes(chance.randrange(500))
        raw(bytes(text), end=True)
    for wrong in [b"", b"{", b"[]", b"null", b"7", b'"x"', b"[[[" * 5000, b'{"a":' + b"[" * 100000, b'{"jsonrpc":"2.0","id":1,"method":7}', b'{"jsonrpc":"2.0","id":{},"method":"ping"}', b'{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_doc","arguments":[]}}', b'{"jsonrpc":"2.0","id":1,"method":"\xff"}', b"a" * 262144]:
        assert ask(wrong)[0] in (200, 202, 400), wrong[:60]
    assert call("get_doc", {"path": page.decode()})["content"][0]["text"].encode() == get(page + b".md")[2]
    assert call("get_doc", {"path": "../" * 50 + "etc/passwd"})["isError"]
    assert page.decode() in call("search_docs", {"query": "start a site"})["content"][0]["text"]
    assert call("search_docs", {"query": "a " * 999})["content"][0]["text"]


def for_programs():
    """What a program that reads the site for somebody asks, and that one answer leads to the next."""
    status, head, listed = get(b"/llms.txt")
    assert status == 200 and listed.startswith(b"# ")
    assert b'</llms.txt>; rel="describedby"' in get(page)[1]
    status, head, markdown = get(page, b"Accept: text/markdown\r\n")
    assert status == 200 and b"Content-Type: text/markdown" in head and markdown == get(page + b".md")[2]
    status, head, lost = get(b"/docs/no-such-page", b"Accept: text/markdown\r\n")
    assert status == 404 and len(lost) < 1000 and b"/llms.txt" in lost
    # The files under /.well-known: each is JSON, and a page of another site may read it.
    known = {}
    for name in ["mcp.json", "mcp/server-card.json", "ai-catalog.json", "api-catalog", "agent-skills/index.json"]:
        status, head, body = get(f"/.well-known/{name}".encode())
        if status == 404:
            continue
        assert status == 200 and b"json" in head and b"Access-Control-Allow-Origin: *" in head, (name, head)
        known[name] = json.loads(body)
    server_at = next(iter(known["mcp.json"]["mcpServers"].values()))["url"]
    assert known["mcp/server-card.json"]["remotes"][0]["url"] == server_at
    here = lambda url: re.sub(r"^https?://[^/]+", "", url).encode()
    for entry in known.get("ai-catalog.json", {}).get("entries", []):
        assert get(here(entry["url"]))[0] == 200, entry
    for link in known.get("api-catalog", {}).get("linkset", []):
        json.loads(get(here(link["service-desc"][0]["href"]))[2])
    for skill in known.get("agent-skills/index.json", {}).get("skills", []):
        assert get(here(skill["url"]))[0] == 200, skill
    # The same search in three forms.
    first = json.loads(get(b"/api/search?q=start+a+site&limit=1")[2])["results"][0]["url"]
    status, head, found = get(b"/.well-known/search?q=start+a+site")
    assert status == 200 and b"Content-Type: text/markdown" in head and first.split("#")[0].encode() in found
    assert first.split("#")[0] in call("search_docs", {"query": "start a site"})["content"][0]["text"]
    print(f"serve-test: programs find {', '.join(known)}")


def crowded():
    """Callers that rest, that drip and that do not take their answer hold up no other."""
    before = memory(server)
    idle = [connect() for _ in range(300)]
    drips = [connect() for _ in range(100)]
    for c in drips:
        c.sendall(b"GET /do")
    deaf = [connect() for _ in range(50)]
    for c in deaf:
        c.setblocking(False)
        try:
            c.send(b"GET /llms-full.txt HTTP/1.1\r\nHost: x\r\n\r\n" * 200)
        except BlockingIOError:
            pass
    time.sleep(0.3)
    from_ = time.monotonic()
    for _ in range(200):
        assert get(page)[2] == text
    took = time.monotonic() - from_
    assert took < 3, f"200 requests took {took:.1f} s beside slow callers"
    grown = memory(server) - before
    assert grown < 100_000, f"slow callers cost {grown} kB"
    # More than there is room for: those that rest longest make room.
    more = [connect() for _ in range(900)]
    time.sleep(0.3)
    assert get(page)[2] == text
    if "--long" in sys.argv:
        begun = time.monotonic()
        slow = raw(b"GET " + b"/a" * 5000, pause=0.01)
        assert slow.startswith(b"HTTP/1.1 408 ") and 15 < time.monotonic() - begun < 25, slow[:100]
        # By now everybody has had their time who neither sends nor takes anything.
        time.sleep(15)
        for c in deaf:
            c.settimeout(5)
            rest(c)
        assert get(page)[2] == text
    for c in idle + drips + deaf + more:
        c.close()
    print(f"serve-test: 200 requests in {took * 1000:.0f} ms beside 450 slow callers, which cost {grown} kB")


def cramped():
    """With few files that it may have open, it neither ends nor spins."""
    small = start([program, "serve", folder, "--port", str(port)], files=40)
    try:
        resting = [connect() for _ in range(100)]
        assert get(page)[2] == text
        # Each sends at once, so that all of them are at work when there is no room for the next.
        busy = []
        for _ in range(60):
            busy.append(connect())
            busy[-1].sendall(b"GET /do")
        time.sleep(0.3)
        spent = lambda: sum(map(int, open(f"/proc/{small.pid}/stat").read().rsplit(")", 1)[1].split()[11:13]))
        before = spent()
        time.sleep(1)
        assert spent() - before < 20, "it waits for room without work"
        for c in resting + busy:
            c.close()
        time.sleep(0.3)
        assert get(page)[2] == text
        small.terminate()
        assert small.wait(5) == 0
    finally:
        if small.poll() is None:
            small.kill()


def told_to_stop():
    """An open request is still answered, and new callers are not taken."""
    c, resting = connect(), connect()
    c.sendall(line)
    time.sleep(0.1)
    from_ = time.monotonic()
    server.send_signal(signal.SIGTERM)
    time.sleep(0.1)
    try:
        connect(1)
        raise AssertionError("it takes callers after it was told to stop")
    except (ConnectionError, TimeoutError):
        pass
    assert resting.recv(10) == b""
    c.sendall(b"\r\n")
    got = rest(c)
    assert got.startswith(b"HTTP/1.1 200 OK") and b"\r\nConnection: close\r\n" in got and got.endswith(text), got[:300]
    assert server.wait(5) == 0
    assert time.monotonic() - from_ < 2


# This has the other end of all connections.
most = resource.getrlimit(resource.RLIMIT_NOFILE)[1]
resource.setrlimit(resource.RLIMIT_NOFILE, (min(most, 10000), most))
server = start([program, "serve", folder, "--port", str(port)])
try:
    text = get(page)[2]
    assert text.rstrip().endswith(b"</html>")
    for check in [same_answers, refused, noise, for_programs, crowded, told_to_stop]:
        check()
finally:
    if server.poll() is None:
        server.kill()

if sys.platform == "linux":
    cramped()
    empty = tempfile.mkdtemp(prefix="bloody-serve-")
    try:
        shutil.copy(program, f"{empty}/bloody")
        shutil.copytree(folder, f"{empty}/site")
        linked = subprocess.run(["ldd", program], capture_output=True, text=True).stdout
        for library in re.findall(r"(?:=> |^\s*)(/\S+) \(", linked, re.M):
            os.makedirs(empty + os.path.dirname(library), exist_ok=True)
            shutil.copy(library, empty + library)
        alone = start(["unshare", "--user", "--map-root-user", "--pid", "--fork", "--kill-child", f"--root={empty}", "/bloody", "serve", "/site", f"--port={port}", "--host", "0.0.0.0"])
        with open(f"/proc/{alone.pid}/task/{alone.pid}/children") as f:
            first = int(f.read())
        assert get(page)[2] == text
        os.kill(first, signal.SIGTERM)
        assert alone.wait(5) == 0, "the first process of a system ends when it is told to"
    finally:
        shutil.rmtree(empty)
print("serve-test: it answers everybody in time, and ends in order")
