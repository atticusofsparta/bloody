// Tests the connections of a running `dev` or `preview`:
//
//   node scripts/dev-test.mjs http://localhost:3000/docs
//
// With the file of the page, which it changes and puts back, also what an open page is told of an edit:
//
//   node scripts/dev-test.mjs http://localhost:3000/docs content/docs/index.md
import assert from 'node:assert/strict'
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'

const [url, file] = process.argv.slice(2)
if (!url) {
  console.error('usage: node scripts/dev-test.mjs <address of a page> [<its file>]')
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
// Some programs send the request and then end their half of the connection. With many of them at once, the
// server finds the request and its end together.
const ended = await Promise.all(Array.from({ length: 60 }, () => new Promise((r) => {
  let got = ''
  const c = net.connect({ port, host: hostname, allowHalfOpen: true }, () => c.end(`GET ${new URL(url).pathname} HTTP/1.1\r\nHost: x\r\n\r\n`))
  c.on('data', (d) => (got += d)).on('close', () => r(got)).on('error', () => r(got))
})))
const whole = ended.filter((got) => got.startsWith('HTTP/1.1 200 OK') && got.trimEnd().endsWith('</html>')).length
assert(whole === ended.length, `who sends nothing more is answered: ${whole} of ${ended.length}`)
assert((await raw('nonsense\r\n\r\n')).startsWith('HTTP/1.1 400'))
assert((await raw('GET /../../../../etc/passwd HTTP/1.1\r\n\r\n')).startsWith('HTTP/1.1 404'))
assert((await raw('GET /%2e%2e/%2e%2e/%2e%2e/etc/passwd HTTP/1.1\r\n\r\n')).startsWith('HTTP/1.1 404'))
idle.forEach((c) => c.destroy())
assert.equal((await fetch(url)).status, 200, 'it is still there')
console.log(`connections: all as they should be; 60 requests in ${took.toFixed(0)} ms beside 21 open connections`)

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/** Listens as an open page does. `next` answers what it is told, or nothing after `ms`. */
async function listen(rev) {
  const answer = await fetch(new URL(`/__bloody/events?rev=${rev}&page=${encodeURIComponent(new URL(url).pathname)}`, url))
  assert.equal(answer.headers.get('content-type'), 'text/event-stream')
  const reader = answer.body.getReader(), text = new TextDecoder(), told = []
  let left = '', heard = () => {}
  void (async () => {
    for (let part; !(part = await reader.read().catch(() => ({ done: true }))).done; ) {
      left += text.decode(part.value, { stream: true })
      for (let end; (end = left.indexOf('\n\n')) >= 0; left = left.slice(end + 2)) told.push({ ...JSON.parse(left.slice(6, end)), at: performance.now() })
      heard()
    }
  })()
  const next = async (ms = 3000) => {
    for (const end = performance.now() + ms; !told.length && performance.now() < end; ) await Promise.race([new Promise((r) => (heard = r)), wait(end - performance.now())])
    return told.shift()
  }
  return { next, close: () => reader.cancel() }
}

if (file) {
  const before = fs.readFileSync(file, 'utf8'), folder = path.dirname(file), other = path.join(folder, 'dev-test-folder')
  const rev = /rev = '([0-9a-f]{16})'/.exec(page)?.[1]
  assert(rev, 'a page has its number')
  const tab = await listen(rev), took = []
  try {
    assert.equal((await tab.next()).rev, undefined, 'a page that is up to date is told so')
    let n = 0
    const edited = (words) => `${before}\n\nThe test wrote this: ${words}, ${++n}.\n`
    const shows = async (how, save) => {
      const text = edited(how), from = performance.now()
      await save(text)
      const update = await tab.next()
      assert(update?.parts?.some((part) => part && part[1].includes(`${how}, ${n}.`)), `an edit shows: ${how}`)
      took.push(update.at - from)
      assert.equal(await tab.next(150), undefined, `it is told once: ${how}`)
    }
    for (let i = 0; i < 5; i++) await shows('written in place', (text) => fs.writeFileSync(file, text))
    await shows('written beside and moved', (text) => {
      fs.writeFileSync(`${file}.tmp`, text)
      fs.renameSync(`${file}.tmp`, file)
    })
    await shows('moved away and written', async (text) => {
      fs.renameSync(file, `${file}~`)
      await wait(5)
      fs.writeFileSync(file, text)
      fs.rmSync(`${file}~`)
    })
    fs.writeFileSync(file, fs.readFileSync(file))
    assert.equal(await tab.next(200), undefined, 'saving what is there already is not worth a word')
    fs.writeFileSync(file, '---\nfull: maybe\n---\n')
    assert.equal((await tab.next()).errors.length, 1, 'why the content does not load is told')
    await shows('mended', (text) => fs.writeFileSync(file, text))
    // A new page is in the sidebar, so the page has to load again
    fs.mkdirSync(path.join(other, 'inner'), { recursive: true })
    fs.writeFileSync(path.join(other, 'inner', 'new.md'), '# The test wrote this page\n')
    assert.equal((await tab.next())?.reload, true, 'a page in a new folder is found')
  } finally {
    tab.close()
    fs.rmSync(other, { recursive: true, force: true })
    fs.writeFileSync(file, before)
  }
  // The same page again has the same number, and one that nobody knows has to load again
  await wait(300)
  const again = await listen(rev), lost = await listen('0123456789abcdef')
  assert.equal((await again.next()).reload, undefined)
  assert.equal((await lost.next()).reload, true)
  // More tabs than a browser has connections for take turns
  const many = await Promise.all(Array.from({ length: 12 }, () => listen(rev)))
  assert.equal((await fetch(url)).status, 200)
  for (const one of [again, lost, ...many]) one.close()
  took.sort((a, b) => a - b)
  console.log(`edits: all shown; from the write until it is told in ${took[0].toFixed(1)} to ${took.at(-1).toFixed(1)} ms`)
  process.exit(0)
}
