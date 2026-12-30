// Runs the thread of the page /tools/migrate in Node: a project in a zip goes in, and the new site comes out.
//
//   node scripts/migrate-test.mjs [FOLDER]
//
// Needs site/public/migrate/engine.wasm, which scripts/migrate.sh compiles, and Node 21 or newer. With a folder it
// moves that one and says how long each step took.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { deflateRawSync } from 'node:zlib'
import vm from 'node:vm'

const here = new URL('../site/public/migrate/', import.meta.url)
const waiting = new Map()
let next = 0
const world = {
  TextEncoder, TextDecoder, Blob, Response, CompressionStream, DecompressionStream, WebAssembly, URL, btoa, Promise, Map, Set, JSON, Uint8Array, Uint32Array, DataView, ArrayBuffer, Date, Math, String, Error, Object,
  fetch: async () => new Response(readFileSync(new URL('engine.wasm', here)), { headers: { 'content-type': 'application/wasm' } }),
  postMessage: (m) => { const w = waiting.get(m.id); waiting.delete(m.id); if (m.failed) w.bad(new Error(m.failed)); else w.good(m.answer) }
}
vm.runInNewContext(readFileSync(new URL('worker.js', here), 'utf8').replace('onmessage = ', 'globalThis.onmessage = '), world)
const ask = (job, more = {}) => new Promise((good, bad) => { const id = next++; waiting.set(id, { good, bad }); world.onmessage({ data: { id, job, ...more } }) })
let bad = 0
const say = (ok, what, more = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || !more ? '' : '\n' + more)) }

/** A zip of `files`, each a path and its text, packed or not. */
function zipped(files) {
  const parts = [], list = []
  let at = 0
  for (const [i, [path, text]] of files.entries()) {
    const name = Buffer.from(path), bytes = Buffer.from(text), body = i % 2 ? deflateRawSync(bytes) : bytes
    const head = Buffer.alloc(30), row = Buffer.alloc(46)
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(i % 2 ? 8 : 0, 8); head.writeUInt32LE(body.length, 18); head.writeUInt32LE(bytes.length, 22); head.writeUInt16LE(name.length, 26)
    row.writeUInt32LE(0x02014b50, 0); row.writeUInt16LE(i % 2 ? 8 : 0, 10); row.writeUInt32LE(body.length, 20); row.writeUInt32LE(bytes.length, 24); row.writeUInt16LE(name.length, 28); row.writeUInt32LE(at, 42)
    parts.push(head, name, body); list.push(row, name)
    at += 30 + name.length + body.length
  }
  const rows = Buffer.concat(list), end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(rows.length, 12); end.writeUInt32LE(at, 16)
  return new Blob([...parts, rows, end])
}

await ask('start', { url: 'engine.wasm' })
if (process.argv[2]) {
  const list = [], walk = (dir, path) => { for (const n of readdirSync(dir)) { const p = dir + '/' + n; if (n === 'node_modules' || n === '.git') continue; if (statSync(p).isDirectory()) walk(p, path + n + '/'); else list.push([path + n, new Blob([readFileSync(p)])]) } }
  walk(process.argv[2], '')
  const timed = async (what, job, more) => { const t = performance.now(), r = await ask(job, more); console.log(what, Math.round(performance.now() - t) + ' ms'); return r }
  const made = await timed('move', 'open', { list, tool: '' })
  console.log(made.name, made.pages, 'pages', made.left.length, 'left', made.lost.length, 'lost')
  const page = await timed('show', 'show', { url: '/' })
  console.log(page.url, page.html.length)
  const found = await timed('check', 'check')
  console.log(found.problems.length, 'problems')
  console.log((await timed('pack', 'pack')).size, 'bytes')
  process.exit(0)
}

const page = await ask('page', { name: 'a.mdx', text: "import Tabs from '@theme/Tabs'\n\n# Install\n\n:::tip Fast\nIt is.\n:::\n", tool: '' })
say(page.tool === 'docusaurus' && page.text.includes(':::tip[Fast]') && page.text.includes('title: Install'), 'a page is moved, and its tool is found', JSON.stringify(page))
const shown = await ask('show', { url: '/docs' })
say(shown.url === '/docs' && /<h1[^>]*>Install/.test(shown.html) && !/<link rel="stylesheet"|<script[^>]* src=|bloody-scroll/.test(shown.html.replace(/<script>[^]*?document\.write[^]*?<\/script>/, '')), 'it is shown as one document', shown.html.slice(0, 600))

// The examples that the page offers, each in the format of its tool
const examples = JSON.parse(readFileSync(new URL('../site/public/migrate/examples.json', import.meta.url), 'utf8'))
for (const [name, text] of Object.entries(examples)) {
  const one = await ask('page', { name: 'page.mdx', text, tool: '' }), wrong = (await ask('check')).problems
  say(one.tool === name && !one.left.length && !one.notes.length && !wrong.length, 'the example for ' + one.name + ' is moved whole', JSON.stringify([one.tool, one.left, one.notes, wrong]))
}

const PNG = 'not really a picture'
const project = [
  ['kit-main/mkdocs.yml', 'site_name: Kit\nnav:\n  - index.md\n  - Use: use.md\n'],
  ['kit-main/docs/index.md', '# Kit\n\n![Plan](img/plan.png) and [how](use.md).\n'],
  ['kit-main/docs/use.md', '# Use\n\n!!! note\n    Text\n\n--8<-- "LICENSE"\n'],
  ['kit-main/docs/old.adoc', '= Old\n\nNOTE: Go to xref:use.md[the new one].\n'],
  ['kit-main/docs/img/plan.png', PNG],
  ['kit-main/LICENSE', 'Free for all.\n'],
  ['kit-main/node_modules/x/README.md', '# X\n']
]
const made = await ask('open', { zip: zipped(project), tool: '' })
say(made.tool === 'mkdocs' && made.pages === 2 && made.title === 'Kit' && !made.left.length, 'a project in a zip is moved', JSON.stringify(made))
say((await ask('file', { path: 'content/use.md' })).includes('Free for all.'), 'a file that only a page names is read too', await ask('file', { path: 'content/use.md' }))
const pages = await ask('pages')
say(JSON.stringify(pages.map((p) => [p.url, p.title, p.file])) === '[["/","Kit","content/index.md"],["/old","Old","content/old.adoc"],["/use","Use","content/use.md"]]', 'its pages are listed', JSON.stringify(pages))
const first = await ask('show', { url: '/' })
say(first.html.includes('data:image/png;base64,' + btoa(PNG)), 'its pictures are in the page', first.html.slice(0, 300))
const old = await ask('show', { url: '/old' })
say(/<h1[^>]*>Old/.test(old.html) && old.html.includes('href="/use"') && (await ask('file', { path: 'content/old.adoc' })).startsWith('= Old'), 'a page in AsciiDoc is shown', old.html.slice(-1500))
const found = await ask('check')
say(!found.problems.length, 'its check finds nothing', JSON.stringify(found))
const zip = await ask('pack'), again = await ask('open', { zip, tool: 'markdown' })
say(again.pages >= 2 && (await ask('file', { path: 'content/docs/content/use.md' })) !== undefined, 'the zip that comes out can be read', JSON.stringify(again))
let why = ''
try { await ask('open', { zip: new Blob(['no zip']), tool: '' }) } catch (e) { why = e.message }
say(why === 'This is no zip file, or only a part of one.', 'what is no zip is refused', why)
process.exit(bad ? 1 : 0)
