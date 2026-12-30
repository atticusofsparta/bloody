// The speed test: what a reader's browser has to load for a page, what stands in the way of its first
// paint, and what to change first. Nothing is run and nothing is drawn, so it knows only the files that the
// HTML and the stylesheets name.
import zlib from 'node:zlib';
import { nameOf, siteOf } from './address.mjs';
import { facesFor, readStyles } from './css.mjs';
import { words } from './html.mjs';
import { count, cut, each, kilo, loadPage, many, reportFindings, short, start, time } from './page.mjs';

/** The connection of a phone with a weak signal, the same numbers that Lighthouse takes for its test. */
export const PHONE = { trip: 150, rate: 200 };
const MOST_FILES = 48;

/** For how many seconds a browser keeps an answer without asking again. */
export function keptFor(headers) {
  const rule = headers['cache-control'] ?? '';
  if (/no-store|no-cache/i.test(rule)) return 0;
  const age = /(?:^|[\s,])max-age=(\d+)/i.exec(rule)?.[1];
  if (age !== undefined) return Number(age);
  const until = Date.parse(headers.expires ?? '');
  return Number.isNaN(until) ? 0 : Math.max(0, (until - (Date.parse(headers.date ?? '') || Date.now())) / 1000);
}

/** Whether a file's address changes with its content, so that it can be kept for good. */
export function dated(address) {
  const { pathname, search } = new URL(address);
  if (/\/_next\/static\//.test(pathname) || /[?&](v|h|hash|ver)=[\w.-]{4,}/i.test(search)) return true;
  const name = pathname.split('/').at(-1);
  if (/[._-][0-9a-f]{8,}\./i.test(name)) return /\d/.test(name);
  const part = /[._-]([\w-]{8,12})\.\w+$/.exec(name)?.[1] ?? '';
  return (/\d/.test(part) && /[a-z]/i.test(part)) || (/[a-z]/.test(part) && /[A-Z]/.test(part.slice(1)));
}

const paints = (media) => !media || !/^(print|not all|speech)\b/.test(media);

/** The picture that a wide window without a sharp screen takes from `srcset`. */
function picture(image, base) {
  const set = image.set.split(/,\s+/).map((part) => part.trim().split(/\s+/)).filter(([href]) => href && !href.startsWith('data:'));
  const place = (href) => { try { return new URL(href, base).href; } catch { return ''; } };
  const wide = set.filter(([, size]) => /^\d+w$/.test(size ?? '')).map(([href, size]) => [href, parseInt(size, 10)]).sort((a, b) => a[1] - b[1]);
  if (wide.length) return place((wide.find(([, w]) => w >= 1280) ?? wide.at(-1))[0]);
  const plain = set.find(([, size]) => !size || size === '1x');
  return plain ? place(plain[0]) : image.src;
}

/** The files of a page, each once, in the order in which they matter. */
function plan(page, base) {
  const list = [];
  const seen = new Set();
  const add = (kind, url, more = {}) => {
    if (!/^https?:/.test(url) || seen.has(url)) return;
    seen.add(url);
    list.push({ kind, url, ...more });
  };
  for (const l of page.links) if (l.rel.includes('stylesheet') && !l.rel.includes('alternate') && !l.off && paints(l.media)) add('css', l.href, { blocks: !l.late });
  for (const s of page.scripts) if (s.src && !s.old) add('js', s.src, { blocks: s.head && !s.later });
  for (const l of page.links) {
    if (l.rel.includes('modulepreload')) add('js', l.href);
    // A stylesheet that is loaded early and made one by a script later.
    if (l.rel.includes('preload') && paints(l.media)) add({ script: 'js', style: 'css', font: 'font', image: 'image' }[l.as] ?? 'other', l.href, { early: true });
  }
  const images = [];
  for (const image of page.images) if (!image.lazy) images.push(['image', picture(image, base)]);
  return { list, add, images };
}

/** Loads one file, or only its size where the bytes say nothing more. */
async function load(visit, file) {
  try {
    let answer;
    // The size of a drawing as sent is only known when it is packed, on the way.
    if ((file.kind === 'font' || file.kind === 'image' || file.kind === 'other') && !/\.svg(\?|$)/i.test(file.url)) {
      answer = await visit.get(file.url, { method: 'HEAD' });
      const length = Number(answer.headers['content-length']);
      if (answer.status < 400 && length > 0) answer = { ...answer, sent: length, size: length, encoding: answer.headers['content-encoding'] ?? '' };
      else answer = await visit.get(file.url, { limits: { fileWire: 3e6 } });
    } else {
      answer = await visit.get(file.url, { keep: 2.5e6, accept: file.kind === 'css' ? 'text/css,*/*;q=0.1' : '*/*' });
    }
    Object.assign(file, { status: answer.status, sent: answer.sent, size: answer.size, encoding: answer.encoding, cut: answer.cut, headers: answer.headers, to: answer.url, body: answer.body, missing: answer.status >= 400 });
  } catch (error) {
    if (visit.stopped.signal.aborted) throw error;
    Object.assign(file, { sent: 0, size: 0, headers: {}, failed: error.code ?? 'connect', missing: true });
  }
  return file;
}

const packed = (body) => zlib.gzipSync(body, { level: 6 }).length;
const NAMES = { html: 'HTML', css: 'CSS', js: 'JavaScript', font: 'Typefaces', image: 'Pictures', other: 'Other' };

export async function speed(visit, url, say) {
  say({ step: 'Loading the page' });
  const { answer, page, hops, host } = await loadPage(visit, url);
  const html = { kind: 'html', url: answer.url, sent: answer.sent, size: answer.size, encoding: answer.encoding, headers: answer.headers, body: answer.body };
  const text = words(page.text);
  const files = [html];
  const facts = (more = {}) => {
    const sum = (name) => files.reduce((n, f) => n + (f[name] ?? 0), 0);
    say({
      id: 'facts', kind: 'facts', address: answer.url,
      list: [
        { name: 'Answer', value: time(answer.time.wait), note: 'until the first byte' },
        { name: 'Sent', value: kilo(sum('sent')), note: `${kilo(sum('size'))} unpacked` },
        { name: 'Files', value: count(files.length), note: more.files ?? 'so far' },
        { name: 'JavaScript', value: kilo(files.filter((f) => f.kind === 'js').reduce((n, f) => n + f.sent, 0)), note: 'as sent' },
        { name: 'Text without scripts', value: count(text), note: text === 1 ? 'word' : 'words' },
      ],
    });
  };
  facts();

  const { list, add, images } = plan(page, page.base);
  const faces = [];
  const rules = [];
  let done = 0, shown = Date.now(), left = 0;
  const own = readStyles(page.inlineStyles, answer.url);
  faces.push(...own.faces);
  rules.push(...own.fonts, ...page.fontStyles.map((value) => ({ selector: '', name: 'font-family', value })));
  for (const next of own.imports) add('css', next, { blocks: true, deep: 1 });
  const loaded = async (part) => {
    const room = Math.max(0, MOST_FILES - done);
    left += Math.max(0, part.length - room);
    await each(part.slice(0, room), 6, async (file) => {
      await load(visit, file);
      if (file.failed === 'busy' || file.failed === 'budget') left++;
      else files.push(file);
      done++;
      say({ step: 'Loading its files', done, total: list.length });
      if (Date.now() - shown > 150) { shown = Date.now(); facts(); }
    });
  };
  const extra = Promise.all([visit.speaks(new URL(answer.url)), askAgain(visit, answer)]);
  extra.catch(() => {});
  // A stylesheet can name others, which name others.
  for (let deep = 0, from = 0; deep < 3 && from < list.length; deep++) {
    const part = list.slice(from);
    from = list.length;
    await loaded(part);
    for (const file of part) {
      if (file.kind !== 'css' || !file.body || file.missing) continue;
      const styles = readStyles(file.body.toString('utf8'), file.to);
      faces.push(...styles.faces);
      rules.push(...styles.fonts);
      for (const next of styles.imports) add('css', next, { blocks: file.blocks, deep: (file.deep ?? 0) + 1 });
    }
  }
  const before = list.length;
  for (const face of facesFor(faces, rules, page)) add('font', face.url);
  for (const [kind, address] of images) add(kind, address);
  await loaded(list.slice(before));
  say({ step: 'Putting the numbers together' });
  const [speaks, again] = await extra;
  facts({ files: left ? `${count(left)} more not loaded` : 'that the page names' });

  const good = reportFindings(say, judge({ answer, page, hops, host, files, html, faces, speaks, again, text, rules }));
  say({ id: 'made', kind: 'sizes', title: 'What the page is made of', rows: Object.entries(NAMES).map(([kind, name]) => {
    const some = files.filter((f) => f.kind === kind && !f.missing);
    return { name, files: some.length, sent: some.reduce((n, f) => n + f.sent, 0), size: some.reduce((n, f) => n + f.size, 0) };
  }).filter((r) => r.files), note: madeOf({ page, faces, files, left }) });
  const wait = phone({ answer, page, hops, files, speaks });
  say({ id: 'phone', kind: 'waits', title: 'Before a phone with a weak signal shows anything', total: `At least ${time(wait.total)}`, rows: wait.rows, note: `This is arithmetic and not a measurement: ${PHONE.trip} ms for each trip to the server and back, and ${kilo(PHONE.rate * 1000)} a second, which is what Lighthouse assumes for a slow phone. The time to draw the page comes on top.` });
  const large = files.filter((f) => f.sent > 0 && !f.missing).sort((a, b) => b.sent - a.sent).slice(0, 10);
  say({ id: 'large', kind: 'table', title: 'The largest files', columns: ['File', 'Kind', 'Sent', 'Unpacked', 'Kept for'], rows: large.map((f) => [short(f.url, host), NAMES[f.kind], kilo(f.sent), kilo(f.size), kept(f.headers)]) });
  const t = answer.time;
  say({ id: 'answer', kind: 'table', title: 'How the answer came', columns: ['Step', 'Time'], rows: [
    ...hops.map((h) => [`${h.status ? `Sent on (${h.status})` : 'Sent on by the page itself'} from ${short(h.url)}`, time(h.time)]),
    ['Finding the server by its name', time(t.dns)], ['Connecting', time(t.connect)], ...(t.tls ? [[`Making the connection safe${speaks.tls ? ` (TLS ${speaks.tls})` : ''}`, time(t.tls)]] : []),
    ['Waiting for the first byte', time(t.wait)], ['Receiving the HTML', time(t.load)],
    ...(again ? [['Asked a second time, on the same connection', `${time(again.wait)}, ${again.status === 304 ? 'not sent again' : 'sent again'}`]] : []),
  ], note: cacheNote(answer.headers) });
  say({ id: 'good', kind: 'good', title: 'What is fine', list: good.map((f) => f.title) });
}

/** Asks for the page a second time and says which version is known, as a browser does on the next visit. */
async function askAgain(visit, answer) {
  const { etag, 'last-modified': day } = answer.headers;
  try {
    const second = await visit.get(answer.url, { accept: 'text/html', follow: false, headers: { ...(etag && { 'If-None-Match': etag }), ...(day && { 'If-Modified-Since': day }) } });
    return { status: second.status, wait: second.time.wait, known: Boolean(etag || day) };
  } catch {
    return null;
  }
}

function kept(headers) {
  const seconds = keptFor(headers);
  if (!seconds) return 'no time';
  if (seconds > 31000000) return 'a year';
  const [n, name] = seconds >= 86400 ? [Math.round(seconds / 86400), 'day'] : seconds >= 3600 ? [Math.round(seconds / 3600), 'hour'] : seconds >= 60 ? [Math.round(seconds / 60), 'minute'] : [Math.round(seconds), 'second'];
  return `${count(n)} ${name}${n === 1 ? '' : 's'}`;
}

function cacheNote(headers) {
  const said = headers['x-vercel-cache'] ?? headers['cf-cache-status'] ?? headers['x-cache'] ?? headers['x-nf-request-id'] ?? '';
  if (/hit/i.test(said)) return 'The answer came from the memory of a server near the test (a CDN). Without that it takes longer.';
  if (/miss|expired|dynamic/i.test(said)) return 'The answer did not come from the memory of the CDN. The next reader in the same region may get it faster: run the test again to see.';
  return '';
}

function madeOf({ page, faces, files, left }) {
  const out = [];
  const later = page.images.filter((i) => i.lazy).length;
  if (later) out.push(`${start(many(later, 'more picture'))} ${later === 1 ? 'loads when the reader comes near it, and is' : 'load when the reader comes near them, and are'} not counted.`);
  if (faces.length) out.push('Which typefaces a browser takes depends on every element, so their number is an estimate from the stylesheets.');
  if (files.some((f) => /\/\/fonts\.gstatic\.com\//.test(f.url))) out.push('Google Fonts sends browsers other files than us, so their size is a rough one.');
  if (files.some((f) => f.kind === 'js')) out.push('Files that a script loads later, such as a search index, cannot be seen from here.');
  if (left) out.push(`We load ${MOST_FILES} files at most.`);
  return out.join(' ');
}

/** What has to arrive before the first paint, step by step, on a slow connection. */
export function phone({ answer, page, hops, files, speaks }) {
  const { trip, rate } = PHONE;
  const rows = [];
  const met = new Set();
  // Finding the server, connecting, and one or two trips to make it safe.
  const greet = (address) => {
    const { host, protocol } = new URL(address);
    if (met.has(protocol + host)) return 0;
    met.add(protocol + host);
    return protocol === 'https:' ? (speaks.tls && speaks.tls !== '1.3' ? 4 : 3) : 2;
  };
  for (const hop of hops) rows.push({ name: hop.status ? 'Being sent on' : 'A page that only sends on', ms: (greet(hop.url) + 1) * trip });
  rows.push({ name: 'Reaching the server', ms: greet(answer.url) * trip });
  const share = answer.size ? Math.min(1, (page.headEnd + 4000) / answer.size) : 1;
  rows.push({ name: 'The answer, and the start of the HTML', ms: trip + answer.time.wait + (answer.sent * share) / rate });
  const blocks = files.filter((f) => f.blocks && f.sent);
  for (const [kind, name] of [['css', 'Stylesheets'], ['js', 'Scripts that hold up the page']]) {
    const some = blocks.filter((f) => f.kind === kind);
    if (!some.length) continue;
    const deep = Math.max(...some.map((f) => f.deep ?? 0));
    const trips = Math.max(...some.map((f) => greet(f.url))) + deep;
    // Both kinds are asked for in the same moment, so the second one waits for no trip of its own.
    const first = kind === 'css' || !blocks.some((f) => f.kind === 'css');
    rows.push({ name: `${name} (${some.length})`, ms: (trips + (first ? 1 : 0)) * trip + some.reduce((n, f) => n + f.sent, 0) / rate });
  }
  const told = rows.filter((r) => r.ms > 0).map((r) => ({ name: r.name, ms: Math.round(r.ms), value: time(r.ms) }));
  return { rows: told, total: told.reduce((n, r) => n + r.ms, 0) };
}

/** Everything there is to say about a page. `rank` is about how many milliseconds a change saves on the slow
 *  connection above, so the list begins with what readers notice most. */
export function judge({ answer, page, hops, host, files, html, faces, speaks, again, text, rules }) {
  const { trip, rate } = PHONE;
  const out = [];
  const all = (kind) => files.filter((f) => f.kind === kind && !f.missing);
  const sum = (list, name = 'sent') => list.reduce((n, f) => n + f[name], 0);
  const names = (list) => list.slice(0, 5).map((f) => `${short(f.url, host)} (${kilo(f.sent)})`);
  const add = (finding) => out.push(finding);
  const css = all('css'), js = all('js'), fonts = all('font'), pictures = all('image');

  // The text itself
  const scripts = page.scripts.length > 0;
  if (text < 40 && scripts) {
    add({ id: 'empty', level: 'fix', rank: 20000, title: text ? `Without JavaScript the page has ${many(text, 'word')}` : 'Without JavaScript the page is empty',
      why: 'The text comes only when a script has run. Readers look at an empty page until then, and most coding agents and some search engines never see the text, since they run no scripts.',
      fix: 'Let the docs tool write the text into the HTML when it builds the site. It is called static generation, prerendering or server rendering, and most docs tools do it unless it was turned off. A page that shows its text only after a login or a choice needs a version without them.' });
  } else add({ id: 'text', level: 'good', title: `The text is in the HTML (${count(text)} words), so it is there before any script` });

  // The answer
  const wait = answer.time.wait;
  if (wait > 400) {
    add({ id: 'answer', level: wait > 800 ? 'fix' : 'better', rank: wait - 100, title: `The server takes ${time(wait)} to answer`,
      why: 'Nothing can begin before the first byte. The pages of docs are the same for everybody, so they can lie ready, and then an answer takes well under 200 ms.',
      fix: 'Publish the docs as static files, or let a CDN keep the finished pages. When it does already, this may have been the first request in a while: run the test again. It is measured from one place, and readers far from your server wait longer.' });
  } else add({ id: 'answer', level: 'good', title: `The server answers in ${time(wait)}` });
  if (hops.length) {
    const own = hops.some((h) => h.status === 0);
    const far = hops.reduce((n, h, i) => n + (new URL(h.url).host === new URL(hops[i + 1]?.url ?? answer.url).host && new URL(h.url).protocol === new URL(hops[i + 1]?.url ?? answer.url).protocol ? 1 : 4), 0);
    add({ id: 'redirects', level: hops.length > 1 || own ? 'fix' : 'better', rank: far * trip, title: hops.length > 1 ? `The address sends the reader on ${many(hops.length, 'time')}` : 'The address sends the reader on once',
      why: 'Each time costs at least one more trip to the server, and more when the next address is on another host. Links to the old address pay for it on every visit.',
      fix: own ? 'One of the steps is a page that sends the reader on by itself. Let the server do it with a redirect (301 or 308), and link to the last address right away.' : 'Link to the last address, in your menus, your README and your sitemap. When several redirects follow each other, let the first lead to the end.',
      seen: [...hops.map((h) => `${h.status || 'page'}  ${short(h.url)}`), `200  ${short(answer.url)}`] });
  } else add({ id: 'redirects', level: 'good', title: 'The address leads straight to the page' });

  // Compression
  const texts = files.filter((f) => ['html', 'css', 'js'].includes(f.kind) && f.sent > 1400 && !f.missing);
  // Others answer other programs differently, and nobody here could change it.
  const bare = texts.filter((f) => !f.encoding && f.body && siteOf(nameOf(new URL(f.url))) === siteOf(host));
  if (bare.length) {
    const spared = bare.reduce((n, f) => n + Math.max(0, f.sent * (1 - packed(f.body) / Math.max(1, f.body.length))), 0);
    if (spared > 2000) {
      add({ id: 'packing', level: spared > 20000 ? 'fix' : 'better', rank: spared / rate, title: `${start(many(bare.length, 'file'))} ${bare.length === 1 ? 'is' : 'are'} sent without compression, ${kilo(spared)} more than needed`,
        why: 'HTML, CSS and JavaScript shrink to about a third when the server packs them, and every browser can unpack them.',
        fix: 'Turn on gzip or Brotli in the server or the CDN for text/html, text/css and JavaScript. In nginx these are gzip on and gzip_types. Most hosts for static sites do it unless the file has an unusual type.', seen: names(bare) });
    }
  } else if (texts.length) {
    const old = texts.filter((f) => f.encoding === 'gzip' && f.body && (f.kind === 'html' || f.kind === 'css'));
    const spared = old.reduce((n, f) => n + Math.max(0, f.sent - f.sent * (zlib.brotliCompressSync(f.body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 7 } }).length / Math.max(1, packed(f.body)))), 0);
    if (spared > 8000) add({ id: 'packing', level: 'better', rank: spared / rate, title: `Brotli would make the HTML and CSS ${kilo(spared)} smaller than gzip does`, why: 'It packs text more tightly than gzip, and all browsers in use can read it.', fix: 'Turn it on in the CDN or the server, beside gzip for old programs.' });
    else add({ id: 'packing', level: 'good', title: 'HTML, CSS and JavaScript are compressed' });
  }

  // What holds up the first paint
  const holding = js.filter((f) => f.blocks);
  if (holding.length) {
    const strange = holding.some((f) => nameOf(new URL(f.url)) !== host);
    add({ id: 'scripts-first', level: 'fix', rank: sum(holding) / rate + trip * (strange ? 4 : 1), title: `${start(many(holding.length, 'script'))} in the head ${holding.length === 1 ? 'holds' : 'hold'} up the page`,
      why: 'A browser stops at a script without async or defer, loads it and runs it before it shows anything below.',
      fix: 'Put defer on each of them, or async on scripts that need nothing else, such as statistics. In a docs tool this is usually a setting beside the place where the script is named.', seen: names(holding) });
  } else add({ id: 'scripts-first', level: 'good', title: 'No script holds up the first paint' });
  const sheets = css.filter((f) => f.blocks);
  const strangers = sheets.filter((f) => nameOf(new URL(f.url)) !== host);
  const deep = sheets.filter((f) => f.deep);
  if (strangers.length) {
    add({ id: 'styles-elsewhere', level: 'better', rank: trip * 4, title: `${start(many(strangers.length, 'stylesheet'))} ${strangers.length === 1 ? 'comes' : 'come'} from another host`,
      why: 'The page stays empty until all stylesheets are there, and a new host costs three more trips before the first byte. When that host is down, the page stays empty for a long time.',
      fix: 'Serve the stylesheet from your own site. For Google Fonts, download the files and name them in your own CSS: many docs tools have a setting for it.', seen: names(strangers) });
  }
  if (deep.length) {
    add({ id: 'styles-chain', level: 'better', rank: trip * Math.max(...deep.map((f) => f.deep)), title: 'A stylesheet loads another one with @import',
      why: 'The browser learns of the second file only when it has read the first, so they arrive one after the other and the page waits for both.', fix: 'Name each stylesheet in the HTML with a link of its own, or let the build join them.', seen: names(deep) });
  }
  if (sum(sheets) > 50000) {
    add({ id: 'styles-size', level: 'better', rank: (sum(sheets) - 25000) / rate, title: `The page waits for ${kilo(sum(sheets))} of CSS`,
      why: 'Nothing is shown until all of it has arrived. Docs themes get by with about 10 to 40 kB, compressed.', fix: 'Look for a component library or an icon set that is included as a whole, and for styles of pages other than this one. The Coverage panel in the browser\'s developer tools shows which rules are used.', seen: names(sheets) });
  } else if (!strangers.length && !deep.length) add({ id: 'styles', level: 'good', title: sheets.length ? `The page waits for only ${kilo(sum(sheets))} of CSS` : 'The page waits for no stylesheet' });

  // How much there is
  const weight = sum(js);
  if (weight > 150000) {
    const strange = js.filter((f) => nameOf(new URL(f.url)) !== host);
    add({ id: 'scripts-size', level: weight > 400000 ? 'fix' : 'better', rank: (weight - 100000) / rate, title: `${kilo(weight)} of JavaScript for a page of text`,
      why: `Unpacked it is ${kilo(sum(js, 'size'))}, which a phone has to read and run before menus and search answer. It takes the connection away from the text too.`,
      fix: 'Load the search, diagrams, chat windows and playgrounds when a reader first uses them and not with every page. Ask of each script from elsewhere whether somebody still looks at what it collects. In frameworks with components, keep those without buttons on the server.',
      seen: [...names([...js].sort((a, b) => b.sent - a.sent)), ...(strange.length ? [`${kilo(sum(strange))} of it from other hosts`] : [])] });
  } else add({ id: 'scripts-size', level: 'good', title: js.length ? `Only ${kilo(weight)} of JavaScript` : 'No JavaScript files' });
  const inside = page.inlineScript;
  if (answer.sent > 60000 || answer.size > 500000) {
    const most = inside > answer.size * 0.35 ? 'data' : page.drawn > answer.size * 0.3 ? 'drawings' : page.navLinks > 250 ? 'menu' : '';
    add({ id: 'html-size', level: 'better', rank: (answer.sent - 25000) / rate, title: `The HTML alone is ${kilo(answer.sent)}, ${kilo(answer.size)} unpacked`,
      why: { data: `${kilo(inside)} of it are scripts inside the page, often the same text a second time for a framework that builds the page again in the browser.`, drawings: `${kilo(page.drawn)} of it are drawings (SVG) inside the page.`, menu: `The menus hold ${count(page.navLinks)} links, and every page sends all of them again.`, '': 'The first paint waits for the start of it, and links further down are not there until the rest has arrived.' }[most],
      fix: { data: 'Look for what is handed from the server to the browser: whole page trees and texts often go along by accident.', drawings: 'Use one file for icons that repeat, or let the page name a drawing instead of holding it.', menu: 'Send only the open part of the sidebar with each page, and load the rest when a folder is opened. Several docs tools have a setting for this.', '': 'Split the page when it covers more than one subject.' }[most] });
  } else add({ id: 'html-size', level: 'good', title: `The HTML is ${kilo(answer.sent)}` });
  if (fonts.length > 4 || sum(fonts) > 150000) {
    add({ id: 'fonts', level: 'better', rank: (sum(fonts) - 60000) / rate + 50, title: `${start(many(fonts.length, 'typeface file'))} with ${kilo(sum(fonts))}`,
      why: 'Text is shown in another typeface or not at all until they are there. Docs get by with two: one for text and one for code.', fix: 'Use variable typefaces, one file for all weights, cut down to the scripts you write in. Leave out weights that no heading uses.', seen: names(fonts) });
  } else if (fonts.length) add({ id: 'fonts', level: 'good', title: `${start(many(fonts.length, 'typeface file'))}, ${kilo(sum(fonts))}` });
  // Google Fonts sends WOFF2 to browsers, and older kinds to programs that it does not know.
  const heavy = fonts.filter((f) => !/fonts\.gstatic\.com\//.test(f.url) && !/\.woff2(\?|$)/i.test(f.url) && !/woff2/.test(f.headers['content-type'] ?? ''));
  if (heavy.length) add({ id: 'fonts-kind', level: 'better', rank: sum(heavy) * 0.3 / rate, title: `${start(many(heavy.length, 'typeface'))} ${heavy.length === 1 ? 'is' : 'are'} not in WOFF2`, why: 'WOFF2 is usually about a third smaller than WOFF and less than half of TTF, and all browsers read it.', fix: 'Convert the files, and name them in @font-face with format("woff2").', seen: names(heavy) });
  const used = facesFor(faces, rules, page);
  const blank = used.filter((f) => !f.display || /block|auto/.test(f.display));
  if (blank.length) add({ id: 'fonts-blank', level: 'better', rank: 260, title: 'Text can stay invisible while a typeface loads', why: 'Without another word in the CSS, browsers hide text for up to three seconds while they wait for its typeface.', fix: 'Write font-display: swap in each @font-face, or optional, which never moves the text again.', code: '@font-face {\n  font-family: "…";\n  src: url("….woff2") format("woff2");\n  font-display: swap;\n}', seen: [...new Set(blank.map((f) => cut(f.family, 60)))].slice(0, 5) });
  const big = pictures.filter((f) => f.sent > 150000);
  if (big.length) add({ id: 'pictures', level: sum(big) > 1e6 ? 'fix' : 'better', rank: sum(big) * 0.6 / rate, title: `${start(many(big.length, 'picture'))} with ${kilo(sum(big))} ${big.length === 1 ? 'loads' : 'load'} at once`, why: 'They compete with the text for the connection.', fix: 'Save screenshots as WebP or AVIF, no wider than twice the column they stand in, and put loading="lazy" on every picture below the first screen.', seen: names(big) });
  const loose = page.images.filter((i) => !i.sized && /^https?:/.test(i.src));
  if (loose.length) add({ id: 'pictures-size', level: 'better', rank: 120, title: `${start(many(loose.length, 'picture'))} ${loose.length === 1 ? 'does' : 'do'} not say how large ${loose.length === 1 ? 'it is' : 'they are'}`, why: 'The browser keeps no place for them, so the text jumps when they arrive, just as the reader has begun.', fix: 'Give each picture its width and height in the HTML. Some docs tools read them from the file when it lies beside the page. The styles of your site may keep the place in another way, which we cannot see.', seen: loose.slice(0, 5).map((i) => short(i.src, host)) });

  // The next visit, and the next page
  const stale = files.filter((f) => f.kind !== 'html' && !f.missing && f.headers && nameOf(new URL(f.url)) === host && dated(f.url) && keptFor(f.headers) < 2592000);
  if (stale.length) {
    add({ id: 'keeping', level: 'better', rank: 200 + sum(stale) / rate / 4, title: `${start(many(stale.length, 'file'))} could be kept by the browser and ${stale.length === 1 ? 'is' : 'are'} not`,
      why: 'Their names change whenever their content does, so an old copy can never be wrong. Now the browser asks for them again, on every page of the docs.',
      fix: 'Send this header for the folder with the built files. Leave the HTML out of it.', code: 'Cache-Control: public, max-age=31536000, immutable', seen: names(stale) });
  } else if (files.some((f) => f.kind !== 'html' && f.headers && dated(f.url))) add({ id: 'keeping', level: 'good', title: 'Files whose names change with their content are kept by the browser' });
  if (/no-store/i.test(answer.headers['cache-control'] ?? '')) {
    add({ id: 'page-store', level: 'better', rank: 180, title: 'The browser may not keep the page at all', why: 'With no-store it has to be loaded again even when the reader only goes back one step.', fix: 'For public docs send this instead: the browser keeps the page and asks whether it has changed.', code: 'Cache-Control: public, max-age=0, must-revalidate' });
  } else if (again && !again.known) {
    add({ id: 'page-again', level: 'better', rank: 150, title: 'The page is sent whole on every visit', why: 'The answer has neither an ETag nor a Last-Modified header, so a browser cannot ask whether its copy is still good.', fix: 'Turn on ETag or Last-Modified in the server. Hosts for static files usually have both.' });
  } else if (again?.known && again.status === 200) {
    add({ id: 'page-again', level: 'better', rank: 100, title: 'The page is sent again although it has not changed', why: 'It names its version, but the server ignores the question whether that version is still good.', fix: 'Look at what is between the server and the reader. A page with a random value in it, such as a nonce or a time, counts as new each time.' });
  } else if (again?.status === 304) add({ id: 'page-again', level: 'good', title: 'A page that has not changed is not sent twice' });
  if (speaks.http === '1.1' && files.filter((f) => nameOf(new URL(f.url)) === host).length > 8) {
    add({ id: 'http', level: 'better', rank: trip * Math.min(4, Math.floor(files.length / 6)), title: 'The server speaks only HTTP/1.1', why: 'A browser then loads at most six files at a time from it, and the others wait in line.', fix: 'Turn on HTTP/2 in the server or put a CDN before it. In nginx it is one word: http2 on.' });
  } else if (speaks.http === '2') add({ id: 'http', level: 'good', title: 'The server speaks HTTP/2, so files need not wait for each other' });
  const lost = files.filter((f) => f.missing);
  if (lost.length) add({ id: 'lost', level: 'fix', rank: 900, title: `${start(many(lost.length, 'file'))} of the page cannot be loaded`, why: 'The page asks for something that is not there. At best this costs a request, at worst a script or the look of the page is missing.', fix: 'Correct the address or take the reference out.', seen: lost.slice(0, 5).map((f) => `${f.status ?? 'no answer'}  ${short(f.url, host)}`) });
  if (!page.metas.some((m) => m.name === 'viewport')) add({ id: 'viewport', level: 'fix', rank: 3000, title: 'The page is not made for phones', why: 'Without a viewport a phone draws the page as wide as a desk screen and shrinks it, too small to read.', fix: 'Put this line in the head of every page.', code: '<meta name="viewport" content="width=device-width, initial-scale=1">' });
  return out;
}
