// Tests the connections of a running `dev` or `preview`:
//
//   node scripts/dev-test.mjs http://localhost:3000/docs
import assert from 'node:assert/strict'
import net from 'node:net'

const url = process.argv[2]
if (!url) {
  console.error('usage: node scripts/dev-test.mjs <address of a page>')
  process.exit(2)
}
const { hostname, port } = new URL(url)
const page = await fetch(url).then((r) => (assert.equal(r.status, 200), r.text()))
assert(page.includes('</html>'))

// Browsers open connections before they need them, and phones on a poor network are slow.
const idle = Array.from({ length: 20 }, () => net.connect(port, hostname).on('error', () => {}))
const slow = net.connect(port, hostname)
slow.write('GET ')
await new Promise((r) => setTimeout(r, 200))
const from = performance.now()
const all = await Promise.all(Array.from({ length: 60 }, () => fetch(url).then((r) => r.text())))
assert(all.every((text) => text === page), 'every request gets the whole page')
const took = performance.now() - from
assert(took < 3000, `60 requests took ${took} ms beside idle connections`)

const answer = new Promise((r) => {
  let text = ''
  slow.on('data', (d) => (text += d)).on('end', () => r(text))
})
slow.write(`${new URL(url).pathname} HTTP/1.1\r\nHost: x\r\n\r\n`)
assert((await answer).startsWith('HTTP/1.1 200 OK'), 'a request that comes in pieces is answered')

const head = await fetch(url, { method: 'HEAD' })
assert.equal(head.status, 200)
assert.equal(Number(head.headers.get('content-length')), Buffer.byteLength(page))
assert.equal((await fetch(url, { method: 'POST' })).status, 405)
const raw = (text) =>
  new Promise((r) => {
    let got = ''
    const c = net.connect(port, hostname, () => c.write(text))
    c.on('data', (d) => (got += d)).on('close', () => r(got)).on('error', () => {})
  })
assert((await raw('nonsense\r\n\r\n')).startsWith('HTTP/1.1 400'))
assert((await raw('GET /../../../../etc/passwd HTTP/1.1\r\n\r\n')).startsWith('HTTP/1.1 404'))
assert((await raw('GET /%2e%2e/%2e%2e/%2e%2e/etc/passwd HTTP/1.1\r\n\r\n')).startsWith('HTTP/1.1 404'))
idle.forEach((c) => c.destroy())
assert.equal((await fetch(url)).status, 200, 'it is still there')
console.log(`connections: all as they should be; 60 requests in ${took.toFixed(0)} ms beside 21 open connections`)
