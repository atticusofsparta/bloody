// Says how well a published docs site serves programs that read it for people: what the checks of the
// Agent-Friendly Documentation Spec (agentdocsspec.com) ask, counted anew here from its text. It is not
// the project's own program, and its number can differ.
//
//   node scripts/agent-score.mjs https://docs.example.com [PAGES]
//
// PAGES is how many pages are fetched, 30 when nothing is said. A site on this computer works too: the
// addresses in its files are asked for there.
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const PASS = 1
const BROWSER = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'

/** The checks: how much each counts, and how much of that is left of one that is passed in part. */
const WEIGHTS = {
  'llms-txt-exists': [10, 0.5], 'rendering-strategy': [10, 0.5], 'auth-gate-detection': [10, 0.5],
  'llms-txt-size': [7, 0.5], 'llms-txt-links-resolve': [7, 0.75], 'llms-txt-links-markdown': [7, 0.25], 'llms-txt-directive-html': [7, 0.6],
  'markdown-url-support': [7, 0.5], 'page-size-markdown': [7, 0.5], 'page-size-html': [7, 0.5], 'http-status-codes': [7, 0.5], 'bot-protection-interference': [7, 0.5],
  'llms-txt-valid': [4, 0.75], 'llms-txt-directive-md': [4, 0.6], 'content-negotiation': [4, 0.75], 'page-size-transfer': [4, 0.5],
  'content-start-position': [4, 0.5], 'single-fetch-completeness': [4, 0.6], 'tabbed-content-serialization': [4, 0.5], 'markdown-code-fence-validity': [4, 0.5],
  'markdown-link-portability': [4, 0.6], 'embedded-data-serialization': [4, 0.5], 'redirect-behavior': [4, 0.6], 'llms-txt-coverage': [4, 0.75], 'markdown-content-parity': [4, 0.75],
  'cache-header-hygiene': [2, 0.5],
}
/** What this program does not look at, and why. */
const LEFT_OUT = {
  'section-header-quality': 'whether headings in tabs tell the tabs apart needs a reader',
  'auth-alternative-access': 'only for sites behind a login',
}

/** Runs `job` on each of `list`, eight at a time. */
async function each(list, job) {
  const out = []
  let next = 0
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < list.length) {
      const i = next++
      out[i] = await job(list[i], i)
    }
  }))
  return out
}
/** About `most` of `list`, evenly spread, with the first. */
const some = (list, most) => (list.length <= most ? list : Array.from({ length: most }, (_, i) => list[Math.floor((i * list.length) / most)]))
/** The mark for a size in characters. */
const bySize = (n) => (n < 50000 ? 1 : n <= 100000 ? 'part' : 0)
const plain = (text) => text.toLowerCase().replace(/&(?:#\d+|#x[\da-f]+|\w+);/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** The page as a program has it that turns HTML into Markdown and leaves the scripts and styles out. */
function converted(html) {
  const body = html.replace(/^[\s\S]*?<body[^>]*>/i, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1>/gi, '')
  const marked = body
    .replace(/<a\b[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
    .replace(/<h([1-6])\b[^>]*>/gi, (_, n) => `\n${'#'.repeat(n)} `)
    .replace(/<\/?(p|div|li|ul|ol|table|tr|pre|section|article|nav|header|footer|main|h\d|br|details|summary|button)\b[^>]*>/gi, '\n')
    .replace(/<\/t[dh]>/gi, ' | ').replace(/<[^>]+>/g, '')
  return marked.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n')
}

/** The paragraphs, entries of lists and headings of the page itself, as words. */
function segments(html) {
  const inner = /<article\b[^>]*>([\s\S]*)<\/article>/i.exec(html)?.[1] ?? /<main\b[^>]*>([\s\S]*)<\/main>/i.exec(html)?.[1] ?? html
  const own = inner.replace(/<(script|style|svg|nav|button|details|footer|form)\b[\s\S]*?<\/\1>/gi, '')
  return [...own.matchAll(/<(p|li|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => plain(m[2].replace(/<[^>]+>/g, ' '))).filter((one) => one.length > 20)
}

/** Whether a fence of code in `text` is never closed. */
function openFence(text) {
  let open = ''
  for (const line of text.split('\n')) {
    const mark = /^\s*(?:>\s?)*(`{3,}|~{3,})(.*)$/.exec(line)
    if (!mark) continue
    if (!open) open = mark[1]
    else if (mark[1][0] === open[0] && mark[1].length >= open.length && !mark[2].trim()) open = ''
  }
  return open !== ''
}

/**
 * Checks the site at `base` and prints what is missing. Answers `{ score, results }`, where a result is
 * `{ mark, note }` and a mark is the part of the check that is passed, 0 to 1.
 */
export async function score(base, most = 30, print = console.log) {
  const top = new URL(base.endsWith('/') ? base : `${base}/`)
  const results = {}
  const set = (name, mark, note = '') => { results[name] = { mark: mark === 'part' ? WEIGHTS[name][1] : Number(mark), note } }
  /** The part of `list` that passes; `test` answers 1, 'part' or 0. */
  const share = (name, list, test, what) => {
    const marks = list.map((one) => { const m = test(one); return m === 'part' ? WEIGHTS[name][1] : Number(m) })
    const bad = list.filter((_, i) => marks[i] < PASS)
    set(name, list.length ? marks.reduce((a, b) => a + b, 0) / list.length : 1, bad.length ? `${bad.length} of ${list.length} ${what}, such as ${bad[0].at ?? bad[0]}` : '')
  }
  let own = top.origin
  /** The address to ask for `at`, which may name the site by the address it is published at. */
  const here = (at) => { const url = new URL(at, top); return url.origin === own ? new URL(url.pathname + url.search, top.origin).href : url.href }
  const get = async (at, headers = {}) => {
    try {
      const got = await fetch(here(at), { headers, signal: AbortSignal.timeout(20000) })
      return { at, status: got.status, type: got.headers.get('content-type') ?? '', head: got.headers, text: await got.text(), url: got.url, moved: got.redirected }
    } catch (e) {
      return { at, status: 0, type: '', head: new Headers(), text: '', url: here(at), moved: false, failed: e.message }
    }
  }

  // The list of pages
  const list = await get('llms.txt')
  const there = list.status === 200 && !/^\s*</.test(list.text)
  set('llms-txt-exists', there ? (new URL(list.url).origin === top.origin ? 1 : 'part') : 0, there ? '' : `${list.url} answers ${list.status || list.failed}`)
  const LINK = /\[[^\]]*\]\(<?([^)>\s]+)>?\)/g
  const map = await get('sitemap.xml')
  const locs = [...map.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replaceAll('&amp;', '&'))
  if (locs[0]) own = new URL(locs[0]).origin
  const links = [...new Set([...list.text.matchAll(LINK)].map((m) => m[1]))].filter((to) => /^(https?:|\/)/.test(to) && new URL(to, own).origin === own)
  const sized = Math.max(list.text.length, 1)
  if (there) {
    set('llms-txt-valid', /^\s*# \S/.test(list.text) && /^> \S/m.test(list.text) && links.length ? 1 : links.length ? 'part' : 0, 'an H1, a line that begins with > and links')
    set('llms-txt-size', bySize(sized), `${sized} characters`)
    // A list may name others, for parts of the docs.
    const more = await each(links.filter((to) => /\/llms[^/]*\.txt$/.test(to) && !/full/.test(to)), (to) => get(to))
    for (const one of more) for (const m of one.text.matchAll(LINK)) if (new URL(m[1], own).origin === own && !links.includes(m[1])) links.push(m[1])
    const asked = await each(some(links, most), (to) => get(to))
    const good = asked.filter((one) => one.status === 200).length / Math.max(asked.length, 1)
    set('llms-txt-links-resolve', good === 1 ? 1 : good > 0.9 ? 'part' : 0, asked.filter((one) => one.status !== 200).map((one) => `${one.at} answers ${one.status}`)[0])
    share('llms-txt-links-markdown', asked.filter((one) => one.status === 200), (one) => (/markdown|text\/plain|json|xml/.test(one.type) && !/^\s*<(!doctype|html)/i.test(one.text) ? 1 : 0), 'links lead to HTML')
  }

  // The pages: those that the list names, or else those of the sitemap
  const bare = (at) => new URL(at, own).pathname.replace(/\.md$/, '').replace(/(.)\/$/, '$1').replace(/^\/index$/, '/')
  const listed = new Set(links.map(bare))
  const named = links.filter((to) => /\.md$/.test(to)).map((to) => new URL(to, own).origin + bare(to))
  const asked = await each(some(named.length ? named : locs, most), async (at) => {
    const [html, md, wanted] = [await get(at, { accept: BROWSER }), await get(`${at.replace(/\/$/, '/index')}.md`), await get(at, { accept: 'text/markdown' })]
    return { at, html, md, wanted, text: converted(html.text), segments: segments(html.text) }
  })
  // A skill or another file in Markdown has no page beside it.
  const pages = asked.filter((p) => p.html.status !== 404 || !named.length)
  if (!pages.length) throw Error(`${base} names no pages, neither in llms.txt nor in sitemap.xml`)
  if (locs.length && there) {
    // Pages of the same parts of the site as the listed ones: a home page or a blog is not meant.
    const parts = new Set([...listed].map((at) => at.split('/').slice(0, 2).join('/')))
    const docs = locs.map(bare).filter((at) => at !== '/' && parts.has(at.split('/').slice(0, 2).join('/')))
    const missing = docs.filter((at) => !listed.has(at))
    const covered = 1 - missing.length / Math.max(docs.length, 1)
    set('llms-txt-coverage', covered >= 0.95 ? 1 : covered >= 0.8 ? 'part' : 0, missing.length ? `${missing.length} of ${docs.length} pages are not listed, such as ${missing[0]}` : '')
  }

  const isMarkdown = (one) => one.status === 200 && !/^\s*<(!doctype|html)/i.test(one.text)
  share('auth-gate-detection', pages, (p) => ![401, 403].includes(p.html.status) && !(p.html.moved && new URL(p.html.url).origin !== top.origin), 'pages ask for a login')
  share('bot-protection-interference', pages, (p) => !(p.html.status === 429 || p.html.head.get('cf-mitigated') || /just a moment|verify you are human/i.test(p.html.text.slice(0, 3000))), 'pages stop programs')
  share('rendering-strategy', pages, (p) => (p.segments.length > 1 ? 1 : p.text.length > 500 ? 'part' : 0), 'pages have little text without scripts')
  share('markdown-url-support', pages, (p) => isMarkdown(p.md), 'pages have no Markdown beside them')
  share('content-negotiation', pages, (p) => (!isMarkdown(p.wanted) ? 0 : /text\/markdown/.test(p.wanted.type) ? 1 : 'part'), 'pages ignore Accept: text/markdown')
  share('page-size-html', pages, (p) => bySize(p.text.length), 'pages are long as HTML')
  share('page-size-transfer', pages, (p) => (p.html.text.length < 1e6 ? 1 : p.html.text.length <= 1e7 ? 'part' : 0), 'pages are over 1 MB')
  // A line that says where the list is. In HTML, the spec does not count a link in a menu as one; it is worth something here.
  const told = (text) => { const at = text.search(/llms\.txt/); return at < 0 ? 0 : at < text.length / 2 ? 1 : 'part' }
  share('llms-txt-directive-html', pages, (p) => (told(p.text) === 1 && !told(p.text.replace(/\]\([^)]*\)/g, ']')) ? 'part' : told(p.text)), 'pages have no line for programs that names llms.txt, or only a link to it')
  const start = (p) => {
    const at = p.segments[0] ? plain(p.text).indexOf(p.segments[0]) : 0
    return Math.max(at, 0) / Math.max(plain(p.text).length, 1)
  }
  share('content-start-position', pages, (p) => (start(p) <= 0.1 ? 1 : start(p) <= 0.5 ? 'part' : 0), 'pages have more than a tenth of their text before their own')
  const withMd = pages.filter((p) => isMarkdown(p.md))
  if (withMd.length) {
    share('page-size-markdown', withMd, (p) => bySize(p.md.text.length), 'pages are long as Markdown')
    share('llms-txt-directive-md', withMd, (p) => told(p.md.text), 'pages do not name llms.txt in their Markdown')
    share('markdown-code-fence-validity', withMd, (p) => !openFence(p.md.text), 'pages have a block of code without an end')
    share('embedded-data-serialization', withMd, (p) => {
      const bulk = p.md.text.split('\n').filter((line) => /^\s*\|/.test(line) || line.length > 5000).join('\n').length
      return bulk > p.md.text.length / 2 ? bySize(p.md.text.length) : 1
    }, 'long pages are mostly tables or data')
    share('tabbed-content-serialization', withMd, (p) => (/role="tab(list|panel)?"/.test(p.html.text) ? bySize(p.md.text.length) : 1), 'pages with tabs are long')
    share('single-fetch-completeness', withMd, (p) => !/\b(truncated|continued at|next part:)/i.test(p.md.text.slice(-400)), 'pages come in parts')
    // Links outside of code
    const linksOf = (text) => [...text.replace(/(`{3,}|~{3,})[\s\S]*?\1/g, '').replace(/`[^`\n]*`/g, '').matchAll(LINK)].map((m) => m[1]).filter((to) => !to.startsWith('#') && !/^(mailto|tel|data):/.test(to))
    const all = [...new Set(withMd.flatMap((p) => linksOf(p.md.text)).filter((to) => /^https?:|^\//.test(to) && new URL(to, own).origin === own))]
    const lost = (await each(some(all, most), (to) => get(to))).filter((one) => one.status !== 200 || (/\.md$/.test(one.at) && /^\s*<(!doctype|html)/i.test(one.text)))
    share('markdown-link-portability', withMd, (p) => {
      const to = linksOf(p.md.text)
      return to.some((one) => !/^[a-z][a-z\d+.-]*:|^\//i.test(one)) || to.some((one) => lost.some((l) => l.at === one)) ? 0 : to.some((one) => one.startsWith('/')) ? 'part' : 1
    }, 'pages have links that need the address of the page, or lead nowhere')
    share('markdown-content-parity', withMd, (p) => {
      const have = plain(p.md.text.replace(/\]\([^)]*\)/g, ' '))
      const gone = p.segments.length < 10 ? 0 : p.segments.filter((one) => !have.includes(one)).length / p.segments.length
      return gone < 0.05 ? 1 : gone < 0.2 ? 'part' : 0
    }, 'pages say something in HTML that their Markdown lacks')
  }

  // What is not there, what moved, and how long a copy may be kept
  const wrong = await each([`${pages[0].at.replace(/\/$/, '')}-no-such-page`, `${pages.at(-1).at.replace(/\/$/, '')}/no-such-page`], (at) => get(at, { accept: BROWSER }))
  share('http-status-codes', wrong, (one) => one.status >= 400 && one.status < 500, 'addresses of no page are answered as if there were one')
  share('redirect-behavior', pages, (p) => (/http-equiv="?refresh|<script>\s*(window\.)?location/i.test(p.html.text) ? 0 : p.html.moved && new URL(p.html.url).origin !== top.origin ? 'part' : 1), 'pages lead on by a script or by HTML')
  const fresh = (head) => {
    const said = head.get('cache-control') ?? ''
    const age = Number(/s-maxage=(\d+)/.exec(said)?.[1] ?? /max-age=(\d+)/.exec(said)?.[1] ?? 0)
    return age <= 3600 || /no-cache|no-store|must-revalidate/.test(said) ? 1 : age <= 86400 ? 'part' : 0
  }
  share('cache-header-hygiene', [...(there ? [list] : []), ...withMd.map((p) => p.md)], (one) => fresh(one.head), 'files may be kept for hours')

  // What was not found out counts as nothing.
  let got = 0
  let whole = 0
  for (const [name, [weight]] of Object.entries(WEIGHTS)) {
    results[name] ??= { mark: 0, note: 'there is nothing to check it with' }
    got += weight * results[name].mark
    whole += weight
  }
  let total = Math.round((100 * got) / whole)
  // Without these, the rest is of little use.
  if (results['llms-txt-exists'].mark === 0) total = Math.min(total, 59)
  if (results['rendering-strategy'].mark <= 0.5) total = Math.min(total, results['rendering-strategy'].mark <= 0.25 ? 39 : 59)
  print(`agent-score: ${base}: ${total} of 100, by ${Object.keys(WEIGHTS).length} checks on ${pages.length} pages`)
  for (const [name, { mark, note }] of Object.entries(results).sort((a, b) => a[1].mark - b[1].mark)) {
    if (mark < PASS) print(`  ${name}: ${Math.round(mark * 100)} %${note ? `: ${note}` : ''}`)
  }
  for (const [name, why] of Object.entries(LEFT_OUT)) print(`  ${name}: not checked: ${why}`)
  return { score: total, results }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [base, most] = process.argv.slice(2)
  if (!/^https?:/.test(base ?? '')) {
    console.error('usage: node scripts/agent-score.mjs <address of a site> [<how many pages>]')
    process.exit(2)
  }
  await score(base, Number(most) || 30)
}
