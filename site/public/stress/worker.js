// One thread of the stress test: Bloody's engine, as WebAssembly. It makes sections and renders them, some to be
// shown and all of them to be counted. `stress/page.blood` is the other side of it.
'use strict'
let engine, handle, place = 0, room = 0, counts = 0
const now = () => performance.timeOrigin + performance.now()

/** Memory in the engine for `bytes`, used again for the next section. */
function at(bytes) {
  if (bytes > room) {
    if (room) engine.blood_free(place, room)
    room = bytes * 2
    place = engine.blood_alloc(room, 16) >>> 0
    if (!place) throw new Error('The engine has no memory left.')
  }
  return place
}

/** Makes section `number` and renders it. */
function render(number) {
  const text = engine.stress_text(handle, 1n, BigInt(number)), from = performance.now()
  const html = engine.stress_render(handle)
  return { text, html, ms: performance.now() - from }
}

onmessage = async ({ data }) => {
  try {
    if (data.module) {
      engine = (await WebAssembly.instantiate(data.module, {})).exports
      handle = engine.stress_open()
      counts = engine.blood_alloc(24, 16) >>> 0
      return
    }
    const began = now()
    if (data.show !== undefined) {
      const { text, html, ms } = render(data.show), from = at(html)
      engine.stress_read(handle, 0, from, html)
      const words = new TextDecoder().decode(new Uint8Array(engine.memory.buffer, from, html))
      return postMessage({ id: data.id, html: words, text, ms, began, ended: now() })
    }
    const sum = { text: 0, html: 0, ms: 0, slowest: 0, counted: [0, 0, 0, 0, 0, 0] }
    for (let n = data.from; n < data.to; n++) {
      const one = render(n)
      sum.text += one.text
      sum.html += one.html
      sum.ms += one.ms
      sum.slowest = Math.max(sum.slowest, one.ms)
      engine.stress_count(handle, counts, 6)
      new Uint32Array(engine.memory.buffer, counts, 6).forEach((c, i) => { sum.counted[i] += c })
    }
    postMessage({ id: data.id, sum, began, ended: now() })
  } catch (e) {
    postMessage({ id: data.id, failed: String((e && e.message) || e) })
  }
}
