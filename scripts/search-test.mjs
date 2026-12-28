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
// `blood test` checks that Blood still writes both indexes byte for byte, so together the
// two show that both halves divide text into words in the same way.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const core = path.join(path.dirname(fileURLToPath(import.meta.url)), '../packages/bloodydocs')
function constant(file, name) {
  const text = fs.readFileSync(path.join(core, file), 'utf8')
  const from = text.indexOf(`const ${name}: str = r#"`)
  assert(from >= 0, `${file} has no ${name}`)
  const start = text.indexOf('r#"', from) + 3
  return text.slice(start, text.indexOf('"#', start))
}

/// Loads the script as a page would, with `files` in place of the network.
async function open(files, url, asked = []) {
  const window = {}
  const fetch = async (from) => {
    const name = from.split('?')[0]
    asked.push(name.split('/').pop())
    return name in files ? { ok: true, status: 200, json: async () => JSON.parse(files[name]) } : { ok: false, status: 404 }
  }
  new Function('window', 'fetch', constant('search_script.blood', 'SCRIPT'))(window, fetch)
  return window.bloodydocsSearch(url)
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
  const files = { '/assets/search.json': constant('search_tests.blood', 'INDEX'), '/assets/search-text.json': constant('search_tests.blood', 'TEXT') }
  const search = await open(files, '/assets/search.json?v=1')
  assert.deepEqual(search.query('push'), [], 'nothing before the index is there')
  await search.load()
  await search.full
  const pages = (q, o) => search.query(q, o).filter((h) => h.kind === 'page').map((h) => h.url.replace('/docs/', '')).join(' ')
  const first = (q, kind) => search.query(q).find((h) => h.kind === kind)?.html
  let count = 0
  const test = (name, got, wanted) => { count++; assert.deepEqual(got, wanted, name) }

  test('a name is found whole', first('std.vec.push', 'heading'), '<mark>std.vec.push</mark>')
  test('and written with ::', first('std::vec::push', 'heading'), '<mark>std.vec.push</mark>')
  test('and by its parts, in any order', [pages('vec push'), pages('push vec')], ['std/vec', 'std/vec'])
  test('and by the words in it', pages('split words'), 'std/text')
  test('a word being typed finds what starts with it', pages('insta'), 'install')
  test('one letter missing', pages('instalation'), 'install')
  test('one letter wrong', pages('compilar').split(' ')[0], 'install')
  test('two letters swapped', pages('comipler').split(' ')[0], 'install')
  test('a short word is not guessed at', pages('vce'), '')
  test('every word has to be there', pages('compiler errors'), 'errors')
  test('unless no page has them all', pages('install unicorns'), 'install')
  test('common words are not asked for', pages('how to handle the errors'), 'errors')
  test('and not marked', search.query('handling the error').some((h) => /<mark>the/i.test(h.html)), false)
  test('but found when they are all there is', pages('the').includes('errors'), true)
  test('a title counts for more than text', pages('error').split(' ')[0], 'errors')
  test('a question finds what it is about', [pages("How do I install the compiler?").split(' ')[0], pages("what's an error").split(' ')[0]], ['install', 'errors'])
  test('and marks nothing of how it is asked', search.query('how do I handle errors').some((h) => /<mark>how/i.test(h.html)), false)
  test('other forms of a word count', [pages('handled').split(' ')[0], pages('growing').split(' ')[0]], ['errors', 'std/vec'])
  test('and are marked whole', first('list of handles', 'page'), 'Error <mark>handling</mark>')
  test('words that are close together count for more', search.query('version compiler')[1].url, '/docs/install#install-the-compiler')
  test('accents may be left out', first('cafe', 'text').includes('<mark>café</mark>'), true)
  test('text is escaped', first('cafe', 'text').includes('&lt;b&gt;no&lt;/b&gt; &amp; left'), true)
  test('Japanese is found without spaces', [pages('検索'), pages('東京')], ['ja', 'ja'])
  test('one part of the site alone', [pages('text', { tag: 'std' }), pages('compiler', { tag: 'std' })], ['std/text std/vec'.split(' ')[0], ''])
  test('a limit', search.query('push', { limit: 2 }).length, 2)
  test('nothing for nothing', [search.query(''), search.query(' .. '), search.query('zzzzqqq')], [[], [], []])
  test('the parts of the site', search.tags, [{ tag: 'std', title: 'Standard library' }])
  test('a name that is its own anchor', search.query('push_all').some((h) => h.url === '/docs/std/vec#push_all'), true)
  test('a hit', search.query('fails row')[1], { url: '/docs/errors#the-fails-row', page: 'Error handling', crumbs: ['Language', 'Basics'], heading: 'The fails row', html: 'The <mark>fails</mark> <mark>row</mark>', kind: 'heading', tag: '' })
  for (const odd of ['<script>', '"', '\\', '((', '[a-z]+', 'a'.repeat(500), '\u{1F600}', '日', 'std.', '.std', '::', '_', 'a_b__c'])
    test(`no trouble with ${odd.slice(0, 10)}`, Array.isArray(search.query(odd)), true)

  // The same, with a second index of pages that are looked up.
  const both = {
    '/assets/search.json': files['/assets/search.json'].replace('"docs"', '"more":"search-more.json?v=2","docs"'),
    '/assets/search-text.json': files['/assets/search-text.json'],
    '/assets/search-more.json': constant('search_tests.blood', 'MORE'),
  }
  const asked = []
  const wide = await open(both, '/assets/search.json?v=1', asked)
  await wide.load()
  await new Promise((done) => setTimeout(done))
  test('the second index is not fetched before a search', asked, ['search.json', 'search-text.json'])
  const early = wide.query('sort')
  await wide.full
  const order = (q) => wide.query(q).filter((h) => h.kind === 'page').map((h) => h.url.replace('/docs/', '')).join(' ')
  test('the first index answers alone at first', early, [])
  test('the second one is there with `full`', order('sort'), 'api/sort')
  test('guides come before reference pages', order('installs').split(' ')[0], 'install')
  test('and both are found', order('install').split(' ').sort().join(' '), 'api/install install')
  test('a whole name finds its reference page first', [order('std.install').split(' ')[0], order('std.sort.by').split(' ')[0]], ['api/install', 'api/sort'])
  test('and so do its last parts', wide.query('sort.by')[1].url, '/docs/api/sort#std.sort.by')
  test('and more than its heading', wide.query('std.sort.by')[1].url, '/docs/api/sort#std.sort.by')
  test('a heading that ends with the name comes first', search.query('pop')[1].url, '/docs/std/vec#std-vec-pop')
  test('what only one index has in full comes alone', order('sort order'), 'api/sort')
  test('an excerpt from the second index', wide.query('order less gives').some((h) => h.html.includes('<mark>less</mark> <mark>gives</mark>')), true)
  test('the second index goes by parts of the site too', [wide.query('sort', { tag: 'std' }).length > 0, wide.query('sort', { tag: 'none' })], [true, []])
  delete both['/assets/search-more.json']
  const half = await open(both, '/assets/search.json')
  await half.load()
  half.query('compiler')
  await half.full
  test('without the second index the first still works', half.query('compiler').length > 0, true)

  // What comes first, on pages of one section or two. A page is its name, title, heading and texts.
  const index = (pages, more) => JSON.stringify({
    version: 1, docs: pages.length * 2, tags: [], trails: [[]], ...more,
    pages: pages.map(([name, title]) => [`/docs/${name}`, title, 0, -1, 1]),
    heads: pages.flatMap(([, , heading]) => [0, heading]),
    texts: pages.flatMap(([, , , lead, text]) => [lead, text]),
  })
  const far = 'It is on every page of the site and stays as it is while the reader goes from one to the next. '.repeat(3)
  const rules = await open({
    '/assets/search.json': index([
      ['notebook', 'Notebook', 'What is different', 'A layout.', 'The sidebar is elsewhere.'],
      ['code', 'Code blocks', 'Colors', 'Code in a page.', 'Colors for a program, a diff and a shell.'],
      ['apart', 'Reader', 'Choices', 'What a reader sets.', `Enable the mode of a page. ${far}It is dark.`],
      ['beside', 'Look', 'Choices', 'What a reader sees.', `Pages have a dark mode. ${far}Enable it here.`],
      ['deploy', 'Deploying', 'Before you publish', 'Put it on a host.', 'The sitemap and the Props need an origin.'],
    ], { more: 'search-more.json' }),
    '/assets/search-more.json': index([['api', 'Site', 'Site.sitemap', 'A site.', 'Writes the sitemap.'], ['props', 'Component', 'Props', 'A component.', 'What a component is given.']], { weight: 0.05 }),
  }, '/assets/search.json')
  await rules.load()
  rules.query('a')
  await rules.full
  const top = (q) => rules.query(q)[0]?.url.replace('/docs/', '')
  test('a whole word comes before the start of a longer one', top('diff'), 'code')
  test('which is found while it is being typed', top('differ'), 'notebook')
  test('words that stand side by side count for more', top('enable dark mode'), 'beside')
  test('a guide comes before a reference page that has the word in a name', top('sitemap'), 'deploy')
  test('but not when the name is typed', [top('Site.sitemap'), top('Props')], ['api', 'props'])
  test('in small letters it is a word', top('props'), 'deploy')

  const partial = await open({ '/assets/search.json': files['/assets/search.json'] }, '/assets/search.json')
  await partial.load()
  await partial.full
  test('without the text, titles and headings are found', partial.query('compiler').filter((h) => h.kind === 'heading').length, 1)
  const none = await open({}, '/assets/search.json')
  await assert.rejects(none.load(), /404/)
  await assert.rejects(none.load(), /404/, 'a failed load can be tried again')
  console.log(`search: ${count} checks passed`)
}

async function measure(folder, text) {
  const files = {}
  for (const name of ['search.json', 'search-text.json', 'search-more.json']) {
    if (!fs.existsSync(path.join(folder, 'assets', name))) continue
    const bytes = fs.readFileSync(path.join(folder, 'assets', name))
    files[`/assets/${name}`] = bytes.toString()
    console.log(`${name.padEnd(17)} ${(bytes.length / 1024).toFixed(0).padStart(6)} KB  ${(zlib.gzipSync(bytes).length / 1024).toFixed(0).padStart(5)} KB gzip`)
  }
  const search = await open(files, '/assets/search.json')
  const began = performance.now()
  await search.load()
  console.log(`load ${(performance.now() - began).toFixed(1)} ms`)
  search.query('a')
  const more = performance.now()
  let tick = more, pause = 0
  const clock = setInterval(() => { const now = performance.now(); pause = Math.max(pause, now - tick); tick = now })
  await search.full
  if (files['/assets/search-more.json']) console.log(`load of the second index ${(performance.now() - more).toFixed(1)} ms, longest pause ${pause.toFixed(1)} ms`)
  clearInterval(clock)
  if (text) {
    for (const hit of search.query(text)) console.log(`${hit.kind === 'page' ? '' : '   '}${hit.kind.padEnd(8)}${hit.url}  ${hit.html}`)
    return
  }
  const heads = JSON.parse(files['/assets/search-more.json'] ?? files['/assets/search.json']).heads.filter((_, i) => i % 2)
  const queries = heads.filter((_, i) => i % Math.ceil(heads.length / 60) === 0).map((h) => h.slice(0, 40))
  queries.push('s', 'st', 'function', 'fucntion', 'std.vec.push', 'how to handle errors in a function')
  const times = queries.map((q) => {
    search.query(q)
    const from = performance.now()
    for (let i = 0; i < 5; i++) search.query(q)
    return [(performance.now() - from) / 5, q]
  }).sort((a, b) => a[0] - b[0])
  const at = (p) => times[Math.min(times.length - 1, Math.floor(times.length * p))][0].toFixed(2)
  console.log(`${times.length} queries: median ${at(0.5)} ms, 95% ${at(0.95)} ms, slowest ${at(1)} ms (${times.at(-1)[1]})`)
}

/// Asks each of `lines`, written `what a reader types | page or-page`, and counts how often one of
/// those pages comes first and among the first three.
function ask(search, lines, known, quiet) {
  const count = { first: 0, three: 0, all: 0 }
  for (const line of lines.split(/\r?\n/)) {
    if (!line.includes('|') || line.startsWith('#')) continue
    const [query, wanted] = line.split('|').map((part) => part.trim())
    const pages = search.query(query, { limit: 100 }).filter((hit) => hit.kind === 'page').map((hit) => hit.url.replace(/^\/docs\/?/, ''))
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
  const file = 'search_questions_tests.blood'
  const files = { '/assets/search.json': constant(file, 'ANSWERS'), '/assets/search-text.json': constant(file, 'ANSWERS_TEXT') }
  const search = await open(files, '/assets/search.json')
  await search.load()
  await search.full
  const { first, three } = ask(search, constant(file, 'QUESTIONS'), files['/assets/search.json'])
  assert(first >= LEAST_FIRST && three >= LEAST_THREE, 'the questions find less than they did')
}

/// The questions in the file `list`, asked of a built site.
async function questionsOf(folder, list) {
  const files = {}
  for (const name of ['search.json', 'search-text.json', 'search-more.json'])
    if (fs.existsSync(path.join(folder, 'assets', name))) files[`/assets/${name}`] = fs.readFileSync(path.join(folder, 'assets', name), 'utf8')
  const search = await open(files, '/assets/search.json')
  await search.load()
  search.query('a')
  await search.full
  ask(search, fs.readFileSync(list, 'utf8'), Object.values(files).join(''))
}
