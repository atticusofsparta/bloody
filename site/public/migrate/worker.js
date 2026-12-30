// The thread behind /tools/migrate: `bloody migrate`, as WebAssembly. It reads the files that somebody opened,
// has them moved, and answers with the new site. Nothing here asks a server for anything but the engine.
// `site/migrate/engine.blood` is the other side of the calls.
'use strict'
let engine, handle
// The files of the project by their paths, each a Blob or a place in a zip, and how the last move went
let files = new Map(), done = null
const enc = new TextEncoder(), dec = new TextDecoder()

// The same as in packages/cli/migrate.blood: what is no source of docs, and what is read as text. Pages in AsciiDoc
// are only copied there, and are read here to be shown.
const SKIP = new Set('node_modules .git .hg .svn .next .nuxt .docusaurus .astro .source .turbo .vercel .netlify .cache .venv venv __pycache__ .idea .vscode .blood .bloody coverage __MACOSX'.split(' '))
const TEXT = new Set('md mdx mdoc markdown json yml yaml js jsx ts tsx mjs mts cjs cts css svg toml adoc asciidoc'.split(' '))
const MOST_TEXT = 2e6, MOST_FILES = 60000

// Calls. A text goes in as its place and length, and comes out with `mover_read`.
function put(text) {
  const bytes = typeof text === 'string' ? enc.encode(text) : text
  const at = engine.blood_alloc(Math.max(bytes.length, 1), 16) >>> 0
  if (!at) throw new Error('The browser has no memory left for this.')
  new Uint8Array(engine.memory.buffer, at, bytes.length).set(bytes)
  return [at, bytes.length]
}
function call(name, ...texts) {
  const args = texts.map(put)
  try { return engine[name](handle, ...args.flat()) } finally { for (const [at, n] of args) engine.blood_free(at, Math.max(n, 1)) }
}
function ask(name, ...texts) {
  const n = call(name, ...texts) >>> 0, at = engine.blood_alloc(Math.max(n, 1), 16) >>> 0
  engine.mover_read(handle, at, n)
  const text = dec.decode(new Uint8Array(engine.memory.buffer, at, n))
  engine.blood_free(at, Math.max(n, 1))
  return text
}

// A zip: the list at its end says where each file starts.
async function unzip(blob) {
  const tail = new DataView(await blob.slice(Math.max(0, blob.size - 65557)).arrayBuffer())
  let end = tail.byteLength - 22
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('This is no zip file, or only a part of one.')
  const size = tail.getUint32(end + 12, true), start = tail.getUint32(end + 16, true)
  if (start === 0xffffffff) throw new Error('This zip is larger than 4 GB. Open the folder instead.')
  const list = new DataView(await blob.slice(start, start + size).arrayBuffer()), out = new Map()
  for (let at = 0; at + 46 <= list.byteLength && list.getUint32(at, true) === 0x02014b50;) {
    const name = list.getUint16(at + 28, true), more = list.getUint16(at + 30, true) + list.getUint16(at + 32, true)
    const path = dec.decode(new Uint8Array(list.buffer, at + 46, name)).replace(/\\/g, '/')
    if (!path.endsWith('/')) out.set(path, { zip: blob, how: list.getUint16(at + 10, true), packed: list.getUint32(at + 20, true), size: list.getUint32(at + 24, true), from: list.getUint32(at + 42, true), locked: (list.getUint16(at + 8, true) & 1) === 1 })
    at += 46 + name + more
  }
  return out
}
async function bytesOf(file) {
  if (file instanceof Blob) return new Uint8Array(await file.arrayBuffer())
  if (file.locked) throw new Error('This zip has a password. Unpack it first.')
  const head = new DataView(await file.zip.slice(file.from, file.from + 30).arrayBuffer())
  const at = file.from + 30 + head.getUint16(26, true) + head.getUint16(28, true), packed = file.zip.slice(at, at + file.packed)
  if (file.how === 0) return new Uint8Array(await packed.arrayBuffer())
  if (file.how !== 8) throw new Error('This zip is packed in a way that browsers cannot read. Unpack it first.')
  const reader = packed.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []
  // No more than the list says, so that a small file cannot fill the memory
  for (let n = 0; ;) {
    const { value, done } = await reader.read()
    if (done) break
    n += value.length
    if (n > file.size) { reader.cancel(); throw new Error('This zip is damaged.') }
    parts.push(value)
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer())
}

/** The files that matter, without a folder that is around all of them. */
function chosen(all) {
  let paths = [...all.keys()].filter((p) => !p.split('/').some((part) => SKIP.has(part) || part === '..'))
  const first = paths.length ? paths[0].split('/')[0] + '/' : ''
  const shell = first.length > 1 && paths.every((p) => p.startsWith(first)) ? first.length : 0
  // What a tool has built is not what it was built from.
  const built = /^(?:[^/]+\/)?(?:build|dist|out|target)\//
  paths = paths.filter((p) => { const m = built.exec(p.slice(shell)); return !m || all.has(p.slice(0, shell) + m[0] + 'index.md') })
  if (paths.length > MOST_FILES) throw new Error('These are more than ' + MOST_FILES + ' files. Open only the folder with the docs.')
  return new Map(paths.sort().map((p) => [p.slice(shell), all.get(p)]))
}
const size = (file) => file.size
const isText = (path, file) => TEXT.has(path.slice(path.lastIndexOf('.') + 1).toLowerCase()) && !/package-lock\.json$|\.min\.(js|css)$|\.d\.ts$/.test(path) && size(file) <= MOST_TEXT

async function open(all) {
  files = chosen(all)
  engine.mover_clear(handle)
  for (const [path, file] of files) {
    if (isText(path, file)) call('mover_text', path, await bytesOf(file)); else call('mover_name', path)
  }
}
/** Moves what is open, and again while files are needed that only a page names. */
async function move(tool) {
  for (let round = 0; ; round++) {
    done = JSON.parse(ask('mover_move', tool))
    const wants = done.wants.filter((p) => files.has(p) && size(files.get(p)) <= MOST_TEXT)
    if (!wants.length || round > 7) break
    for (const path of wants) call('mover_text', path, await bytesOf(files.get(path)))
  }
  delete done.wants
  return done
}

// A page of the new site as one document: with its styles, its script and its pictures in it, because it is
// shown in a frame that has no address and may ask for nothing.
let look = null
const KINDS = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', svg: 'image/svg+xml', ico: 'image/x-icon', bmp: 'image/bmp' }
function base64(bytes) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768))
  return btoa(s)
}
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
// Runs in the frame. A click on a link inside the site asks this page for that one, others open in a tab.
const FRAME = `(function () {
  var from = FROM, up = window.parent;
  addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented) return;
    var href = a.getAttribute('href');
    if (href.charAt(0) === '#') {
      e.preventDefault();
      var to = document.getElementById(decodeURIComponent(href.slice(1)));
      if (to) { to.scrollIntoView(); to.focus({ preventScroll: true }); }
      return;
    }
    if (/^[a-z]+:|^\\/\\//i.test(href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; return; }
    e.preventDefault();
    up.postMessage({ mover: 'go', url: new URL(href, 'http://x' + from).pathname, hash: new URL(href, 'http://x' + from).hash }, '*');
  });
  addEventListener('scroll', function () { up.postMessage({ mover: 'at', y: scrollY }, '*'); }, { passive: true });
  addEventListener('load', function () {
    var to = HASH && document.getElementById(HASH);
    if (to) to.scrollIntoView({ behavior: 'instant' }); else if (Y) scrollTo({ top: Y, behavior: 'instant' });
  });
})()`
const QUIET = '.bd-search-open,.bd-split,.bd-theme,.bd-feedback{display:none!important}'
const ALONE = ':root:root:root{--bd-top:0px;--bd-gap:0px;--bd-bar:0px;--bd-sidebar:0px}.bd-topbar,.bd-sidebar,.bd-edge,.bd-strip,.bd-side-toggle,.bd-pager,.bd-shell::before,.bd-shell::after,.bd-panel::before{display:none!important}.bd-shell .bd-panel{margin:0;border-radius:0}'

async function show({ url, dark, hash = '', y = 0, alone }) {
  let html = ask('mover_show', url), from = url
  for (let i = 0; i < 5 && html.startsWith('=> '); i++) html = ask('mover_show', from = html.slice(3))
  const css = /<link rel="stylesheet" href="([^"]*\/assets\/bloody\.css[^"]*)"[^>]*>/.exec(html), js = /<script id="bd-end" src="([^"]*)"[^>]*><\/script>/.exec(html)
  if (css && js) {
    look ??= { css: ask('mover_show', css[1].split('?')[0]), js: ask('mover_show', js[1].split('?')[0]) }
    html = html.replace(css[0], () => '<style>' + look.css + QUIET + (alone ? ALONE : '') + '</style><script>document.documentElement.dataset.theme="' + (dark ? 'dark' : 'light') + '"</script>').replace(js[0], '')
    // What reloads an open page belongs to a server.
    html = html.replace(/<script>\(function \(\) \{\s*'use strict';\s*var doc = document, root = doc\.documentElement, rev = [^]*?<\/script>/, '')
    const set = FRAME.replace('FROM', () => JSON.stringify(from)).replace(/HASH/g, () => JSON.stringify(decodeURIComponent(hash.slice(1)))).replace(/\bY\b/g, () => String(Math.max(0, +y || 0)))
    html = html.replace('</body>', () => '<script>' + set.replace(/</g, '\\u003c') + '</script><script>' + look.js.replace(/<\/script/g, '<\\/script') + '</script></body>')
  }
  const seen = new Map()
  for (const [, src] of html.matchAll(/<img[^>]*? src="([^"]+)"/g)) {
    if (seen.has(src) || /^(?:[a-z]+:|\/\/)/i.test(src)) continue
    seen.set(src, '')
    const path = new URL(unescape(src), 'http://x' + from).pathname, said = ask('mover_show', path), kind = KINDS[path.slice(path.lastIndexOf('.') + 1).toLowerCase()]
    if (!kind) continue
    let bytes = null
    if (said.startsWith('copied: ')) { const file = files.get(said.slice(8)); if (file && size(file) < 4e6) bytes = await bytesOf(file) } else if (kind === KINDS.svg && said.includes('<svg')) bytes = enc.encode(said)
    if (bytes) seen.set(src, 'data:' + kind + ';base64,' + base64(bytes))
  }
  html = html.replace(/(<img[^>]*? src=")([^"]+)"/g, (all, head, src) => seen.get(src) ? head + seen.get(src) + '"' : all)
  return { url: from, html }
}

// The new site as a zip
let table = null
function crc(bytes) {
  if (!table) { table = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0 } }
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i++) c = table[(c ^ bytes[i]) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
async function pack() {
  const parts = [], list = [], now = new Date()
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), day = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()
  let at = 0
  const add = async (path, bytes) => {
    const name = enc.encode(path), sum = crc(bytes)
    let body = bytes, how = 0
    if (/\.(?:md|json|svg|css|js|txt|html|ya?ml|adoc|asciidoc)$/.test(path)) {
      const small = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
      if (small.length < bytes.length) { body = small; how = 8 }
    }
    const head = new DataView(new ArrayBuffer(30)), row = new DataView(new ArrayBuffer(46))
    head.setUint32(0, 0x04034b50, true); row.setUint32(0, 0x02014b50, true); row.setUint16(4, 20, true)
    for (const [view, o] of [[head, 4], [row, 6]]) {
      view.setUint16(o, 20, true); view.setUint16(o + 2, 0x0800, true); view.setUint16(o + 4, how, true); view.setUint16(o + 6, time, true); view.setUint16(o + 8, day, true)
      view.setUint32(o + 10, sum, true); view.setUint32(o + 14, body.length, true); view.setUint32(o + 18, bytes.length, true); view.setUint16(o + 22, name.length, true)
    }
    row.setUint32(42, at, true)
    parts.push(head.buffer, name, body); list.push(row.buffer, name)
    at += 30 + name.length + body.length
  }
  for (const path of done.files) await add(path, enc.encode(ask('mover_file', path)))
  for (const [from, to] of done.copies) if (files.has(from)) await add(to, await bytesOf(files.get(from)))
  const listed = new Blob(list), end = new DataView(new ArrayBuffer(22)), count = done.files.length + done.copies.filter(([from]) => files.has(from)).length
  if (count > 65535 || at + listed.size > 0xffffffff) throw new Error('The new site is too large for a zip made here. Use `bloody migrate` for it.')
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, count, true); end.setUint16(10, count, true); end.setUint32(12, listed.size, true); end.setUint32(16, at, true)
  return new Blob([...parts, listed, end.buffer], { type: 'application/zip' })
}

const jobs = {
  async start({ url }) {
    const got = await fetch(url)
    if (!got.ok) throw new Error('The engine could not be loaded.')
    const wasm = got.headers.get('content-type') === 'application/wasm' ? WebAssembly.instantiateStreaming(got, {}) : WebAssembly.instantiate(await got.arrayBuffer(), {})
    engine = (await wasm).instance.exports
    handle = engine.mover_open()
  },
  page({ name, text, tool }) { look = null; return JSON.parse(ask('mover_page', name, text, tool)) },
  async open({ zip, list, tool }) {
    look = null
    await open(zip ? await unzip(zip) : new Map(list))
    if (!files.size) throw new Error('There are no files in it.')
    return move(tool)
  },
  move({ tool }) { look = null; return move(tool) },
  show,
  pages() { return JSON.parse(ask('mover_pages')) },
  file({ path }) { return ask('mover_file', path) },
  check() { return JSON.parse(ask('mover_check')) },
  pack
}
// One after the other: each needs the engine for itself.
let queue = Promise.resolve()
onmessage = ({ data }) => {
  queue = queue.then(async () => {
    try { postMessage({ id: data.id, answer: await jobs[data.job](data) }) } catch (e) {
      postMessage({ id: data.id, failed: e instanceof WebAssembly.RuntimeError ? 'The engine stopped at this. Please open an issue with the page that did it.' : String((e && e.message) || e) })
    }
  })
}
