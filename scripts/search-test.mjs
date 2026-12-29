// Tests the browser's half of search against an index that Blood wrote.
//
//   node scripts/search-test.mjs                  the sample in search_tests.blood, then the
//                                                 questions in search_questions_tests.blood
//   node scripts/search-test.mjs site/out         sizes and times for a built site
//   node scripts/search-test.mjs site/out "text"  what a query finds there
//   node scripts/search-test.mjs site/out --questions list.txt
//                                                 how often the questions in a file, a line
//                                                 `what readers type | page` each, find their page
//
// `blood test` checks that Blood still writes these indexes byte for byte, so together the
// two show that both halves divide text into words in the same way.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const core = path.join(path.dirname(fileURLToPath(import.meta.url)), '../packages/bloody')
function constant(file, name) {
  const text = fs.readFileSync(path.join(core, file), 'utf8')
  const from = text.indexOf(`const ${name}: str = r#"`)
  assert(from >= 0, `${file} has no ${name}`)
  const start = text.indexOf('r#"', from) + 3
  return text.slice(start, text.indexOf('"#', start))
}


/// The files of an index in one of those tests, by address. The second one there holds the text of
/// all that a browser may fetch one by one.
function filesOf(file, name) {
  const files = {}
  for (const part of constant(file, name).split(/^== /m).slice(1)) {
    const end = part.indexOf('\n'), folder = `/assets/${part.slice(0, end).replace('all0.json', '')}`
    files[`/assets/${part.slice(0, end)}`] = part.slice(end + 1)
    if (!folder.endsWith('/')) continue
    const all = JSON.parse(part.slice(end + 1))
    all.words.forEach((it, i) => { files[`${folder}${i}.json`] = JSON.stringify(it) })
    all.texts.forEach((it, i) => { files[`${folder}t${i}.json`] = JSON.stringify(it) })
  }
  return files
}

/// The files of the index of a built site, by address.
function filesIn(folder) {
  const files = {}, assets = path.join(folder, 'assets')
  const add = (name) => { files[`/assets/${name}`] = fs.readFileSync(path.join(assets, name), 'utf8') }
  add('search.json')
  const { id } = JSON.parse(files['/assets/search.json'])
  for (const name of fs.readdirSync(path.join(assets, 'search', id))) add(`search/${id}/${name}`)
  return files
}

/// Loads the script as a page would, with `files` in place of the network. The names of what it
/// fetches are put into `asked`.
function open(files, url = '/assets/search.json?v=1', asked = []) {
  const window = {}
  const fetch = async (from) => {
    const name = from.split('?')[0]
    asked.push(name.replace(/.*\//, ''))
    return name in files ? { ok: true, status: 200, json: async () => JSON.parse(files[name]) } : { ok: false, status: 404 }
  }
  new Function('window', 'fetch', 'navigator', constant('search_script.blood', 'SCRIPT'))(window, fetch, {})
  return window.bloodySearch(url)
}

const LEAST_FIRST = 28, LEAST_THREE = 29

const [folder, text, list] = process.argv.slice(2)
if (text === '--questions') await questionsOf(folder, list)
else if (folder) await measure(folder, text)
else {
  await sample()
  await questions()
}

async function sample() {
  let count = 0
  const test = (name, got, wanted) => { count++; assert.deepEqual(got, wanted, name) }
  const file = 'search_tests.blood', files = filesOf(file, 'SAMPLE'), search = open(files)
  const urls = (hits) => hits.filter((h) => h.kind === 'page').map((h) => h.url.replace('/docs/', ''))
  const pages = async (q, o) => urls(await search.query(q, o)).join(' ')
  const top = async (q) => (await pages(q)).split(' ')[0]
  const first = async (q, kind) => (await search.query(q)).find((h) => h.kind === kind)?.html

  test('a name is found whole', await first('std.vec.push', 'heading'), '<mark>std.vec.push</mark>')
  test('and written with ::', await first('std::vec::push', 'heading'), '<mark>std.vec.push</mark>')
  test('and by its parts, in any order', [await pages('vec push'), await pages('push vec')], ['std/vec', 'std/vec'])
  test('and by the words in it', await pages('split words'), 'std/text')
  test('a word being typed finds what starts with it', await pages('insta'), 'install')
  test('one letter missing', await pages('instalation'), 'install')
  test('one letter wrong', await top('compilar'), 'install')
  test('two letters swapped', await top('comipler'), 'install')
  test('the first letter wrong, missing, one too many or swapped with the next', [await top('xompiler'), await top('ompiler'), await top('ccompiler'), await top('ocmpiler')], ['install', 'install', 'install', 'install'])
  test('also when a word with the same first letter is as close', (await pages('cast')).split(' ').sort(), ['errors', 'std/vec'])
  test('a short word is not guessed at', await pages('vce'), '')
  test('every word has to be there', await pages('compiler errors'), 'errors')
  test('unless no page has them all', await pages('install unicorns'), 'install')
  test('common words are not asked for', await pages('how to handle the errors'), 'errors')
  test('and not marked', (await search.query('handling the error')).some((h) => /<mark>the/i.test(h.html)), false)
  test('but found when they are all there is', (await pages('the')).includes('errors'), true)
  test('a title counts for more than text', await top('error'), 'errors')
  test('a question finds what it is about', [await top('How do I install the compiler?'), await top("what's an error")], ['install', 'errors'])
  test('and marks nothing of how it is asked', (await search.query('how do I handle errors')).some((h) => /<mark>how/i.test(h.html)), false)
  test('other forms of a word count', [await top('handled'), await top('growing')], ['errors', 'std/vec'])
  test('and are marked whole', await first('list of handles', 'page'), 'Error <mark>handling</mark>')
  test('words that are close together count for more', (await search.query('version compiler'))[1].url, '/docs/install#install-the-compiler')
  test('accents may be left out', (await first('cafe', 'text')).includes('<mark>café</mark>'), true)
  test('text is escaped', (await first('cafe', 'text')).includes('&lt;b&gt;no&lt;/b&gt; &amp; left'), true)
  test('Japanese is found without spaces', [await pages('検索'), await pages('東京')], ['ja', 'ja'])
  test('one part of the site alone', [await pages('text', { tag: 'std' }), await pages('compiler', { tag: 'std' })], ['std/text', ''])
  test('or several', await pages('text', { tag: ['none', 'std'] }), 'std/text')
  test('a limit', (await search.query('push', { limit: 2 })).length, 2)
  test('nothing for nothing', [await search.query(''), await search.query(' .. '), await search.query('zzzzqqq')], [[], [], []])
  test('the parts of the site', search.tags, [{ tag: 'std', title: 'Standard library' }])
  test('a name that is its own anchor', (await search.query('push_all')).some((h) => h.url === '/docs/std/vec#push_all'), true)
  test('a heading that ends with the name comes first', (await search.query('pop'))[1].url, '/docs/std/vec#std-vec-pop')
  test('a hit', (await search.query('fails row'))[1], { url: '/docs/errors#the-fails-row', page: 'Error handling', crumbs: ['Language', 'Basics'], heading: 'The fails row', html: 'The <mark>fails</mark> <mark>row</mark>', kind: 'heading', tag: '' })
  for (const odd of ['<script>', '"', '\\', '((', '[a-z]+', 'a'.repeat(500), '\u{1F600}', '日', 'std.', '.std', '::', '_', 'a_b__c', 'constructor', '__proto__', '#', '*c', '!the'])
    test(`no trouble with ${odd.slice(0, 12)}`, Array.isArray(await search.query(odd)), true)

  // The same with pages that are looked up, in as many files as a big site has.
  const small = filesOf(file, 'SMALL')
  let asked = []
  const wide = open(small, undefined, asked)
  const order = async (q, o) => urls(await wide.query(q, o))
  await wide.load()
  test('nothing but the directory is fetched before a question', asked, ['search.json'])
  test('a question fetches the words it needs and what it shows', [await order('linux'), asked.length <= 5], [['install'], true])
  test('guides come before reference pages', (await order('installs'))[0], 'install')
  test('and both are found', (await order('install')).sort(), ['api/install', 'install'])
  test('a whole name finds its reference page first', [(await order('std.install'))[0], (await order('std.sort.by'))[0]], ['api/install', 'api/sort'])
  test('and so do its last parts', (await wide.query('sort.by'))[1].url, '/docs/api/sort#std.sort.by')
  test('and more than its heading', (await wide.query('std.sort.by'))[1].url, '/docs/api/sort#std.sort.by')
  test('what only reference pages have in full comes alone', await order('sort order'), ['api/sort'])
  test('an excerpt of one', (await wide.query('order less gives')).some((h) => h.html.includes('<mark>less</mark> <mark>gives</mark>')), true)
  test('they go by parts of the site too', [(await wide.query('sort', { tag: 'std' })).length > 0, await wide.query('sort', { tag: 'none' })], [true, []])
  test('a typing error is found in any file', [(await order('instal'))[0], (await order('nistall'))[0], (await order('conpiler'))[0], (await order('versoin'))[0]], ['install', 'install', 'install', 'install'])
  test('a small index is fetched whole after an answer', await later(() => asked.includes('all0.json')), true)
  const before = asked.length
  await later(() => false, 20)
  await order('handle errors')
  await order('東京')
  test('and then nothing more is', asked.length, before)

  // A beginning whose words are in many files has its answer in the index. It is that of the script.
  const bare = {}
  for (const [name, body] of Object.entries(small)) bare[name] = body.replace('"words":"A*c', '"words":"A*\x7f')
  const slow = [], ready = []
  for (const q of ['c', 's', 'S']) {
    test(`the answer to ${q} is that of the script`, await open(small, undefined, ready).query(q), await open(bare, undefined, slow).query(q))
  }
  test('and needs fewer files', ready.length < slow.length, true)

  // A site that was published while somebody has it open: the files have new names.
  const moving = { ...small }
  const reader = open(moving)
  await reader.query('linux')
  for (const name of Object.keys(moving)) delete moving[name]
  Object.assign(moving, files)
  test('a site that is published anew is still searched', urls(await reader.query('compiler')), ['install', 'errors'])
  const gone = {}
  const none = open(gone)
  await assert.rejects(none.load(), /404/)
  await assert.rejects(none.query('a'), /404/)
  Object.assign(gone, files)
  test('a failed load can be tried again', urls(await none.query('compiler')), ['install', 'errors'])

  const stop = new AbortController()
  asked = []
  const hurried = open(small, undefined, asked).query('linux', { signal: stop.signal })
  stop.abort()
  test('a question that no longer matters fetches no text', [await hurried, asked.some((name) => name.startsWith('t'))], [[], false])

  // What comes first, on pages of one section or two.
  const rules = open(filesOf(file, 'RULES'))
  const best = async (q) => (await rules.query(q))[0]?.url.replace(/^\/docs\/|#.*/g, '')
  test('a whole word comes before the start of a longer one', await best('diff'), 'code')
  test('which is found while it is being typed', await best('differ'), 'notebook')
  test('words that stand side by side count for more', await best('enable dark mode'), 'beside')
  test('a guide comes before a reference page that has the word in a name', await best('sitemap'), 'deploy')
  test('but not when the name is typed', [await best('Site.sitemap'), await best('Props')], ['api', 'props'])
  test('in small letters it is a word', await best('props'), 'deploy')
  test('Korean and Chinese', [await best('검색'), await best('문서를 찾는'), await best('搜索'), await best('单词的开头')], ['ko', 'ko', 'zh', 'zh'])
  test('Cyrillic letters, also with a typing error', [await best('поиск'), await best('ОШИБКА'), await best('страницы'), await best('ошибак')], ['ru', 'ru', 'ru', 'ru'])
  test('Polish without its accents', [await best('jezyk'), await best('zna'), await best('Początek słowa')], ['pl', 'pl', 'pl'])
  console.log(`search: ${count} checks passed`)
}

/// Waits until `done` says so, at most `ms`.
async function later(done, ms = 2000) {
  const end = performance.now() + ms
  while (!done() && performance.now() < end) await new Promise((next) => setTimeout(next, 5))
  return done()
}

async function measure(folder, text) {
  const files = filesIn(folder), asked = [], size = (names) => names.reduce((sum, name) => sum + zlib.gzipSync(files[name]).length, 0)
  const all = Object.keys(files), kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`
  const search = open(files, undefined, asked)
  await search.load()
  if (text) {
    for (const hit of await search.query(text)) console.log(`${hit.kind === 'page' ? '' : '   '}${hit.kind.padEnd(8)}${hit.url}  ${hit.html}`)
    return
  }
  const kinds = { 'the directory': /search\.json$/, 'files of words': /\/\d+\.json$/, 'files of text': /\/t\d+\.json$/, 'all together': /all\d+\.json$/ }
  for (const [name, is] of Object.entries(kinds)) {
    const found = all.filter((file) => is.test(file)), sizes = found.map((file) => size([file])).sort((a, b) => a - b)
    if (found.length) console.log(`${name.padEnd(16)} ${String(found.length).padStart(5)}  ${kb(size(found)).padStart(10)} gzip, the largest ${kb(sizes.at(-1))}`)
  }
  const headings = all.filter((file) => /\/t\d+\.json$/.test(file)).flatMap((file) => JSON.parse(files[file])).map((entry) => entry[1])
  const queries = headings.filter((_, i) => i % Math.ceil(headings.length / 60) === 0).map((heading) => heading.slice(0, 40))
  queries.push('s', 'st', 'function', 'fucntion', 'std.vec.push', 'how to handle errors in a function')
  const costs = [], times = []
  for (const query of queries) {
    const names = [], fresh = open(files, undefined, names)
    await fresh.query(query, { limit: 12 })
    costs.push([size(names.map((name) => all.find((file) => file.endsWith(`/${name}`)))), query])
    const from = performance.now()
    for (let i = 0; i < 5; i++) await fresh.query(query)
    times.push([(performance.now() - from) / 5, query])
  }
  const spread = (list, write) => {
    list.sort((a, b) => a[0] - b[0])
    const at = (part) => list[Math.min(list.length - 1, Math.floor(list.length * part))]
    return `median ${write(at(0.5)[0])}, 95% ${write(at(0.95)[0])}, most ${write(at(1)[0])} (${at(1)[1]})`
  }
  console.log(`${queries.length} queries fetch ${spread(costs, kb)}`)
  console.log(`and take, with their files there, ${spread(times, (ms) => `${ms.toFixed(2)} ms`)}`)
}

/// Asks each of `lines`, written `what a reader types | page or-page`, and counts how often one of
/// those pages comes first and among the first three.
async function ask(search, lines, known, quiet) {
  const count = { first: 0, three: 0, all: 0 }
  for (const line of lines.split(/\r?\n/)) {
    if (!line.includes('|') || line.startsWith('#')) continue
    const [query, wanted] = line.split('|').map((part) => part.trim())
    const pages = (await search.query(query, { limit: 100 })).filter((hit) => hit.kind === 'page').map((hit) => hit.url.replace(/^\/docs\/?/, ''))
    for (const page of wanted.split(' ')) assert(known.includes(`"/docs/${page}"`), `there is no page ${page}`)
    const at = pages.findIndex((page) => wanted.split(' ').includes(page)) + 1
    count.all++
    if (at === 1) count.first++
    if (at && at < 4) count.three++
    if (at !== 1 && !quiet) console.log(`${String(at || '-').padStart(3)}  ${query}  (${pages.slice(0, 3).join(', ')})`)
  }
  console.log(`${count.first} of ${count.all} questions find their page first, ${count.three} among the first three`)
  return count
}

/// The questions of search_questions_tests.blood, asked of the index in it. Fewer that find their
/// page than when the ranking was last worked on are an error.
async function questions() {
  const file = 'search_questions_tests.blood', files = filesOf(file, 'ANSWERS')
  const { first, three } = await ask(open(files), constant(file, 'QUESTIONS'), Object.values(files).join(''))
  assert(first >= LEAST_FIRST && three >= LEAST_THREE, 'the questions find less than they did')
}

/// The questions in the file `list`, asked of a built site.
async function questionsOf(folder, list) {
  const files = filesIn(folder)
  await ask(open(files), fs.readFileSync(list, 'utf8'), Object.values(files).join(''))
}
