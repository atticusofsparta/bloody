// Takes the pictures on /templates, of the sites that `scripts/templates.sh` made:
//
//     scripts/templates.sh /tmp/templates
//     CHROME=/usr/bin/google-chrome node scripts/template-pictures.mjs /tmp/templates
//
// It needs Node 22 and Chrome, which it runs without a window, and writes `site/public/templates/NAME-light.webp` and
// `NAME-dark.webp`.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const from = process.argv[2], chrome = process.env.CHROME || 'google-chrome'
if (!from) throw Error('say where the sites are')
const to = fileURLToPath(new URL('../site/public/templates/', import.meta.url))
// The page of each that shows best what it is for.
const PAGES = { library: '/docs/guides/showing', api: '/docs/api/create-link', handbook: '/', languages: '/de/docs' }
const KINDS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' }
const [WIDE, HIGH, DENSE] = [1280, 800, 1.5]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const serve = (folder) => new Promise((done) => {
  const server = createServer((ask, answer) => {
    const path = join(folder, decodeURIComponent(new URL(ask.url, 'http://x').pathname))
    const file = [path, path + '.html', join(path, 'index.html')].find((f) => existsSync(f) && statSync(f).isFile())
    answer.writeHead(file ? 200 : 404, { 'content-type': KINDS[extname(file || '')] || 'application/octet-stream' })
    answer.end(file ? readFileSync(file) : '')
  }).listen(0, '127.0.0.1', () => done(server))
})

const profile = mkdtempSync(join(tmpdir(), 'template-pictures-'))
const child = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--hide-scrollbars', '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore', windowsHide: true })
let ws
try {
  let port
  for (let i = 0; i < 100 && !port; i++) {
    await sleep(100)
    try { port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0] } catch {}
  }
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')
  ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((r) => (ws.onopen = r))
  const waiting = new Map()
  let id = 0, loaded = () => {}
  ws.onmessage = (m) => {
    const said = JSON.parse(m.data)
    if (said.id) { waiting.get(said.id)(said.result); waiting.delete(said.id) } else if (said.method === 'Page.loadEventFired') loaded()
  }
  const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: WIDE, height: HIGH, deviceScaleFactor: DENSE, mobile: false })
  mkdirSync(to, { recursive: true })
  for (const [name, url] of Object.entries(PAGES)) {
    const server = await serve(join(from, name, 'out')), there = `http://127.0.0.1:${server.address().port}${url}`
    if (!(await fetch(there)).ok) throw Error(`${name} has no page ${url}`)
    for (const scheme of ['light', 'dark']) {
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
      const done = new Promise((r) => (loaded = r))
      await send('Page.navigate', { url: there })
      await done
      await sleep(400)
      const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 82 })
      writeFileSync(join(to, `${name}-${scheme}.webp`), Buffer.from(data, 'base64'))
      console.log(`${name}-${scheme}.webp ${Math.round(data.length * 3 / 4 / 1024)} KB`)
    }
    server.close()
  }
  await Promise.race([send('Browser.close'), sleep(1500)])
} finally {
  ws?.close()
  await sleep(300)
  child.kill()
  await sleep(200)
  rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 })
}
