import assert from 'node:assert/strict';
import test from 'node:test';
import published, { config } from '../api/check.mjs';
import { makeHandler } from '../api/_check/handler.mjs';
import { web } from './web.mjs';

const HERE = 'https://bloodydocs.com';
const ask = (body, headers = {}, method = 'POST') => new Request(HERE + '/api/check', { method, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined, headers: { Host: 'bloodydocs.com', Origin: HERE, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', 'X-Real-IP': '203.0.113.7', ...headers } });
const lines = async (response) => (await response.text()).trim().split('\n').map((l) => JSON.parse(l));
const SECRET = 'a text that stands on the page and nowhere in the answer';
const site = { 'docs.example.com': { '/': { body: `<title>Docs</title><main><h1>Docs</h1><p>${SECRET} ${'word '.repeat(60)}</p>` } } };

async function on(work, { rules, sites = site, limits } = {}) {
  const net = await web(sites, { names: { 'inside.example.com': ['10.0.0.1'] } });
  try { await work(makeHandler({ visit: { ...net.options, limits }, limits: { rules } }), net); } finally { await net.close(); }
}

test('only a page of this site gets an answer', async () => {
  await on(async (handle, net) => {
    const good = { test: 'speed', url: 'docs.example.com' };
    assert.equal((await handle(ask(good, {}, 'GET'))).status, 405);
    assert.equal((await handle(ask(good, { 'Sec-Fetch-Site': 'cross-site', Origin: 'https://evil.example' }))).status, 403);
    assert.equal((await handle(ask(good, { 'Sec-Fetch-Site': 'same-site', Origin: 'https://x.bloodydocs.com' }))).status, 403);
    assert.equal((await handle(ask(good, { Origin: 'null' }))).status, 403);
    assert.equal((await handle(ask(good, { Origin: '' }))).status, 403);
    assert.equal((await handle(ask(good, { 'Content-Type': 'text/plain' }))).status, 415);
    for (const body of ['', '{', '[]', 'null', '{"test":"speed"}', { test: 'nope', url: 'docs.example.com' }, { test: 'constructor', url: 'docs.example.com' }, { test: 'speed', url: 5 }, { test: 'speed', url: 'x', more: 'y'.repeat(5000) }]) assert.equal((await handle(ask(body))).status, 400, JSON.stringify(body).slice(0, 60));
    assert.equal(net.seen.length, 0);
  });
});

test('an address that may not be tested is refused before anything is asked', async () => {
  await on(async (handle, net) => {
    for (const url of ['http://127.0.0.1/', 'localhost:3000', 'http://169.254.169.254/latest/meta-data/', 'https://a:b@docs.example.com']) {
      const answer = await handle(ask({ test: 'speed', url }));
      assert.equal(answer.status, 400);
      assert.ok((await answer.json()).error.message.length > 20);
    }
    const inside = await lines(await handle(ask({ test: 'speed', url: 'inside.example.com' })));
    assert.equal(inside.at(-1).error.code, 'private');
    assert.deepEqual(net.dialled, []);
  });
});

test('an answer is what was measured, and not what was loaded', async () => {
  await on(async (handle) => {
    for (const name of ['speed', 'seo', 'agents']) {
      const answer = await handle(ask({ test: name, url: 'http://docs.example.com/' }));
      assert.equal(answer.status, 200);
      assert.equal(answer.headers.get('cache-control'), 'no-store');
      assert.equal(answer.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(answer.headers.get('access-control-allow-origin'), null);
      assert.match(answer.headers.get('content-type'), /^application\/x-ndjson/);
      const text = await answer.text();
      assert.ok(!text.includes(SECRET));
      const events = text.trim().split('\n').map((l) => JSON.parse(l));
      assert.ok(events[0].step);
      assert.equal(events.at(-1).done, true);
      assert.ok(events.find((e) => e.id === 'findings'));
    }
  });
});

test('long texts of a page do not travel in the answer', async () => {
  const long = 'x'.repeat(5000);
  const sites = { 'docs.example.com': { '/': { headers: { 'X-Robots-Tag': long }, body: `<html lang="${long}"><title>${long}</title><meta name=description content="${long}"><meta property=og:image content="${long}"><link rel=canonical href="/${long}"><h1>${long}</h1><p>${'word '.repeat(99)}<a href="/${long}">${long}</a><a href="#${long}">x</a><link rel=alternate hreflang="${long}" href="/${long}">` }, '/robots.txt': { type: 'text/plain', body: `User-agent: *\nDisallow: /*${'*'.repeat(3000)}\n` } } };
  await on(async (handle) => {
    const text = await (await handle(ask({ test: 'seo', url: 'docs.example.com' }))).text();
    assert.ok(!text.includes('x'.repeat(701)), 'a text of more than 700 signs');
    assert.ok(text.length < 40000, String(text.length));
  }, { sites });
});

test('the same test twice asks the site once', async () => {
  await on(async (handle, net) => {
    const first = await lines(await handle(ask({ test: 'speed', url: 'docs.example.com' })));
    const asked = net.seen.length;
    const second = await lines(await handle(ask({ test: 'speed', url: 'https://docs.example.com/#part' })));
    assert.equal(net.seen.length, asked);
    assert.equal(second.at(-1).again, true);
    assert.deepEqual(second.filter((e) => e.id).map((e) => e.id), [...new Set(first.filter((e) => e.id).map((e) => e.id))]);
  });
});

test('too many tests get a time to wait', async () => {
  await on(async (handle) => {
    const run = async (url, ip) => { const answer = await handle(ask({ test: 'speed', url }, { 'X-Real-IP': ip })); await answer.text(); return answer; };
    assert.equal((await run('docs.example.com/a', '198.51.100.1')).status, 200);
    assert.equal((await run('docs.example.com/b', '198.51.100.1')).status, 200);
    const third = await run('docs.example.com/c', '198.51.100.1');
    assert.equal(third.status, 429);
    assert.ok(Number(third.headers.get('retry-after')) > 0);
    assert.equal((await run('docs.example.com/c', '198.51.100.2')).status, 200);
    // Vercel writes this header itself, so it counts and not one that a visitor may send along.
    assert.equal((await handle(ask({ test: 'speed', url: 'docs.example.com/d' }, { 'X-Real-IP': '198.51.100.9', 'X-Vercel-Forwarded-For': '198.51.100.1' }))).status, 429);
  }, { rules: { visitorMinute: 2 } });
});

test('a reader who leaves ends the test', async () => {
  let open = 0;
  const sites = { 'docs.example.com': (request, response) => { open++; response.on('close', () => open--); response.writeHead(200, { 'Content-Type': 'text/html' }); response.write('<p>'); } };
  await on(async (handle) => {
    const gone = new AbortController();
    const answer = await handle(new Request(ask({ test: 'speed', url: 'docs.example.com' }), { signal: gone.signal }));
    const reader = answer.body.getReader();
    await reader.read();
    while (!open) await new Promise((done) => setTimeout(done, 5));
    gone.abort();
    while (!(await reader.read()).done);
    for (let i = 0; i < 100 && open; i++) await new Promise((done) => setTimeout(done, 5));
    assert.equal(open, 0);
  }, { sites });
});

test('a mistake of ours says so, and leaves no address in the log', async () => {
  const said = [], own = console.error;
  console.error = (...args) => said.push(args.join(' '));
  try {
    const handle = makeHandler({ visit: { resolve: async () => ['93.184.216.34'], dial: () => { throw new TypeError('a mistake'); } } });
    const events = await lines(await handle(ask({ test: 'speed', url: 'very-special-name.example.com' })));
    assert.ok(events.at(-1).error);
    assert.ok(!said.join(' ').includes('very-special-name'));
  } finally { console.error = own; }
});

test('what is published is the function with its real rules', async () => {
  assert.ok(config.maxDuration >= 25 && config.maxDuration <= 60);
  assert.equal((await published.fetch(ask({ test: 'speed', url: 'http://127.0.0.1/' }))).status, 400);
  assert.equal((await published.fetch(ask({}, {}, 'GET'))).status, 405);
});
