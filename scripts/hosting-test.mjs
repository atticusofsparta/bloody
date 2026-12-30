// Tests the rules and functions that `bloody hosting` writes for Vercel, Cloudflare Pages and Netlify,
// without those hosts: against the files of a built site, with stand-ins that find files and call
// functions as each host says it does.
//
//   cd site && bloody build
//   mkdir rules && for host in vercel cloudflare netlify; do
//     bloody hosting $host > rules/$host; bloody hosting $host --mcp > rules/$host-mcp; done
//   bloody hosting netlify-redirects > rules/netlify-redirects
//   node ../scripts/hosting-test.mjs out rules
//
// Other functions in the folder `api` of the built site, such as `api/check.mjs`, are asked too: whether the
// rules let a request through to them, and leave its answer alone.
//
// With the address of a `bloody serve` of the same folder after it, every function is asked some hundred
// questions and has to answer what that does, letter for letter.
//
// What a stand-in cannot show is whether the host does what it says. After publishing, ask the site itself.
// This also says how it does by the rules of agentdocsspec.com, with agent-score.mjs:
//
//   node scripts/hosting-test.mjs https://docs.example.com
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const [out, rules, serve] = process.argv.slice(2)
const live = /^https?:/.test(out ?? '')
if (!out || (!live && !rules)) {
  console.error('usage: node scripts/hosting-test.mjs <built folder> <folder of rules> [<address of a serve>] | <address of a site>')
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
async function vercel() {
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
  const run = (await loaded('vercel-mcp')).default
  const answered = async (request) => {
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
      const called = new URL(rewrite?.destination ?? at, url)
      if (called.pathname === '/api/mcp') {
        // The function sees the address that was asked for, and the query of the rule with it.
        if (called.search) url.search = `${called.search}&${url.search.slice(1)}`
        const answer = await run.fetch(copied(request, url))
        return new Response(answer.body, { status: answer.status, headers: [...headers, ...answer.headers] })
      }
      const own = /^\/api\/[^_./][^./]*$/.test(called.pathname) && fileAt(`${called.pathname}.mjs`)
      if (own) {
        const answer = await (await import(pathToFileURL(own))).default.fetch(copied(request, url))
        return new Response(answer.body, { status: answer.status, headers: [...headers, ...answer.headers] })
      }
      status = rewrite ? (rewrite.statusCode ?? 200) : 404
      file = fileAt(rewrite?.destination ?? '/404.html')
    }
    if (!headers.has('content-type')) headers.set('Content-Type', typeOf(file))
    return new Response(fs.readFileSync(file), { status, headers })
  }
  globalThis.fetch = (address, init) => answered(new Request(address, init))
  return answered
}

/** `request` for another address. */
const copied = (request, url) => new Request(url, { method: request.method, headers: request.headers, body: request.body, duplex: 'half' })

/** The files of a project on Cloudflare Pages, which has a page at its address with a slash. */
function pagesFiles(request) {
  const { pathname } = new URL(request.url)
  const type = (file) => ({ 'Content-Type': file.endsWith('.md') ? 'text/markdown; charset=utf-8' : typeOf(file) })
  const file = fileAt(pathname) ?? (pathname.endsWith('/') ? fileAt(`${pathname}index.html`) : undefined)
  if (file) return new Response(fs.readFileSync(file), { headers: type(file) })
  if (fileAt(`${pathname}/index.html`)) return new Response(null, { status: 308, headers: { Location: `${pathname}/` } })
  return new Response(fs.readFileSync(fileAt('/404.html')), { status: 404, headers: type('404.html') })
}

/** The module `name` among the rules. */
const loaded = (name) => import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(path.join(rules, name), 'utf8'))}`)

async function cloudflare() {
  const worker = (await loaded('cloudflare')).default
  return (request) => worker.fetch(request, { ASSETS: { fetch: async (r) => pagesFiles(new Request(r)) } })
}

async function netlify() {
  const { default: run, config } = await loaded('netlify')
  const lines = fs.readFileSync(path.join(rules, 'netlify-redirects'), 'utf8').split('\n').filter((line) => line.startsWith('/'))
  const moves = lines.map((line) => {
    const [from, to, status] = line.split(' ')
    assert(to && /^30[12]!$/.test(status), `netlify: ${line}`)
    return { from: from.replace(/(.)\/$/, '$1'), to, status: parseInt(status) }
  })
  const server = await loaded('netlify-mcp')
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
    if (server.config.path.includes(new URL(request.url).pathname)) return server.default(request, {})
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
  const ask = (at, accept, method = 'GET') => answer(new Request(origin + at, { method, headers: { accept } }))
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

/** Asks the function behind the tools of bloodydocs.com for what it refuses, which loads nothing. */
async function tryCheck(name, answer, origin) {
  const at = `${origin}/api/check`
  for (const accept of ['*/*', MARKDOWN]) {
    const plain = await answer(new Request(at, { headers: { accept } }))
    assert.equal(plain.status, 405, `${name}: /api/check without POST`)
    const body = JSON.stringify({ test: 'speed', url: 'http://169.254.169.254/' })
    const refused = await answer(new Request(at, { method: 'POST', headers: { accept, origin, host: new URL(origin).host, 'content-type': 'application/json' }, body }))
    assert.equal(refused.status, 400, `${name}: /api/check for a private address`)
    assert.match(refused.headers.get('content-type'), /^application\/json/, `${name}: /api/check`)
    assert.equal(refused.headers.get('link'), null, `${name}: /api/check has the header of a page`)
    assert.equal((await refused.json()).error.code, 'private', `${name}: /api/check for a private address`)
  }
  console.log(`hosting-test: ${name}: /api/check answers beside the MCP server`)
}

const HELLO = { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'hosting-test', version: '1' } }

/** Sends a message to the MCP server at `at`. */
const send = (answer, at, message, headers = {}) =>
  answer(new Request(at, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers }, body: typeof message === 'string' ? message : JSON.stringify(message) }))

/**
 * Looks for what programs look for, and follows every address that is named there. Answers what the site has.
 * `root` is what its addresses start with and the files in the built folder do not.
 */
async function tryAgents(name, host, origin, root = '') {
  /** What `host` answers in the end: some add a slash, and the top of a site may lead to a page. */
  const answer = async (request) => {
    const response = await host(request)
    return [301, 302, 307, 308].includes(response.status) ? answer(copied(request, new URL(response.headers.get('location'), request.url))) : response
  }
  const get = async (at, headers = {}) => answer(new Request(origin + at, { headers }))
  /** The same place on this copy of the site, for an address that names the published one. */
  const here = (address) => new URL(new URL(address, origin).pathname.slice(root.length), origin).href
  const has = []
  const file = async (at, type) => {
    const response = await get(at)
    if (response.status === 404) return undefined
    assert.equal(response.status, 200, `${name}: ${at}`)
    if (name !== 'netlify') {
      // There, a file `_headers` says these, which is the site's own.
      assert.equal(response.headers.get('access-control-allow-origin'), '*', `${name}: ${at} for programs in a page`)
      assert((response.headers.get('content-type') ?? '').startsWith(type), `${name}: ${at} is ${response.headers.get('content-type')}`)
    }
    has.push(at)
    return response.json()
  }

  const llms = await (await get('/llms.txt')).text()
  assert.match(llms, /^# .+\n/, `${name}: /llms.txt has no title`)
  const listed = [...llms.matchAll(/\]\((https?:[^)\s]+)\)/g)].map((m) => m[1])
  assert(listed.length > 0, `${name}: /llms.txt lists nothing`)
  for (const address of listed.filter((_, i) => !live || i % Math.ceil(listed.length / 12) === 0)) {
    assert.equal((await answer(new Request(here(address)))).status, 200, `${name}: ${address}, which /llms.txt lists`)
  }

  const catalog = await file('/.well-known/ai-catalog.json', 'application/ai-catalog+json')
  for (const entry of catalog?.entries ?? []) {
    assert.match(entry.identifier, /^urn:air:/, `${name}: ${entry.displayName} in ai-catalog.json`)
    assert.equal((await answer(new Request(here(entry.url)))).status, 200, `${name}: ${entry.url}, which ai-catalog.json names`)
  }
  const apis = await file('/.well-known/api-catalog', 'application/linkset+json')
  for (const api of apis?.linkset ?? []) {
    for (const link of [...api['service-desc'], ...api['service-doc']]) {
      const found = await answer(new Request(here(link.href)))
      assert.equal(found.status, 200, `${name}: ${link.href}, which api-catalog names`)
      if (link.type === 'application/json') assert((await found.json()).openapi, `${name}: ${link.href} is no OpenAPI`)
    }
  }
  const skills = await file('/.well-known/agent-skills/index.json', 'application/json')
  for (const skill of skills?.skills ?? []) {
    const found = await answer(new Request(here(skill.url)))
    assert.equal(found.status, 200, `${name}: the skill ${skill.name}`)
  }
  if (name !== 'netlify') {
    assert.match((await get('/')).headers.get('link') ?? '', /<\/llms\.txt>; rel="describedby"/, `${name}: / names no llms.txt in Link`)
    if (catalog) assert.match((await get('/')).headers.get('link') ?? '', /rel="ai-catalog"/, `${name}: / names no catalog in Link`)
  }

  const servers = await file('/.well-known/mcp.json', 'application/json')
  const [server] = Object.values(servers?.mcpServers ?? {})
  if (!server) {
    assert(!/MCP server at/.test(llms), `${name}: /llms.txt names an MCP server, and /.well-known/mcp.json does not`)
    return has
  }
  assert(llms.includes(server.url), `${name}: /llms.txt does not name ${server.url}`)
  const card = await file('/.well-known/mcp/server-card.json', 'application/mcp-server-card+json')
  assert.equal(card.remotes[0].url, server.url, `${name}: the server card`)
  assert.match(card.name, /^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/, `${name}: the name in the server card`)
  assert(card.description.length <= 100, `${name}: the server card says too much`)
  if (name !== 'netlify') assert.deepEqual(await (await answer(new Request(`${here(server.url)}/server-card`))).json(), card, `${name}: the card at the server's own address`)

  const mcp = here(server.url)
  const said = async (message, headers) => {
    const response = await send(answer, mcp, { jsonrpc: '2.0', id: 1, ...message }, headers)
    assert.equal(response.status, 200, `${name}: ${message.method}`)
    const body = await response.json()
    assert(body.result, `${name}: ${message.method}: ${JSON.stringify(body.error)}`)
    return body.result
  }
  assert.equal((await said({ method: 'initialize', params: HELLO })).protocolVersion, '2025-06-18')
  assert.equal((await send(answer, mcp, { jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202)
  const { tools } = await said({ method: 'tools/list' })
  assert.deepEqual(tools.map((tool) => tool.name), ['search_docs', 'get_doc', 'list_docs'])
  const call = async (tool, args) => {
    const { content, isError } = await said({ method: 'tools/call', params: { name: tool, arguments: args } })
    assert(!isError, `${name}: ${tool} ${JSON.stringify(args)}: ${content[0].text}`)
    return content[0].text
  }
  const first = /^- (\S+): (.+?)(?:\. |$)/m.exec(await call('list_docs', {}))
  const found = await call('search_docs', { query: first[2], limit: 3 })
  const [, address] = /^ {3}(https?:\S+)$/m.exec(found)
  assert((await call('get_doc', { path: address })).length > 20, `${name}: ${address}, which search_docs found`)
  assert.equal(await call('get_doc', { path: first[1] }), await (await get(`${first[1].slice(root.length)}.md`)).text(), `${name}: get_doc of ${first[1]}`)

  const words = await get(`/.well-known/search?q=${encodeURIComponent(first[2])}`)
  if (words.status !== 404) {
    assert.equal(words.status, 200, `${name}: /.well-known/search`)
    assert.match(words.headers.get('content-type'), /^text\/markdown/)
    assert.match(await words.text(), /^# Search results\n[^]*\nSource: https?:/)
    has.push('/.well-known/search')
  }
  const stranger = await answer(new Request(mcp, { headers: { origin: 'https://stranger.example' } }))
  assert.equal(stranger.status, 403, `${name}: a page of another site may ask`)
  has.push(new URL(mcp).pathname)
  return has
}

const VERSION = '2026-07-28'
const META = { 'io.modelcontextprotocol/protocolVersion': VERSION, 'io.modelcontextprotocol/clientInfo': { name: 't', version: '1' }, 'io.modelcontextprotocol/clientCapabilities': {} }

/** Asks `answer` and the `serve` at `base` the same, and compares what they say. */
async function compare(name, answer, base, record) {
  const real = compare.fetch
  let count = 0
  const others = []
  const same = async (what, path, init, headers = ['content-type', 'cache-control', 'allow', 'access-control-allow-origin', 'access-control-allow-methods', 'access-control-allow-headers']) => {
    const [mine, theirs] = [await answer(new Request(new URL(path, 'https://docs.test'), init)), await real(new URL(record.root + path, base), init)]
    const line = async (response) => [response.status, ...headers.map((header) => response.headers.get(header)), await response.text()]
    const [own, right] = [await line(mine), await line(theirs)]
    count += 1
    const at = own.findIndex((value, i) => value !== right[i])
    if (at < 0) return
    const from = Math.max([...`${own[at]}`].findIndex((c, i) => c !== `${right[at]}`[i]) - 60, 0)
    others.push(`${what.slice(0, 200)}\n    ${name}: ${`${own[at]}`.slice(from, from + 160)}\n    serve: ${`${right[at]}`.slice(from, from + 160)}`)
  }
  const mcp = record.mcp[0].slice(record.root.length)
  const search = record.search.slice(record.root.length)
  const post = (message, headers = {}) => ({ method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof message === 'string' ? message : JSON.stringify({ jsonrpc: '2.0', id: 1, ...message }) })
  const old = async (message, headers) => same(JSON.stringify(message), mcp, post(message, headers))
  const now = async (message, headers) => {
    const params = { ...message.params, _meta: META }
    return same(`${JSON.stringify(message)} of ${VERSION}`, mcp, post({ ...message, params }, { 'mcp-protocol-version': VERSION, 'mcp-method': message.method, ...(params.name ? { 'mcp-name': params.name } : {}), ...headers }))
  }

  // The protocol, and what is wrong with a message.
  for (const message of [
    { method: 'initialize', params: HELLO }, { method: 'initialize', params: { ...HELLO, protocolVersion: '2025-11-25' } }, { method: 'initialize', params: { ...HELLO, protocolVersion: '1999-01-01' } },
    { method: 'initialize', params: {} }, { method: 'initialize' }, { method: 'initialize', params: { protocolVersion: '2025-06-18' } }, { method: 'initialize', params: { protocolVersion: 3 } }, { method: 'initialize', params: [] },
    { method: 'ping' }, { method: 'ping', params: [] }, { id: 'a "b" ü', method: 'ping' }, { id: null, method: 'ping' }, { id: undefined, method: 'ping' }, { id: undefined, method: 'nope' }, { jsonrpc: '1.0', method: 'ping' }, { jsonrpc: undefined, method: 'ping' },
    { method: 'tools/list' }, { method: 'tools/list', params: {} }, { method: 'resources/list' }, { method: 'prompts/list' }, { method: 'server/discover' }, { method: 'nope' }, { method: 3 }, { result: {} },
    { method: 'tools/call' }, { method: 'tools/call', params: [] }, { method: 'tools/call', params: {} }, { method: 'tools/call', params: { name: 3 } }, { method: 'tools/call', params: { name: 'nope' } }, { method: 'tools/call', params: { name: 'search_docs', arguments: [] } }, { method: 'tools/call', params: { name: 'search_docs', arguments: 'x' } }, { method: 'tools/call', params: { name: 'list_docs', arguments: null } },
    '', 'x', '[]', '[{"jsonrpc":"2.0","id":1,"method":"ping"}]', '3', 'null', '{"jsonrpc":"2.0","id":1,"method":"ping"', '\ufeff{"jsonrpc":"2.0","id":1,"method":"ping"}',
  ]) await old(message)
  for (const message of ['server/discover', 'tools/list', 'ping', 'initialize', 'nope', 'resources/list', 'subscriptions/listen'].map((method) => ({ method }))) await now(message)
  await now({ method: 'tools/call', params: { name: 'list_docs' } })
  await now({ method: 'tools/call', params: { name: 'nope' } })
  await now({ method: 'tools/call', params: { name: 'nope' } }, { 'mcp-name': 'list_docs' })
  await now({ method: 'tools/call', params: { name: 'list_docs' } }, { 'mcp-name': `=?base64?${btoa('list_docs')}?=` })
  await now({ method: 'tools/list' }, { 'mcp-method': 'ping' })
  await now({ method: 'tools/list' }, { 'mcp-protocol-version': '2025-06-18' })
  for (const params of [{}, { _meta: { [Object.keys(META)[0]]: VERSION } }, { _meta: { ...META, [Object.keys(META)[1]]: undefined } }, { _meta: { ...META, [Object.keys(META)[2]]: 3 } }]) await old({ method: 'tools/list', params }, { 'mcp-protocol-version': VERSION, 'mcp-method': 'tools/list' })
  await old({ method: 'tools/list' }, { 'mcp-protocol-version': '2024-01-01' })
  await old({ method: 'tools/list' }, { 'mcp-protocol-version': '2025-03-26' })
  await old({ method: 'tools/list', params: { _meta: { ...META, [Object.keys(META)[0]]: '2030-01-01' } } }, { 'mcp-protocol-version': '2030-01-01', 'mcp-method': 'tools/list' })
  await same('a message as text', mcp, post({ method: 'ping' }, { 'content-type': 'text/plain' }))
  for (const method of ['GET', 'HEAD', 'OPTIONS', 'DELETE', 'PUT']) {
    for (const headers of [{}, { origin: 'http://localhost:3000' }, { origin: 'https://stranger.example' }, { accept: 'text/event-stream' }]) await same(`${method} with ${JSON.stringify(headers)}`, mcp, { method, headers })
  }

  // Questions: those of readers, and every title and heading of the site.
  const lines = fs.readFileSync(fileURLToPath(new URL('search-queries.txt', import.meta.url)), 'utf8').split('\n')
  const asked = lines.filter((line) => line.includes(' | ')).map((line) => line.split(' | ')[0])
  for (const text of record.texts.flat()) {
    for (const item of JSON.parse(fs.readFileSync(fileAt(text), 'utf8'))) asked.push(item[1])
  }
  asked.push('What is this for?', 'the', '?!', 'zebra xylophone', 'Größe ändern', '設定 言語', 'std.vec.push_all makeDir HTTPServer', 'a'.repeat(1999), `${'word '.repeat(200)}`, 'naïve 日本語テキスト café')
  const some = [...new Set(asked)].filter(Boolean)
  for (const [i, query] of some.entries()) {
    await old({ method: 'tools/call', params: { name: 'search_docs', arguments: { query, limit: 1 + (i % 21) } } })
    if (i % 5 === 0) await same(`search for ${query}`, `${search}?q=${encodeURIComponent(query)}&limit=${1 + (i % 7)}`)
    if (i % 5 === 1) await same(`search for ${query} as Markdown`, `/.well-known/search?q=${encodeURIComponent(query).replaceAll('%20', '+')}`)
  }
  for (const query of ['', '?q=', '?q=%20', `?q=${'x'.repeat(2001)}`, '?q=page&limit=0', '?q=page&limit=x', '?q=page&limit=99', '?q=page&language=xx', '?q=page&language=en-US', '?q=page&version=9', '?q=%ff%fe', '?limit=3&q=a%26b', '?q=%C3%A9t%C3%A9']) {
    await same(`${search}${query}`, search + query)
    await same(`/.well-known/search${query}`, `/.well-known/search${query}`)
  }
  for (const method of ['HEAD', 'OPTIONS']) {
    for (const origin of ['http://localhost:3000', 'https://stranger.example']) await same(`${method} from ${origin}`, `${search}?q=page`, { method, headers: { origin } })
  }

  // Pages, sections, and what is no page.
  const tool = (name, args) => old({ method: 'tools/call', params: { name, arguments: args } })
  for (const page of record.pages) {
    await tool('get_doc', { path: page.url })
    await tool('get_doc', { path: `${page.url}#not-there` })
  }
  for (const text of record.texts.flat().slice(0, 12)) {
    let url = ''
    for (const item of JSON.parse(fs.readFileSync(fileAt(text), 'utf8'))) {
      if (item.length === 4) url = item[0]
      else await tool('get_doc', { path: `${url}#${item[0] || item[1]}` })
    }
  }
  for (const { url } of record.moves) await tool('get_doc', { path: url })
  const [some_page] = record.pages.filter((page) => page.url.slice(record.docs.length).split('/').length > 2)
  const bare = some_page.url.slice(record.docs.length + 1)
  for (const path of [bare, `/${bare}/`, `${some_page.url}.md`, `${some_page.url}.mdx`, `${some_page.url}/index`, `${record.origin}${some_page.url}`, `https://other.example${some_page.url}?a=b`, `docs://${bare}`, '/', '/index', '', ' ', '/docs/nope', `${some_page.url}x`, `${bare.slice(0, -1)}`, '../../etc/passwd', '/docs/%2e%2e/x', '//x', 'a'.repeat(501), '/404', '/assets/docs-server', `${some_page.url.slice(0, some_page.url.lastIndexOf('/'))}`, '/docs/größe']) await tool('get_doc', { path })
  for (const args of [{}, { directory: some_page.url.slice(0, some_page.url.lastIndexOf('/')) }, { directory: bare.split('/')[0] }, { directory: `${record.origin}${record.docs}/` }, { directory: 'nope' }, { directory: '/' }, { language: 'xx' }, { language: 'EN' }, { version: 'x' }, { limit: 3 }, ...record.languages.map((language) => ({ language })), ...record.pages.map(({ version }) => ({ version }))]) await tool('list_docs', args)
  for (const args of [{}, { query: 3 }, { query: ' ' }, { query: 'x'.repeat(2001) }, { query: 'page', limit: '2' }, { query: 'page', limit: -1 }, { query: 'page', limit: 2.9 }, { query: 'page', limit: null }, { query: 'page', limit: 1e9 }, { query: 'page', language: 'xx' }, { query: 'page', language: 'en-GB', more: 1 }, ...record.pages.slice(0, 40).map((page) => ({ query: page.title, language: page.lang, version: page.version, limit: 9 }))]) await tool('search_docs', args)
  assert(others.length === 0, `${name}: ${others.length} of ${count} answers are not those of serve:\n  ${others.slice(0, 12).join('\n  ')}`)
  console.log(`hosting-test: ${name}: ${count} answers are those of serve`)
}
compare.fetch = globalThis.fetch

if (live) {
  const base = out.replace(/\/$/, '')
  const map = await (await fetch(`${base}/sitemap.xml`)).text()
  const all = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.slice(new URL(base).pathname.length - (new URL(base).pathname === '/' ? 1 : 0))).filter((at) => at.startsWith('/docs'))
  const some = all.filter((_, i) => i % Math.ceil(all.length / 8) === 0)
  const { score } = await import('./agent-score.mjs')
  await score(base)
  await tryHost('the site', (request) => fetch(request), base, ['/', ...some])
  console.log(`hosting-test: the site has ${(await tryAgents('the site', (request) => fetch(request), base)).join(', ')}`)
} else {
  const record = fileAt('/assets/docs-server.json') && JSON.parse(fs.readFileSync(fileAt('/assets/docs-server.json'), 'utf8'))
  const pages = ['/']
  for (const at of fs.readdirSync(out, { recursive: true })) {
    const address = `/${at.replaceAll('\\', '/')}`
    if (!address.endsWith('.md') || address.endsWith('/index.md') || address.startsWith('/assets/')) continue
    if (fileAt(address.replace(/\.md$/, '/index.html'))) pages.push(address.slice(0, -3))
  }
  assert(pages.length > 1, `${out} has no pages with Markdown`)
  for (const [name, make] of Object.entries({ vercel, cloudflare, netlify })) {
    const answer = await make()
    await tryHost(name, answer, 'https://docs.test', pages)
    await tryMoves(name, answer, 'https://docs.test')
    if (name === 'vercel' && fileAt('/api/check.mjs')) await tryCheck(name, answer, 'https://docs.test')
    console.log(`hosting-test: ${name}: has ${(await tryAgents(name, answer, 'https://docs.test', record?.root)).join(', ')}`)
    if (serve) await compare(name, answer, serve, record)
  }
}
