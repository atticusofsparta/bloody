import assert from 'node:assert/strict';
import net from 'node:net';
import test from 'node:test';
import zlib from 'node:zlib';
import { AGENT, Visit } from '../api/_check/fetch.mjs';
import { certificate } from './certificate.mjs';
import { IP, web } from './web.mjs';

/** Runs `work` with a visit to a small internet, and cleans up. */
async function on(sites, work, { names, limits, cert, ...more } = {}) {
  const net = await web(sites, { names, cert });
  const visit = new Visit({ ...net.options, limits, ...more });
  try { await work(visit, net); } finally { visit.close(); await net.close(); }
}
const refused = (code) => (error) => { assert.equal(error.code, code, `${error.code}: ${error.message}`); return true; };

test('asks as itself, without cookies, and at the address that was checked', async () => {
  await on({ 'docs.example.com': { '/': { body: '<h1>Hi</h1>', headers: { 'Set-Cookie': 'a=1' } }, '/two': { body: 'two' } } }, async (visit, net) => {
    const answer = await visit.get('https://docs.example.com/', { keep: 100 });
    assert.equal(answer.status, 200);
    assert.equal(answer.body.toString(), '<h1>Hi</h1>');
    assert.equal(answer.headers['set-cookie'], undefined);
    await visit.get('https://docs.example.com/two');
    for (const { headers } of net.seen) {
      assert.equal(headers['user-agent'], AGENT);
      assert.equal(headers.cookie, undefined);
      assert.equal(headers.authorization, undefined);
      assert.equal(headers.referer, undefined);
      assert.equal(headers.host, 'docs.example.com');
    }
    assert.match(AGENT, /\+https:\/\/bloodydocs\.com\/tools\)$/);
    assert.deepEqual(new Set(net.dialled), new Set([IP + ':443']));
    assert.deepEqual(net.looked, ['docs.example.com']);
  });
});

test('a name with an address that is not public is refused, and nobody is called', async () => {
  for (const ips of [['127.0.0.1'], ['10.0.0.5'], ['169.254.169.254'], ['::1'], ['fd00:ec2::254'], ['::ffff:10.0.0.1'], [IP, '192.168.0.1'], ['192.168.0.1', IP], ['2606:4700::1111', '::1']]) {
    await on({ 'evil.example.com': {} }, async (visit, net) => {
      await assert.rejects(visit.get('https://evil.example.com/'), refused('private'), String(ips));
      assert.deepEqual(net.dialled, []);
    }, { names: { 'evil.example.com': ips } });
  }
});

test('a name that changes its mind is asked only once', async () => {
  let turn = 0;
  const names = { 'evil.example.com': () => (turn++ === 0 ? [IP] : ['127.0.0.1']) };
  await on({ 'evil.example.com': { '/': { status: 302, headers: { Location: '/next' } }, '/next': { body: 'next' } } }, async (visit, net) => {
    const answer = await visit.get('https://evil.example.com/');
    assert.equal(answer.status, 200);
    await visit.speaks(new URL('https://evil.example.com/'));
    assert.equal(turn, 1);
    assert.deepEqual(new Set(net.dialled), new Set([IP + ':443']));
  }, { names });
  // The next test asks again, and finds the other answer.
  await on({ 'evil.example.com': {} }, async (visit, net) => {
    await assert.rejects(visit.get('https://evil.example.com/'), refused('private'));
    assert.deepEqual(net.dialled, []);
  }, { names });
});

test('the connection goes to the number, so nothing can look the name up again', async () => {
  const real = net.connect, asked = [];
  await on({ 'docs.example.com': { '/': { body: 'x' } } }, async (visit) => {
    const own = net.Socket.prototype.connect;
    net.Socket.prototype.connect = function (...args) { const o = args[0]?.[0] ?? args[0]; if (o?.host) asked.push(o.host); return own.apply(this, args); };
    try { await visit.get('https://docs.example.com/'); await visit.get('http://docs.example.com/'); } finally { net.Socket.prototype.connect = own; }
  });
  assert.equal(net.connect, real);
  assert.ok(asked.length >= 2 && asked.every((host) => net.isIP(host)), String(asked));
});

test('each redirect is checked like the first address', async () => {
  const bad = { 'http://127.0.0.1/': 'private', 'http://2130706433/': 'private', 'http://[::1]/': 'private', 'http://169.254.169.254/latest/meta-data/': 'private', 'http://inside.example.com/': 'private', 'http://localhost/': 'private', 'https://docs.example.com:8443/': 'port', 'ftp://docs.example.com/': 'address', 'file:///etc/passwd': 'address', 'https://a:b@docs.example.com/': 'address', '//10.1.1.1/x': 'private' };
  for (const [to, code] of Object.entries(bad)) {
    await on({ 'docs.example.com': { '/': { status: 301, headers: { Location: to } } } }, async (visit, net) => {
      await assert.rejects(visit.get('https://docs.example.com/'), refused(code), to);
      assert.deepEqual(net.dialled, [IP + ':443']);
    }, { names: { 'inside.example.com': ['10.0.0.1'] } });
  }
});

test('few redirects', async () => {
  await on({ 'docs.example.com': (request, response, url) => { response.writeHead(302, { Location: '/' + (Number(url.pathname.slice(1)) + 1) }); response.end(); } }, async (visit, net) => {
    await assert.rejects(visit.get('https://docs.example.com/0'), refused('redirects'));
    assert.equal(net.seen.length, 6);
  });
  await on({ 'docs.example.com': { '/': { status: 302, headers: { Location: '/end' } }, '/end': { body: 'end' } } }, async (visit) => {
    const answer = await visit.get('https://docs.example.com/', { keep: 10 });
    assert.deepEqual(answer.hops.map((h) => [h.url, h.status]), [['https://docs.example.com/', 302]]);
    assert.equal(answer.url, 'https://docs.example.com/end');
  });
});

test('counts what is sent and what comes out of it', async () => {
  const text = 'body { color: red }\n'.repeat(4000);
  const packs = { gzip: zlib.gzipSync, br: zlib.brotliCompressSync, deflate: zlib.deflateSync };
  await on({ 'docs.example.com': (request, response, url) => { const how = url.pathname.slice(1); const body = packs[how](text); response.writeHead(200, { 'Content-Encoding': how, 'Content-Length': body.length }); response.end(body); } }, async (visit) => {
    for (const how of Object.keys(packs)) {
      const answer = await visit.get('https://docs.example.com/' + how, { keep: 20 });
      assert.deepEqual([answer.sent, answer.size, answer.encoding, answer.body.toString()], [packs[how](text).length, text.length, how, 'body { color: red }\n']);
    }
  });
});

test('a small file that unpacks to a huge one ends at the limit', async () => {
  const bomb = zlib.brotliCompressSync(Buffer.alloc(200e6), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 1 } });
  const twice = zlib.gzipSync(zlib.gzipSync(Buffer.alloc(50e6)));
  await on({ 'docs.example.com': (request, response, url) => { response.writeHead(200, { 'Content-Encoding': url.pathname === '/br' ? 'br' : 'gzip' }); response.end(url.pathname === '/br' ? bomb : twice); } }, async (visit) => {
    const answer = await visit.get('https://docs.example.com/br', { keep: 1000 });
    assert.equal(answer.cut, 'unpacked');
    assert.ok(answer.size < 1.2e6, `stopped at ${answer.size}`);
    assert.equal(answer.body.length, 1000);
    // Only one layer is opened.
    assert.ok((await visit.get('https://docs.example.com/gzip')).size < 1e6);
  }, { limits: { fileUnpacked: 1e6 } });
});

test('a file without an end is cut off, and so is a whole test', async () => {
  const endless = (request, response) => { response.writeHead(200); const more = () => { while (response.write(Buffer.alloc(65536))); }; response.on('drain', more); more(); };
  await on({ 'docs.example.com': endless }, async (visit) => {
    const answer = await visit.get('https://docs.example.com/');
    assert.equal(answer.cut, 'sent');
    assert.ok(answer.sent >= 5e5 && answer.sent < 1e6, String(answer.sent));
    await visit.get('https://docs.example.com/');
    await assert.rejects(visit.get('https://docs.example.com/'), refused('budget'));
  }, { limits: { fileWire: 5e5, wire: 9e5 } });
});

test('a slow server is left', async () => {
  const never = () => {};
  const drip = (request, response) => { response.writeHead(200); const clock = setInterval(() => response.write('.'), 20); response.on('close', () => clearInterval(clock)); };
  await on({ 'never.example.com': never, 'drip.example.com': drip }, async (visit) => {
    const from = Date.now();
    await assert.rejects(visit.get('https://never.example.com/'), refused('slow'));
    // A byte now and then does not help.
    await assert.rejects(visit.get('https://drip.example.com/'), refused('slow'));
    assert.ok(Date.now() - from < 1500);
  }, { limits: { fileTime: 200 } });
  await on({ 'never.example.com': never }, async (visit) => {
    await assert.rejects(visit.get('https://never.example.com/'), refused('slow'));
    await assert.rejects(visit.get('https://never.example.com/'), refused('slow'));
  }, { limits: { time: 150 } });
  await on({ 'docs.example.com': {} }, async (visit) => { await assert.rejects(visit.get('https://docs.example.com/'), refused('slow')); }, { limits: { fileTime: 100 }, resolve: () => new Promise(() => {}) });
});

test('only so many requests', async () => {
  await on({ 'docs.example.com': { '/': { body: 'x' } } }, async (visit, net) => {
    for (let i = 0; i < 3; i++) await visit.get('https://docs.example.com/');
    await assert.rejects(visit.get('https://docs.example.com/'), refused('budget'));
    assert.equal(net.seen.length, 3);
  }, { limits: { requests: 3 } });
  await on({ 'docs.example.com': { '/': { body: 'x' } } }, async (visit) => { await assert.rejects(visit.get('https://docs.example.com/'), refused('busy')); }, { ask: () => false });
});

test('certificates are checked', async () => {
  const site = { 'docs.example.com': { '/': { body: 'x' } } };
  await on(site, async (visit) => { await assert.rejects(visit.get('https://docs.example.com/'), refused('tls')); }, { cert: certificate(['other.example.com']) });
  await on(site, async (visit) => { await assert.rejects(visit.get('https://docs.example.com/'), refused('tls')); }, { cert: certificate(['docs.example.com'], { days: -1 }) });
  await on(site, async (visit) => { await assert.rejects(visit.get('https://docs.example.com/'), refused('tls')); }, { ca: [] });
});

test('what goes wrong is said in words, without the words of the network', async () => {
  await on({ 'docs.example.com': (request, response) => response.destroy(), 'big.example.com': (request, response) => { response.writeHead(200, { 'X-Big': 'a'.repeat(40000) }); response.end(); }, 'odd.example.com': (request, response) => { response.writeHead(200, { 'Content-Encoding': 'gzip' }); response.end('not packed'); } }, async (visit) => {
    await assert.rejects(visit.get('https://docs.example.com/'), refused('connect'));
    await assert.rejects(visit.get('https://big.example.com/'), refused('answer'));
    await assert.rejects(visit.get('https://odd.example.com/'), refused('answer'));
    await assert.rejects(visit.get('https://nobody.example.com/'), refused('dns'));
  });
});
