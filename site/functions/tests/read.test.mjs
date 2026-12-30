import assert from 'node:assert/strict';
import test from 'node:test';
import { facesFor, readStyles } from '../api/_check/css.mjs';
import { decode, readPage, textOf, words } from '../api/_check/html.mjs';
import { mayRead, readRobots } from '../api/_check/robots.mjs';
import { twinsOf } from '../api/_check/agents.mjs';
import { cut, kilo } from '../api/_check/page.mjs';
import { dated, keptFor } from '../api/_check/speed.mjs';

const read = (html) => readPage(html, 'https://docs.example.com/guide/');

test('reads what a check needs from a page', () => {
  const page = read(`<!doctype html><html lang="en"><head><title>Install &amp; run</title><meta name=description content='One  two'>
    <link rel="stylesheet" href="/a.css"><script src="a.js"></script><script src="b.js" defer></script><script type="application/ld+json">{"@type":"X"}</script></head>
    <body><nav><a href="/x">Menu</a></nav><main><h1 id="top">Install <a href="#top">#</a></h1><p>Two&nbsp;words, <code>a &lt; b</code>.<script>var no = "text";</script><!-- not this <h2>x</h2> --></p>
    <img src="p.png" alt="A plan"><img src="q.png" loading=lazy width=1 height=1><template><p>hidden</p></template><noscript>no</noscript><svg><title>no</title><text>no</text></svg></main></body></html>`);
  assert.deepEqual(page.titles, ['Install & run']);
  assert.equal(page.metas[0].content, 'One two');
  assert.equal(page.lang, 'en');
  assert.deepEqual(page.headings, [{ level: 1, text: 'Install', id: 'top' }]);
  assert.equal(page.main, 'Install # Two words, a < b. A plan');
  assert.deepEqual(page.scripts.map((s) => [s.src, s.head, s.later]), [['https://docs.example.com/guide/a.js', true, false], ['https://docs.example.com/guide/b.js', true, true], ['', false, false]]);
  assert.deepEqual(page.images.map((i) => [i.alt, i.lazy, i.sized]), [[true, false, false], [false, true, true]]);
  assert.deepEqual(page.anchors.map((a) => [a.to, a.main]), [['https://docs.example.com/x', false], ['https://docs.example.com/guide/#top', true]]);
  assert.equal(page.data.length, 1);
  assert.equal(page.navLinks, 1);
  assert.ok(page.classes.size === 0 && page.tags.has('code') && page.doctype);
});

test('bad HTML is read as far as it goes', () => {
  for (const html of ['', '<', '</', '<!--', '<!', '<a', '<a href', '<a href=', '<a href="', '<script', '<script>', '<title>x', '<p>a<p>b', '<<<>>>', '<a =">x', '\u0000<b>\ud800', '</p></p></main>', '<svg><svg></svg><h1>x']) assert.ok(read(html));
  assert.equal(read('<p>a < b and c</p>').text, 'a < b and c');
  assert.deepEqual(read('<a href="1" href="2">x').anchors.map((a) => a.href), ['1']);
  assert.equal(read('<base href="https://x.example.org/y/"><a href="z">x</a>').anchors[0].to, 'https://x.example.org/y/z');
  assert.equal(decode('&#x26;&#38;&amp;&nope;&#0;&#xD800;&#1114112;'), '&&&&nope;&#0;&#xD800;&#1114112;');
  assert.equal(words('Zwei Wörter 日本語です'), 5);
  assert.equal(textOf(Buffer.from([0xe9]), 'text/html; charset=iso-8859-1'), 'é');
  assert.equal(textOf(Buffer.from('é'), 'text/html; charset=nonsense'), 'é');
});

test('text made to be slow is read as fast as other text', () => {
  const n = 300000;
  const mean = ['<'.repeat(n), '<a '.repeat(n), '<!--'.repeat(n), '<script>'.repeat(n), '<title>'.repeat(n), '&'.repeat(n), '&#'.repeat(n), ' '.repeat(n * 3), '<p a="'.repeat(n), '<svg>'.repeat(n), '<h1>'.repeat(n), '<a href=x>'.repeat(n), '</'.repeat(n), '<a class="' + 'x '.repeat(n) + '">'];
  for (const html of mean) {
    const from = performance.now();
    read(html);
    assert.ok(performance.now() - from < 2500, `${html.slice(0, 12)} took ${Math.round(performance.now() - from)} ms`);
  }
  const styles = ['/*'.repeat(n), '@import '.repeat(n), '@import ' + ' '.repeat(n), '@font-face{'.repeat(n / 3), '{'.repeat(n), 'a{font-family:'.repeat(n / 3), '"'.repeat(n), "'\\".repeat(n), '('.repeat(n), '@font-face{src:' + 'url('.repeat(20000), 'a{font:' + 'var('.repeat(n) + ';}', '--a:'.repeat(n),
    '{'.repeat(n) + '--a:b;'.repeat(n), ('('.repeat(2900) + '{font:x}').repeat(900), (','.repeat(2900) + '{font:x}').repeat(900), '--a:var(--a);'.repeat(6) + 'p{font:var(--a)}'.repeat(5000), `@font-face{font-family:x;src:url(a);unicode-range:${'U+0-1,'.repeat(3000)}}`.repeat(100) + 'p{font:x}'.repeat(9000)];
  const page = read('<p class="a b">x</p>');
  for (const css of styles) {
    const from = performance.now();
    const { faces, fonts } = readStyles(css, 'https://docs.example.com/a.css');
    facesFor(faces, fonts, page);
    assert.ok(performance.now() - from < 2500, `${css.slice(0, 16)} took ${Math.round(performance.now() - from)} ms`);
  }
  for (const html of [`<img srcset="${', '.repeat(n)}">`, `<meta http-equiv=refresh content="${'url '.repeat(n)}">`]) read(html);
  const from = performance.now();
  mayRead(readRobots(`User-agent: *\nDisallow: /${'*a'.repeat(900)}$`), 'x', '/' + 'a'.repeat(1900) + 'b');
  readRobots('User-agent:'.repeat(n));
  assert.ok(performance.now() - from < 500);
});

test('finds the typefaces that a page needs', () => {
  const css = `/* @import "no.css"; */ @import url("more.css"); @import 'print.css' print; @import "two.css" screen;
    @font-face { font-family: "Text"; src: url(t.woff2) format("woff2"), url(t.ttf); font-weight: 100 900; font-display: swap; unicode-range: U+0-FF; }
    @font-face { font-family: Text; src: url(cyrillic.woff2); font-weight: 100 900; unicode-range: U+400-4FF }
    @font-face { font-family: Text; font-style: italic; src: url(i.woff2) }
    @font-face { font-family: 'Code'; src: url(c.woff) }
    @font-face { font-family: Math; src: url(math.woff2) } @font-face { font-family: Icons; src: url(data:font/woff2;base64,AAAA) }
    @font-face { font-family: Farsi; src: url(fa.woff2) } @font-face { font-family: Second; src: url(second.woff2) }
    :root { --sans: "Text", Second, sans-serif } [lang]:where(:lang(fa)) { --sans: Farsi } body { font: 16px/1.5 var(--sans) } .katex .x, .none { font-family: Math } @media (min-width: 1px) { pre, .code { font-family: Code, monospace } }`;
  const { imports, faces, fonts } = readStyles(css, 'https://docs.example.com/s/a.css');
  assert.deepEqual(imports, ['https://docs.example.com/s/more.css', 'https://docs.example.com/s/two.css']);
  assert.equal(faces.length, 7);
  const names = (html) => facesFor(faces, fonts, read(html)).map((f) => f.url.split('/').at(-1)).sort();
  assert.deepEqual(names('<html lang=en><body><p>Hello'), ['t.woff2']);
  assert.deepEqual(names('<html lang=en><body><p>Привет</p><pre>x</pre>'), ['c.woff', 'cyrillic.woff2', 't.woff2']);
  assert.deepEqual(names('<html lang=fa><body><p>x'), ['fa.woff2']);
  assert.deepEqual(names('<html><body><p class="katex"><b class="x">x</b>'), ['math.woff2', 't.woff2']);
});

test('robots.txt as the standard has it', () => {
  const robots = readRobots('\ufeff# hello\nUser-agent: a\nUser-Agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /private\nAllow: /private/open$\nDisallow: /*.pdf$\nDisallow:\nSitemap: https://x.example.com/s.xml\n');
  assert.deepEqual(robots.sitemaps, ['https://x.example.com/s.xml']);
  const may = (agent, path) => mayRead(robots, agent, path).allowed;
  assert.deepEqual([may('gptbot', '/x'), may('Other', '/x'), may('Other', '/private/x'), may('Other', '/private/open'), may('Other', '/private/open/x'), may('Other', '/a/b.pdf'), may('Other', '/a/b.pdf?x')], [false, true, false, true, false, false, true]);
  assert.equal(mayRead(readRobots(''), 'x', '/').allowed, true);
  assert.equal(mayRead(readRobots('User-agent: *\nDisallow: /\nAllow: /'), 'x', '/').allowed, true);
});

test('where the Markdown of a page may lie', () => {
  const at = (address, html = '') => twinsOf(new URL(address), readPage(html, address));
  assert.deepEqual(at('https://x.org/'), ['https://x.org/index.md', 'https://x.org/index.html.md']);
  assert.deepEqual(at('https://x.org/docs/a/'), ['https://x.org/docs/a.md', 'https://x.org/docs/a/index.md']);
  assert.deepEqual(at('https://x.org/a.html'), ['https://x.org/a.md', 'https://x.org/a.html.md']);
  assert.equal(at('https://x.org/a', '<link rel="alternate" type="text/markdown" href="/md/a.txt">')[0], 'https://x.org/md/a.txt');
});

test('files that can be kept, and for how long they are', () => {
  for (const name of ['/_next/static/chunks/main.js', '/a.js?v=1f8674df', '/assets/index-BqB55_P8.js', '/main.04ac622d50.js', '/style.DBaMudVZ.css']) assert.equal(dated('https://x.org' + name), true, name);
  for (const name of ['/main.js', '/bootstrap-carousel.js', '/fonts/GeistMono.woff2', '/jquery-3.7.1.min.js', '/assets/documentation.css', '/a/deadbeef/x.js']) assert.equal(dated('https://x.org' + name), false, name);
  assert.equal(keptFor({ 'cache-control': 'public, max-age=60, s-maxage=99' }), 60);
  assert.equal(keptFor({ 'cache-control': 's-maxage=99' }), 0);
  assert.equal(keptFor({ 'cache-control': 'max-age=60, no-cache' }), 0);
  assert.equal(keptFor({ date: 'Wed, 30 Dec 2026 00:00:00 GMT', expires: 'Wed, 30 Dec 2026 01:00:00 GMT' }), 3600);
});

test('somebody else\'s text is short and has no signs that turn it around', () => {
  assert.equal(cut('a\u202eb\nc\u0000', 10), 'a b c');
  assert.equal(cut('x'.repeat(500)).length, 300);
  assert.deepEqual([999, 1000, 9950, 12345, 1234567].map(kilo), ['999 B', '1 kB', '9.9 kB', '12 kB', '1.2 MB']);
});
