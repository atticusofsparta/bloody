import assert from 'node:assert/strict';
import test from 'node:test';
import zlib from 'node:zlib';
import { Visit } from '../api/_check/fetch.mjs';
import { agents } from '../api/_check/agents.mjs';
import { seo } from '../api/_check/seo.mjs';
import { phone, speed } from '../api/_check/speed.mjs';
import { web } from './web.mjs';

const HOST = 'https://docs.example.com';
const packed = (body, type = 'text/html; charset=utf-8', headers = {}) => (request) => {
  if (headers.ETag && request.headers['if-none-match'] === headers.ETag) return { status: 304, headers };
  return { type, body: zlib.gzipSync(body), headers: { 'Content-Encoding': 'gzip', ...headers } };
};
const FOREVER = { 'Cache-Control': 'public, max-age=31536000, immutable' };
const TEXT = 'Shelter keeps the plans of your team in one place, and this page says how to install it on every system that it runs on. '.repeat(12);

/** A page as it should be. `more` goes into the head. */
const page = (path, title, more = '', body = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title} - Shelter</title>
  <meta name="description" content="${title}: what it does, how to set it up on each system, and what to do when it fails."><link rel="canonical" href="${HOST}${path}">
  <link rel="alternate" type="text/markdown" href="${path}.md"><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/assets/style.1a2b3c4d.css"><script src="/assets/main.5e6f7a8b.js" defer></script>
  <meta property="og:title" content="${title}"><meta property="og:description" content="About it"><meta property="og:image" content="${HOST}/card.png"><meta property="og:url" content="${HOST}${path}">
  <script type="application/ld+json">{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem"}]}</script>${more}</head>
  <body><nav><a href="/docs/install">Install</a><a href="/docs/use">Use</a></nav><main><h1>${title}</h1><p>${TEXT}</p><h2 id="next">Next</h2><p>See <a href="/docs/use">how to use it</a>, or <a href="#next">the next part</a>.</p>${body}</main></body></html>`;
const list = '# Shelter\n\n> Plans of a team in one place.\n\n## Guides\n\n- [Install](https://docs.example.com/docs/install.md): On every system.\n- [Use](https://docs.example.com/docs/use.md): The first plan.\n';
const markdown = (title) => ({ type: 'text/markdown; charset=utf-8', body: `# ${title}\n\n> The list of all pages: ${HOST}/llms.txt\n\n${TEXT}` });
const both = (path, title) => (request, url) => (request.headers.accept?.startsWith('text/markdown') ? { ...markdown(title), headers: { Vary: 'Accept' } } : packed(page(path, title), undefined, { ETag: `"${title}"`, Vary: 'Accept', 'Cache-Control': 'public, max-age=0, must-revalidate' })(request, url));
const good = () => ({
  'docs.example.com': {
    '/docs/install': both('/docs/install', 'Install Shelter'), '/docs/use': both('/docs/use', 'Use Shelter'),
    '/docs/install.md': markdown('Install Shelter'), '/docs/use.md': markdown('Use Shelter'), '/llms.txt': { type: 'text/plain', body: list },
    '/assets/style.1a2b3c4d.css': packed('body { margin: 0; color: #111 }\n'.repeat(200), 'text/css', FOREVER), '/assets/main.5e6f7a8b.js': packed('console.log(1);\n'.repeat(300), 'text/javascript', FOREVER),
    '/robots.txt': { type: 'text/plain', body: `User-agent: *\nAllow: /\n\nSitemap: ${HOST}/sitemap.xml\n` },
    '/sitemap.xml': { type: 'application/xml', body: `<?xml version="1.0"?><urlset><url><loc>${HOST}/docs/install</loc><lastmod>2026-12-30</lastmod></url><url><loc>${HOST}/docs/use</loc></url></urlset>` },
    '/card.png': { type: 'image/png', body: 'x' }, '/skill.md': { type: 'text/markdown', body: '---\nname: shelter\n---\n' },
  },
});

/** Runs a test on a small internet and gives back the parts of its report by name. */
async function run(what, sites, address = HOST + '/docs/install', more = {}) {
  const net = await web(sites, more);
  const visit = new Visit(net.options);
  const parts = {};
  try {
    // http is sent on, as at most hosts.
    await what(visit, new URL(address), (event) => { if (event.id) parts[event.id] = event; });
  } finally { visit.close(); await net.close(); }
  const all = [...(parts.findings?.list ?? []), ...(parts['agent-findings']?.list ?? [])];
  return { parts, net, all, ids: all.filter((f) => f.level !== 'note').map((f) => f.id), of: (id) => all.find((f) => f.id === id) };
}

/** http leads to https, as it should. */
const sent = (sites) => Object.fromEntries(Object.entries(sites).map(([host, site]) => [host, (request, response, url) => {
  if (url.protocol === 'http:') { response.writeHead(308, { Location: url.href.replace('http:', 'https:') }); response.end(); return; }
  const found = typeof site === 'function' ? site : site[url.pathname + url.search] ?? site[url.pathname];
  const answer = typeof found === 'function' ? found(request, url) : found;
  if (!answer) { response.writeHead(404, { 'Content-Type': 'text/plain' }); response.end('Not here'); return; }
  const body = answer.body ?? '';
  response.writeHead(answer.status ?? 200, { 'Content-Type': answer.type ?? 'text/html; charset=utf-8', ...(answer.status === 304 ? {} : { 'Content-Length': Buffer.byteLength(body) }), ...answer.headers });
  response.end(request.method === 'HEAD' ? undefined : body);
}]));

test('speed: a good page has nothing to fix, and its numbers are right', async () => {
  const { parts, ids } = await run(speed, sent(good()));
  // The small server here speaks only HTTP/1.1, which counts from nine files on.
  assert.deepEqual(ids, []);
  const rows = Object.fromEntries(parts.made.rows.map((r) => [r.name, r]));
  assert.equal(rows.CSS.size, 32 * 200);
  assert.equal(rows.CSS.sent, zlib.gzipSync('body { margin: 0; color: #111 }\n'.repeat(200)).length);
  assert.equal(rows.JavaScript.files, 1);
  assert.equal(rows.HTML.size, page('/docs/install', 'Install Shelter').length);
  assert.ok(parts.good.list.some((t) => /not sent twice/.test(t)));
  assert.match(parts.phone.total, /^At least /);
});

test('speed: what is wrong is found, and the weightiest comes first', async () => {
  const css = '@import "/more.css"; @font-face { font-family: Own; src: url(/own.ttf) } body { font-family: Own }';
  const html = `<html><head><title>x</title><link rel=stylesheet href="/a.css"><link rel=stylesheet href="https://fonts.other.example.net/b.css"><script src="/big.js"></script><script src="/lost.js" defer></script></head><body><h1>Hi</h1><p>${TEXT}</p><img src="/shot.png" alt=""></body></html>`;
  const sites = { 'docs.example.com': {
    '/': { status: 302, headers: { Location: '/docs' } }, '/docs': { status: 301, headers: { Location: '/docs/' } }, '/docs/': { body: html },
    '/a.css': { type: 'text/css', body: css }, '/more.css': { type: 'text/css', body: 'p { color: red }'.repeat(3000) }, '/big.js': { type: 'text/javascript', body: 'let a = 1;\n'.repeat(50000) },
    '/own.ttf': { type: 'font/ttf', body: 'x'.repeat(3000) }, '/shot.png': { type: 'image/png', body: 'x'.repeat(400000) },
  }, 'fonts.other.example.net': { '/b.css': { type: 'text/css', body: 'i {}' } } };
  const { ids, of, parts } = await run(speed, sent(sites), HOST + '/');
  for (const id of ['redirects', 'packing', 'scripts-first', 'styles-elsewhere', 'styles-chain', 'scripts-size', 'fonts-kind', 'fonts-blank', 'pictures', 'pictures-size', 'page-again', 'lost', 'viewport']) assert.ok(ids.includes(id), `${id} is missing in ${ids}`);
  assert.equal(of('scripts-size').level, 'fix');
  assert.equal(of('lost').seen[0], '404  /lost.js');
  assert.equal(of('redirects').title, 'The address sends the reader on two times');
  const levels = parts.findings.list.map((f) => f.level);
  assert.deepEqual(levels, [...levels].sort((a, b) => ['fix', 'better', 'note'].indexOf(a) - ['fix', 'better', 'note'].indexOf(b)));
  for (const f of parts.findings.list) assert.ok(f.title && f.why && f.fix && !('rank' in f), f.id);
});

test('speed: a page that is empty without scripts, and one that only sends on', async () => {
  const sites = { 'docs.example.com': { '/': { body: '<meta http-equiv="refresh" content="0; url=/app">' }, '/app': { body: '<html><head><meta name=viewport content=x></head><body><div id=root></div><script src="/app.js"></script>' }, '/app.js': { type: 'text/javascript', body: 'x' } } };
  const { of, parts } = await run(speed, sent(sites), HOST + '/');
  assert.equal(parts.findings.list[0].id, 'empty');
  assert.equal(of('redirects').level, 'fix');
  assert.equal(parts.facts.address, HOST + '/app');
});

test('speed: the arithmetic for a slow phone', () => {
  const at = (extra = {}) => phone({ answer: { url: HOST + '/', sent: 10000, size: 10000, time: { wait: 50 } }, page: { headEnd: 1000 }, hops: [], files: [], speaks: { tls: '1.3' }, ...extra });
  // Three trips to reach the server, one for the answer, 50 ms of waiting and 5 kB at 200 kB a second.
  assert.deepEqual(at().rows.map((r) => r.ms), [450, 150 + 50 + 25]);
  assert.equal(at({ speaks: { tls: '1.2' } }).rows[0].ms, 600);
  assert.equal(at({ files: [{ kind: 'css', blocks: true, sent: 20000, url: HOST + '/a.css' }] }).rows[2].ms, 150 + 100);
  assert.equal(at({ files: [{ kind: 'css', blocks: true, sent: 20000, url: 'https://cdn.example.net/a.css' }] }).rows[2].ms, 600 + 100);
  assert.equal(at({ hops: [{ url: HOST + '/old', status: 301 }] }).total, 600 + 225);
});

test('seo: a good page has nothing to fix', async () => {
  const { ids, parts, net } = await run(seo, sent(good()));
  assert.deepEqual(ids, []);
  assert.equal(parts.card.image, HOST + '/card.png');
  assert.equal(parts.result.head, 'Install Shelter - Shelter');
  assert.deepEqual(parts.outline.list.map((h) => [h.level, h.text]), [[1, 'Install Shelter'], [2, 'Next']]);
  assert.ok(net.seen.length < 30, `${net.seen.length} requests`);
});

test('seo: what is wrong is found', async () => {
  const poor = (path) => `<html><head><title>Introduction</title><title>Two</title><meta name="description" content="All about Shelter, the plans of your team in one place."><meta name="robots" content="noindex, follow"><link rel="canonical" href="https://old.example.com/">
    <meta property="og:image" content="/card.png"><script type="application/ld+json">{"name": "a "quote""}</script></head><body><main><h2>One</h2><h4>Two</h4><p>${TEXT}</p><img src="a.png"><a href="/gone">here</a> <a href="/other">click here</a> <a href="/third">more</a> <a href="#lost">x</a></main>`;
  const site = (request, url) => (url.pathname === '/gone' ? null : { body: url.pathname === '/robots.txt' ? 'User-agent: ChatGPT-User\nDisallow: /' : poor(url.pathname), type: url.pathname === '/robots.txt' ? 'text/plain' : undefined });
  const all = new Proxy({}, { get: (_, path) => (typeof path === 'string' && path.startsWith('/') ? site : undefined) });
  const { ids, of } = await run(seo, sent({ 'docs.example.com': all, 'old.example.com': {} }));
  for (const id of ['title', 'titles', 'h1', 'steps', 'noindex', 'canonical', 'sitemap', 'soft404', 'alt', 'lang', 'link-text', 'og', 'og-image', 'data', 'icon', 'links', 'anchors', 'alike', 'alike-title', 'alike-canonical', 'list', 'markdown', 'doors']) assert.ok(ids.includes(id), `${id} is missing in ${ids}`);
  assert.equal(ids[0], 'noindex');
  assert.match(of('canonical').title, /nothing is there/);
  assert.equal(of('list').level, 'fix');
});

test('seo: a title that is too general, too short or too long', async () => {
  const about = async (title) => (await run(seo, sent({ 'docs.example.com': { '/docs/install': { body: page('/docs/install', 'x').replace(/<title>[^<]*/, '<title>' + title) } } }))).of('title');
  assert.equal((await about('Getting started')).level, 'fix');
  assert.match((await about('Shelter')).title, /only "Shelter"/);
  assert.match((await about('Install Shelter on every system that it runs on, and keep it up to date')).title, /cut off/);
  assert.equal(await about('Install the Shelter command line'), undefined);
});

test('seo: robots.txt keeps the check from links it does not want followed', async () => {
  const sites = good();
  sites['docs.example.com']['/robots.txt'].body = 'User-agent: BloodyDocsTools\nDisallow: /docs/use\n';
  const { net } = await run(seo, sent(sites));
  assert.ok(!net.seen.some((r) => new URL(r.url).pathname.startsWith('/docs/use')));
  assert.ok(net.seen.some((r) => new URL(r.url).pathname === '/docs/install'));
});

test('agents: a good site has nothing to fix, and a poor one learns what', async () => {
  const fine = await run(agents, sent(good()));
  assert.deepEqual(fine.ids, []);
  assert.equal(fine.parts.facts.list[1].value, 'yes');
  assert.equal(fine.parts.doors.rows.length, 11);
  const sites = good(), own = sites['docs.example.com'];
  own['/llms.txt'].body = '# Shelter\n' + '- [Install](https://docs.example.com/docs/instal): Every way.\n'.repeat(2000);
  own['/docs/install.md'] = { type: 'text/markdown', body: '# Install\n\nShort.' };
  own['/docs/install'] = (request) => (request.headers.accept?.startsWith('text/markdown') ? markdown('Install') : { body: page('/docs/install', 'Install') });
  const poor = await run(agents, sent(sites));
  assert.deepEqual(new Set(poor.ids), new Set(['list-links', 'list-size', 'markdown-part', 'vary', 'pointer']));
  assert.equal(poor.of('list-size').level, 'fix');
});

test('a page that cannot be tested says why', async () => {
  const answer = (status, headers = {}, body = 'x') => sent({ 'docs.example.com': { '/docs/install': { status, headers, body } } });
  for (const [sites, code] of [[answer(403), 'blocked'], [answer(429), 'blocked'], [answer(503, { 'Retry-After': '9' }), 'blocked'], [answer(401), 'login'], [answer(404), 'missing'], [answer(500), 'answer'], [answer(200, { 'Content-Type': 'application/pdf' }), 'kind']]) {
    for (const what of [speed, seo, agents]) await assert.rejects(run(what, sites), (error) => { assert.equal(error.code, code); return true; });
  }
});
