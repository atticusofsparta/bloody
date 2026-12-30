// Tests the rules that `bloody hosting` writes for Vercel, Cloudflare Pages and Netlify, without those
// hosts: against the files of a built site, with stand-ins that find files as each host says it does.
//
//   cd site && bloody build
//   mkdir rules && for host in vercel cloudflare netlify netlify-redirects; do bloody hosting $host > rules/$host; done
//   node ../scripts/hosting-test.mjs out rules
//
// What a stand-in cannot show is whether the host does what it says. After publishing, ask the site itself:
//
//   node scripts/hosting-test.mjs https://docs.example.com
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const [out, rules] = process.argv.slice(2)
const live = /^https?:/.test(out ?? '')
if (!out || (!live && !rules)) {
  console.error('usage: node scripts/hosting-test.mjs <built folder> <folder of rules> | <address of a site>')
  process.exit(2)
}
const TYPES = { html: 'text/html; charset=utf-8', md: 'application/octet-stream', txt: 'text/plain', json: 'application/json', js: 'text/javascript' }

/** The file of the built site at `pathname`, or nothing. */
function fileAt(pathname) {
  const at = path.join(out, pathname.includes('%') && !/%[0-9A-F]{2}/i.test(pathname) ? 'none' : decodeURIComponent(pathname))
  return fs.existsSync(at) && fs.statSync(at).isFile() ? at : undefined
}
const typeOf = (file) => TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream'

/** Vercel, as its routing-utils put a vercel.json together: the slash at the end, `routes`, `headers`, the files, `rewrites`. */
function vercel() {
  const settings = JSON.parse(fs.readFileSync(path.join(rules, 'vercel'), 'utf8'))
  const pattern = (source) => {
    assert(!/:\w/.test(source.replace(/\(\?:/g, '')), `${source} has a named part, which this test does not know`)
    return new RegExp(`^${source}(?:/)?$`)
  }
  const holds = (rule, request, url) =>
    (rule.has ?? []).every(({ type, key, value }) => {
      const given = type === 'header' ? request.headers.get(key) : url.searchParams.get(key)
      return given !== null && (value === undefined || new RegExp(`^${value}$`).test(given))
    })
  return async (request) => {
    const url = new URL(request.url)
    if (settings.trailingSlash === false && /^\/.*\/$/.test(url.pathname)) {
      return new Response(null, { status: 308, headers: { Location: url.pathname.replace(/\/$/, '') } })
    }
    const headers = new Headers()
    let at = url.pathname
    let ended = false
    for (const route of settings.routes ?? []) {
      assert(!route.handle && !route.continue, 'this test does not know such a route')
      const found = new RegExp(route.src, 'i').exec(at)
      if (!found || !holds(route, request, url)) continue
      if (route.status) {
        const to = new URL(route.headers.Location.replace(/\$(\d)/g, (_, n) => found[n] ?? ''), url)
        return new Response(null, { status: route.status, headers: { Location: to.href } })
      }
      for (const [name, value] of Object.entries(route.headers ?? {})) headers.set(name, value)
      at = route.dest.replace(/\$(\d)/g, (_, n) => found[n] ?? '')
      ended = true
      break
    }
    if (!ended) {
      for (const rule of settings.headers ?? []) {
        const found = pattern(rule.source).exec(at)
        if (!found || !holds(rule, request, url)) continue
        for (const { key, value } of rule.headers) headers.set(key, value.replace(/\$(\d)/g, (_, n) => found[n] ?? ''))
      }
    }
    let status = 200
    let file = fileAt(at) ?? fileAt(`${at}/index.html`)
    if (!file) {
      const rewrite = (settings.rewrites ?? []).find((r) => pattern(r.source).test(at) && holds(r, request, url))
      status = rewrite?.statusCode ?? 404
      file = fileAt(rewrite?.destination ?? '/404.html')
    }
    if (!headers.has('content-type')) headers.set('Content-Type', typeOf(file))
    return new Response(fs.readFileSync(file), { status, headers })
  }
}

/** The files of a project on Cloudflare Pages, which has a page at its address with a slash. */
function pagesFiles(request) {
  const { pathname } = new URL(request.url)
  const type = (file) => ({ 'Content-Type': file.endsWith('.md') ? 'text/markdown; charset=utf-8' : typeOf(file) })
  const file = fileAt(pathname) ?? (pathname.endsWith('/') ? fileAt(`${pathname}index.html`) : undefined)
  if (file) return new Response(fs.readFileSync(file), { headers: type(file) })
  if (fileAt(`${pathname}/index.html`)) return new Response(null, { status: 308, headers: { Location: `${pathname}/` } })
  return new Response(fs.readFileSync(fileAt('/404.html')), { status: 404, headers: type('404.html') })
}

const loaded = (name) => import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(path.join(rules, name), 'utf8'))}`)

async function cloudflare() {
  const worker = (await loaded('cloudflare')).default
  return (request) => worker.fetch(request, { ASSETS: { fetch: async (r) => pagesFiles(r) } })
}

async function netlify() {
  const { default: run, config } = await loaded('netlify')
  const lines = fs.readFileSync(path.join(rules, 'netlify-redirects'), 'utf8').split('\n').filter((line) => line.startsWith('/'))
  const moves = lines.map((line) => {
    const [from, to, status] = line.split(' ')
    assert(to && /^30[12]!$/.test(status), `netlify: ${line}`)
    return { from: from.replace(/(.)\/$/, '$1'), to, status: parseInt(status) }
  })
  const plain = (request) => {
    const { pathname } = new URL(request.url)
    const asked = pathname.replace(/(.)\/$/, '$1')
    for (const { from, to, status } of moves) {
      const under = from.endsWith('/*') && asked.startsWith(from.slice(0, -1))
      if (asked !== from && !under) continue
      const target = to.replace(':splat', asked.slice(from.length - 1))
      return new Response(null, { status, headers: { Location: new URL(target, request.url).href } })
    }
    const file = fileAt(pathname) ?? fileAt(`${pathname}/index.html`)
    return new Response(fs.readFileSync(file ?? fileAt('/404.html')), { status: file ? 200 : 404, headers: { 'Content-Type': typeOf(file ?? 'x.html') } })
  }
  const answer = async (request) => {
    const asked = config.method.includes(request.method) && new RegExp(config.header.accept).test(request.headers.get('accept') ?? '')
    return (asked && (await run(request, {}))) || plain(request)
  }
  globalThis.fetch = (address, init) => answer(new Request(address, init))
  return answer
}

const MARKDOWN = 'text/markdown, text/html, */*'
const BROWSER = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'

/** Asks for the addresses that matter, and says what is wrong. */
async function tryHost(name, answer, origin, pages) {
  const ask = (at, accept, method = 'GET') => answer(new Request(new URL(at, origin), { method, headers: { accept } }))
  const isMarkdown = async (response, at) => {
    const text = await response.text()
    assert.match(response.headers.get('content-type') ?? '', /^text\/markdown/, `${name}: ${at} is ${response.headers.get('content-type')}`)
    assert(!/<html|<!doctype/i.test(text.slice(0, 400)), `${name}: ${at} is HTML`)
    return text
  }
  for (const at of pages) {
    const markdown = await ask(at, MARKDOWN)
    assert.equal(markdown.status, 200, `${name}: ${at} for Markdown`)
    assert.match(markdown.headers.get('vary') ?? '', /accept(?!-)/i, `${name}: ${at} for Markdown does not say that it depends on Accept`)
    const text = await isMarkdown(markdown, at)
    if (!live) assert.equal(text, fs.readFileSync(fileAt(at === '/' ? '/index.md' : `${at}.md`), 'utf8'), `${name}: ${at}`)
    const html = await ask(at, BROWSER)
    if (![302, 307, 308].includes(html.status)) {
      assert.equal(html.status, 200, `${name}: ${at} for a browser`)
      assert.match(html.headers.get('content-type'), /^text\/html/, `${name}: ${at} for a browser`)
    }
  }
  for (const [at, accept] of [['/docs/not-there.md', '*/*'], ['/docs/not-there.md', MARKDOWN], ['/docs/a/b/not-there.md', BROWSER]]) {
    const lost = await ask(at, accept)
    assert.equal(lost.status, 404, `${name}: ${at}`)
    if (name === 'netlify') continue // It has the page for people there.
    const text = await isMarkdown(lost, at)
    assert(text.length < 2000 && text.includes('/llms.txt'), `${name}: ${at} does not lead on`)
  }
  const lost = await ask('/docs/not-there', MARKDOWN)
  assert.equal(lost.status, 404, `${name}: a page that is not there`)
  const llms = await ask('/llms.txt', MARKDOWN)
  assert(llms.status === 200 && /^text\/plain/.test(llms.headers.get('content-type')), `${name}: /llms.txt`)
  console.log(`hosting-test: ${name}: ${pages.length} pages as Markdown and as HTML, and what is not there`)
}

/** Asks for the addresses that lead elsewhere, which the build noted, and for the files that say something to search engines. */
async function tryMoves(name, answer, origin) {
  const { moves, quiet } = JSON.parse(fs.readFileSync(path.join(out, '.bloody-addresses.json'), 'utf8'))
  const ask = (at) => answer(new Request(new URL(at, origin), { headers: { accept: BROWSER } }))
  for (const { from, under, to, status } of moves) {
    for (const [asked, target] of under ? [[from, to.replace('*', '').replace(/(.)\/$/, '$1')], [`${from}/some/where`, to.replace('*', 'some/where')]] : [[from, to], [`${from}/`.replace('//', '/'), to]]) {
      let got = await ask(asked)
      // Vercel takes the slash at the end away first.
      if (got.headers.get('location') === from) got = await ask(from)
      const good = name === 'netlify' ? { 308: 301, 307: 302 }[status] : status
      assert.equal(got.status, good, `${name}: ${asked}`)
      assert.equal(new URL(got.headers.get('location')).href, new URL(target, origin).href, `${name}: ${asked}`)
    }
  }
  if (name !== 'netlify') assert.equal((await ask('/docs/%')).status, 404, `${name}: an address that is no text`)
  if (name === 'vercel') {
    for (const { path: at, rules: said } of quiet) {
      if (at) assert.equal((await ask(at)).headers.get('x-robots-tag'), said, `${name}: ${at}`)
    }
  }
  console.log(`hosting-test: ${name}: ${moves.length} addresses that lead elsewhere`)
}

if (live) {
  const base = out.replace(/\/$/, '')
  const map = await (await fetch(`${base}/sitemap.xml`)).text()
  const all = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).filter((at) => at.startsWith('/docs'))
  const some = all.filter((_, i) => i % Math.ceil(all.length / 8) === 0)
  await tryHost('the site', (request) => fetch(request), base, ['/', ...some])
} else {
  const pages = ['/']
  for (const at of fs.readdirSync(out, { recursive: true })) {
    const address = `/${at.replaceAll('\\', '/')}`
    if (!/^\/docs.*\.md$/.test(address) || address.endsWith('/index.md')) continue
    if (fileAt(address.replace(/\.md$/, '/index.html'))) pages.push(address.slice(0, -3))
  }
  assert(pages.length > 1, `${out} has no pages with Markdown`)
  for (const [name, answer] of [['vercel', vercel()], ['cloudflare', await cloudflare()], ['netlify', await netlify()]]) {
    await tryHost(name, answer, 'https://docs.test', pages)
    await tryMoves(name, answer, 'https://docs.test')
  }
}
