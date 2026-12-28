// Writes a content folder of many pages, to measure a build with.
//
//   node scripts/many-pages.mjs <folder> [pages]
//
// The pages are different from each other in words, headings and code, and link to one another.
import fs from 'node:fs'
import path from 'node:path'

const [folder, count = '1000'] = process.argv.slice(2)
if (!folder) {
  console.error('usage: node scripts/many-pages.mjs <folder> [pages]')
  process.exit(2)
}
let seed = 7
const random = (n) => {
  // Mulberry32: the same pages every time.
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n)
}
const parts = 'ba be bi bo bu da de di do du ka ke ki ko ku la le li lo lu ma me mi mo mu na ne ni no nu ra re ri ro ru sa se si so su ta te ti to tu'.split(' ')
const common = 'the a is of to and in that it for on with as this by from or be are not'.split(' ')
// A vocabulary of the size that documentation of this length has, some words far more used.
const words = Array.from({ length: 6000 }, () => Array.from({ length: 2 + random(3) }, () => parts[random(parts.length)]).join(''))
const word = () => (random(5) < 2 ? common[random(common.length)] : words[Math.floor(words.length * (random(1000) / 1000) ** 3)])
const phrase = (n) => Array.from({ length: n }, word).join(' ')
const sentence = () => {
  const s = phrase(8 + random(10))
  return `${s[0].toUpperCase()}${s.slice(1)}.`
}
const total = Number(count)
const file = (i) => (i === 0 ? 'index' : `part-${Math.floor(i / 25)}/page-${i}`)
for (let i = 0; i < total; i++) {
  let text = `---\ntitle: ${phrase(3)} ${i}\ndescription: ${sentence()}\n---\n\n${sentence()} ${sentence()}\n`
  for (let s = 0; s < 6; s++) {
    text += `\n## std.${words[random(300)]}.${words[random(900)]} ${s}\n\n`
    for (let p = 0; p < 3; p++) text += `${sentence()} ${sentence()} [${phrase(2)}](/docs/${file(1 + random(total - 1))}) ${sentence()} \`${words[random(900)]}\`.\n\n`
    text += `\`\`\`blood\npub fn ${words[random(900)]}(x: u64) -> u64 {\n    let y = x + ${s}\n    y * 2\n}\n\`\`\`\n`
  }
  const to = path.join(folder, `${file(i)}.md`)
  fs.mkdirSync(path.dirname(to), { recursive: true })
  fs.writeFileSync(to, text)
}
console.log(`${total} pages in ${folder}`)
