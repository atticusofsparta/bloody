// How well coding agents can use the docs: whether they find a list of the pages, whether they get text and
// not the code around it, whether that text fits into what they read at once, and who is kept out.
//
// The limits come from what the programs do: https://agentdocsspec.com/spec/web/index.md has them with their
// sources. Nothing here says that a site is found more often because of it.
import { words } from './html.mjs';
import { look, mayFollow, sameSite, spread } from './links.mjs';
import { count, cut, each, isHtml, kilo, loadPage, many, reportFindings, short, start } from './page.mjs';
import { mayRead, readRobots } from './robots.mjs';

/** What most agents read of one file before they cut it off, and what the most patient one reads. */
export const FITS = 50000, MOST = 100000;
const SPEC = 'https://agentdocsspec.com/spec/web/index.md';

const BOTS = [
  ['OAI-SearchBot', 'OpenAI', 'search'], ['Claude-SearchBot', 'Anthropic', 'search'], ['PerplexityBot', 'Perplexity', 'search'],
  ['ChatGPT-User', 'OpenAI', 'person'], ['Claude-User', 'Anthropic', 'person'], ['Perplexity-User', 'Perplexity', 'person'],
  ['GPTBot', 'OpenAI', 'training'], ['ClaudeBot', 'Anthropic', 'training'], ['Google-Extended', 'Google', 'training'], ['Applebot-Extended', 'Apple', 'training'], ['CCBot', 'Common Crawl', 'training'],
];
const PURPOSE = { search: 'Search in an AI product', person: 'A person asks for the page', training: 'Training of models' };

/** Asks for a small file, and gives nothing where there is none. */
export async function small(visit, address, options = {}) {
  try {
    const answer = await visit.get(address, { keep: 1.5e6, limits: { fileWire: 1.5e6, fileUnpacked: 3e6 }, ...options });
    return { ...answer, text: answer.body ? answer.body.toString('utf8') : '' };
  } catch (error) {
    if (visit.stopped.signal.aborted) throw error;
    return null;
  }
}

const looksHtml = (answer) => isHtml(answer) || /^\s*(<!doctype|<html)/i.test(answer.text.slice(0, 200));
const isText = (answer) => Boolean(answer) && answer.status === 200 && !looksHtml(answer) && answer.text.trim().length > 0;

export async function loadRobots(visit, url) {
  const answer = await small(visit, new URL('/robots.txt', url));
  const there = Boolean(answer) && answer.status === 200 && !looksHtml(answer);
  return { there, status: answer?.status ?? 0, html: Boolean(answer) && answer.status === 200 && !there, ...readRobots(there ? answer.text : '') };
}

/** Where the same page may lie as Markdown. */
export function twinsOf(url, page) {
  const named = page.links.find((l) => l.rel.includes('alternate') && /markdown/.test(l.type) && l.href)?.href;
  const { origin, pathname } = url;
  const bare = pathname.replace(/\/+$/, '');
  const guesses = !bare ? ['/index.md', '/index.html.md'] : /\.html?$/i.test(bare) ? [bare.replace(/\.html?$/i, '.md'), bare + '.md'] : [bare + '.md', bare + '/index.md'];
  return [...new Set([named, ...guesses.map((g) => origin + g)].filter(Boolean))];
}

/** Reads an `llms.txt`: its title, its summary, and its links. */
export function readList(text, base) {
  const links = [];
  for (const [, name, href] of text.matchAll(/\[([^\]\n]{0,300})\]\(\s*<?([^)\s>]{1,2000})/g)) {
    try { links.push({ name, raw: href, href: new URL(href, base).href }); } catch { /* No address, so no link. */ }
    if (links.length >= 20000) break;
  }
  return { title: /^\ufeff?\s*#\s+(\S.*)/.exec(text)?.[1].trim() ?? '', summary: /^>\s*(\S.*)/m.exec(text)?.[1].trim() ?? '', sections: (text.match(/^##\s+\S/gm) ?? []).length, links };
}

/** Everything that is asked for this part, and what follows from it. `most` is how many links of the list are
 *  tried. */
export async function lookForAgents({ visit, answer, page, url, host, robots, say }, most) {
  const out = [], rows = [];
  const add = (finding) => out.push(finding);
  const site = url.origin;

  say({ step: 'Looking for a list of the pages' });
  // The list belongs to the root. Docs in a folder of a larger site sometimes keep it there.
  const folder = '/' + (url.pathname.split('/')[1] ?? '');
  let list = await small(visit, site + '/llms.txt');
  if (!isText(list) && folder.length > 1 && !/\.\w+$/.test(folder)) {
    const inside = await small(visit, `${site}${folder}/llms.txt`);
    if (isText(inside)) list = inside;
  }
  const read = isText(list) ? readList(list.text, list.url) : null;

  say({ step: 'Asking for Markdown' });
  const askMarkdown = small(visit, answer.url, { accept: 'text/markdown, text/html;q=0.8, */*;q=0.5' });
  let twin = null;
  for (const address of twinsOf(url, page).slice(0, 3)) {
    const found = await small(visit, address);
    if (isText(found)) { twin = found; break; }
  }
  const asked = await askMarkdown;
  const byAccept = isText(asked) && /markdown/i.test(asked.headers['content-type'] ?? '');
  const markdown = twin ?? (byAccept ? asked : null);

  say({ step: 'Looking at the rest that agents ask for' });
  const missing = `${site}${url.pathname.replace(/\/+$/, '').replace(/\.html?$/i, '')}/no-such-page-5d1c.md`;
  const [whole, lost, skills, skill, mcp] = await Promise.all([
    visit.get(new URL('/llms-full.txt', url), { method: 'HEAD' }).catch(() => null),
    small(visit, missing, { accept: 'text/markdown, */*' }),
    small(visit, site + '/.well-known/agent-skills/index.json'), small(visit, site + '/skill.md'), small(visit, site + '/.well-known/mcp.json'),
  ]);

  // Text at all
  const text = words(page.text);
  if (text < 40 && page.scripts.length) {
    add({ id: 'agent-text', level: 'fix', rank: 1000, title: text ? `Agents see ${many(text, 'word')} on this page` : 'Agents see an empty page', why: 'Most tools with which agents open a page run no scripts, and here the text comes only with one.', fix: 'Let the docs tool write the text into the HTML when it builds the site (static generation or prerendering). Until then, Markdown at an address of its own helps.', source: SPEC });
  }

  // The list
  if (!read) {
    const wrong = list?.status === 200;
    add({ id: 'list', level: wrong ? 'fix' : 'better', rank: 900, title: wrong ? 'At /llms.txt there is a page of HTML and no list' : 'There is no llms.txt', why: `${wrong ? 'The server sends a page for an address that it does not have, and an agent reads all of it to learn nothing. ' : ''}An agent that was sent to your docs guesses addresses when it finds no list of them, and many guesses are wrong.`, fix: 'Publish a file with the name of the project, one sentence about it, and a link with a short description for each page. Many docs tools write it, some with a plugin. A script over your sitemap does it too.', code: '# Project\n\n> What it is, in one sentence.\n\n## Guides\n\n- [Install](https://docs.example.com/install.md): Every way to install it.', source: 'https://llmstxt.org' });
    rows.push(['/llms.txt', wrong ? 'HTML' : list ? `${list.status}` : 'no answer']);
  } else {
    const where = short(list.url, host), size = list.text.length;
    rows.push([where, `${kilo(list.size)}, ${many(read.links.length, 'link')}`]);
    const poor = [];
    if (!read.title) poor.push('It does not begin with a title, a line such as "# Project".');
    if (!read.links.length) poor.push('It has no links in Markdown, such as "[Install](https://…): Every way to install it."');
    if (poor.length) add({ id: 'list-form', level: read.links.length ? 'better' : 'fix', rank: 700, title: `${where} is not written as agents expect it`, why: 'The form is short: a title, a sentence after ">", and lists of links under headings. Programs that split the file go by it.', fix: 'Write what is missing.', seen: poor, source: 'https://llmstxt.org' });
    else add({ id: 'list', level: 'good', title: `${where} lists ${many(read.links.length, 'link')}` });
    if (size > FITS) {
      add({ id: 'list-size', level: size > MOST ? 'fix' : 'better', rank: 600, title: `${where} is too long to be read at once: ${count(size)} characters`, why: `Agents cut a file off, some after ${count(MOST)} characters and many much earlier, and they are not told that something is missing. What stands at the end does not exist for them.`, fix: `Keep it below ${count(FITS)}. Give each large part of the docs a list of its own and let the first one lead to those, or make the descriptions shorter.`, source: SPEC });
    } else add({ id: 'list-size', level: 'good', title: `${where} is short enough to be read whole (${count(size)} characters)` });

    const own = read.links.filter((l) => /^https?:/.test(l.href) && sameSite(l.href, answer.url) && mayFollow(robots, l.href));
    const tried = await each(spread(own, most), 3, (l) => look(visit, l.href));
    const gone = tried.filter((t) => [404, 410].includes(t.status) || t.error === 'dns');
    const there = tried.filter((t) => t.status === 200);
    if (gone.length) add({ id: 'list-links', level: 'fix', rank: 850, title: `${start(many(gone.length, 'link'))} of the ${tried.length} we tried in ${where} ${gone.length === 1 ? 'leads' : 'lead'} nowhere`, why: 'An agent trusts this list more than its memory. It gives up or invents an answer when the page is not there.', fix: 'Write the list from the pages each time the site is built, and never by hand.', seen: gone.map((t) => `${t.status || 'no answer'}  ${short(t.address, host)}`) });
    else if (there.length) add({ id: 'list-links', level: 'good', title: `${start(many(there.length, 'link'))} from ${where} tried, all lead to a page` });
    if (there.length && !there.some((t) => /markdown|text\/plain/i.test(t.type))) {
      add({ id: 'list-markdown', level: markdown ? 'better' : 'note', rank: 300, title: `The links in ${where} lead to HTML`, why: 'The menus and the code around the text take up most of what an agent may read at once.', fix: markdown ? 'Your pages exist as Markdown already. Link to those addresses.' : 'When your pages exist as Markdown one day, link to those addresses.' });
    }
  }

  // Markdown
  const twinName = twin ? short(twin.url, host) : '';
  rows.push(['The page as Markdown', twin ? twinName : 'no address found'], ['The page, asked with Accept: text/markdown', byAccept ? 'Markdown' : asked ? 'HTML' : 'no answer']);
  if (!markdown) {
    add({ id: 'markdown', level: 'better', rank: 500, title: 'The page cannot be had as Markdown', why: `Agents turn HTML into text by themselves, and tabs, code and tables suffer. The same text as Markdown is much smaller: here the HTML has ${count(answer.size)} bytes for ${count(page.main.length || page.text.length)} characters of text.`, fix: 'Publish each page a second time with .md at the end of its address. Several docs tools do it, some with a plugin. Name it in the head of the page, so that nobody has to guess.', code: `<link rel="alternate" type="text/markdown" href="${twinsOf(url, page).at(-1)}">`, source: SPEC });
  } else {
    if (twin) add({ id: 'markdown', level: 'good', title: `The page is there as Markdown at ${twinName}` });
    else add({ id: 'markdown', level: 'better', rank: 350, title: 'The page has no address of its own as Markdown', why: 'It answers with Markdown when a program asks for that, but not all do. Many agents only try the address with .md at the end.', fix: 'Serve the same text at the address with .md at the end too.' });
    if (byAccept) {
      if (!/\baccept\b(?!-)/i.test(asked.headers.vary ?? '')) add({ id: 'vary', level: 'better', rank: 450, title: 'One address holds two things, and caches are not told', why: 'The server sends HTML or Markdown by what the program asks for. Without Vary: Accept, a cache in between may hand a reader the Markdown, or an agent the HTML.', fix: 'Send this header with both.', code: 'Vary: Accept' });
      else add({ id: 'accept', level: 'good', title: 'Programs that ask for Markdown get it at the address of the page' });
    } else add({ id: 'accept', level: 'note', rank: 100, title: 'Markdown does not come at the address of the page itself', why: 'Some coding agents say that they prefer Markdown (Accept: text/markdown). The server sends them HTML all the same.', fix: 'A rule in the host or the CDN can choose the Markdown file for this header. It adds to the .md addresses and does not replace them. When you do it, send Vary: Accept.' });
    const short_ = words(markdown.text) < words(page.main) * 0.5 && words(page.main) > 200;
    if (short_) add({ id: 'markdown-part', level: 'fix', rank: 650, title: `The Markdown has ${count(words(markdown.text))} words and the page ${count(words(page.main))}`, why: 'Something is lost on the way, often what stands in tabs, in components or in files that are included. Nobody notices, since no person reads the Markdown.', fix: 'Compare both once and look which component leaves nothing behind.' });
    if (/llms\.txt/i.test(markdown.text.slice(0, 3000))) add({ id: 'pointer', level: 'good', title: 'The Markdown says at its top where the list of all pages is' });
    else if (read) add({ id: 'pointer', level: 'better', rank: 250, title: 'The Markdown does not say where the list of all pages is', why: 'Agents often land on one page from a search and do not know that there is a list. Then they guess the next address.', fix: 'Put one line at the top of each Markdown page.', code: `> The list of all pages: ${list.url}`, source: SPEC });
  }

  // How long it is
  const length = markdown ? markdown.text.length : page.main.length || page.text.length;
  if (length > FITS) add({ id: 'page-size', level: length > MOST ? 'fix' : 'better', rank: 550, title: `The page is too long for one look: ${count(length)} characters`, why: `Many agents read up to about ${count(FITS)} characters of a page and the most patient ${count(MOST)}. The rest is cut off without a word.`, fix: 'Split the page by subject. For long reference pages, one page for each class or each command also gives people a better hit in search.', source: SPEC });
  else if (length > 200) add({ id: 'page-size', level: 'good', title: `The page fits into one look (${count(length)} characters)` });
  if (!markdown && page.beforeTitle > 4000 && page.beforeTitle > page.text.length * 0.35) {
    add({ id: 'begin', level: 'better', rank: 200, title: `${count(page.beforeTitle)} characters of menus come before the text`, why: 'When a tool turns the page into text it keeps the order, so an agent reads the whole sidebar first, and may be cut off before the text begins.', fix: 'Put the article before the sidebar in the HTML and place them with CSS, or offer the page as Markdown.' });
  }

  // What is not there
  if (lost?.status === 200) add({ id: 'agent-lost', level: 'fix', rank: 750, title: 'A wrong address is answered as if it were right', why: `We asked for ${short(missing, host)}, which cannot exist, and got 200 and not 404. An agent takes what it gets for the page it looked for.`, fix: 'Let the server answer 404 for addresses that do not exist. In apps that load every page by script, this is usually a rule that sends all addresses to index.html.' });
  else if (lost && lost.status === 404) {
    if (lost.size > 20000) add({ id: 'agent-lost', level: 'note', rank: 90, title: `The answer to a wrong address has ${kilo(lost.size)}`, why: 'An agent reads all of it to learn that the page is not there, and it makes such mistakes often.', fix: 'Send a few lines of text for addresses that end in .md: that the page is not there, and where the list of all pages is.' });
    else add({ id: 'agent-lost', level: 'good', title: 'A wrong address gets a clear 404' });
  }
  rows.push(['An address that does not exist', lost ? `${lost.status}, ${kilo(lost.size)}` : 'no answer']);

  // Extras
  const wholeThere = whole && whole.status === 200 && !isHtml(whole);
  rows.push(['/llms-full.txt, all text in one file', wholeThere ? kilo(Number(whole.headers['content-length']) || 0).replace('0 B', 'there') : 'none']);
  const hasSkills = isText(skills) && /^\s*[{[]/.test(skills.text), hasSkill = isText(skill), hasMcp = isText(mcp) && /^\s*\{/.test(mcp.text);
  rows.push(['A skill', hasSkills ? '/.well-known/agent-skills' : hasSkill ? '/skill.md' : 'none'], ['An MCP server that is announced', hasMcp ? '/.well-known/mcp.json' : 'none']);
  if (!hasSkills && !hasSkill && !hasMcp) {
    add({ id: 'extras', level: 'note', rank: 10, title: 'There is no skill and no MCP server', why: 'That is fine for most docs. A skill is a short text that people install in their coding agent, so that it knows your project before the first question. An MCP server lets an agent search the docs. Neither is found by itself: somebody has to add it.', fix: 'Begin with the list and the Markdown. A skill is worth it when agents make the same mistakes with your project again and again.' });
  }

  // Who is let in
  const { pathname } = url;
  const doors = BOTS.map(([name, who, why]) => ({ name, who, why, ...mayRead(robots, name, pathname) }));
  const shut = doors.filter((d) => !d.allowed && d.why !== 'training');
  if (shut.length) add({ id: 'doors', level: 'better', rank: 400, title: `robots.txt keeps out ${many(shut.length, 'program')} that would send people to you`, why: 'They fetch a page to answer a question, now, and name where the answer is from. That is another thing than collecting text for training, and it has names of its own.', fix: 'Allow these, and block only the ones for training when you want that.', seen: shut.map((d) => `${d.name}  ${cut(d.rule, 100)}`) });
  const doorRows = doors.map((d) => [d.name, d.who, PURPOSE[d.why], d.allowed ? 'may read' : 'is kept out']);
  return { findings: out, rows, doors: doorRows, list: read && { ...read, url: list.url } };
}

/** The whole test for the page about llms.txt and agents. */
export async function agents(visit, url, say) {
  say({ step: 'Loading the page' });
  const loaded = await loadPage(visit, url);
  const robots = await loadRobots(visit, loaded.url);
  const found = await lookForAgents({ visit, ...loaded, robots, say }, 8);
  const row = (name) => found.rows.find((r) => r[0].startsWith(name))?.[1] ?? '';
  say({ id: 'facts', kind: 'facts', address: loaded.answer.url, list: [
    { name: 'List of pages', value: found.list ? 'llms.txt' : 'none', note: found.list ? many(found.list.links.length, 'link') : 'no llms.txt found' },
    { name: 'As Markdown', value: row('The page as') === 'no address found' ? 'no' : 'yes', note: row('The page as') === 'no address found' ? 'no .md address' : 'at an address of its own' },
    { name: 'On request', value: row('The page, asked') === 'Markdown' ? 'Markdown' : 'HTML', note: 'for Accept: text/markdown' },
    { name: 'Without scripts', value: count(words(loaded.page.text)), note: 'words of text' },
  ] });
  const good = reportFindings(say, found.findings);
  say({ id: 'agents', kind: 'table', title: 'What an agent finds', columns: ['It asks for', 'It gets'], rows: found.rows });
  if (found.list?.links.length) say({ id: 'list', kind: 'table', title: `The start of ${short(found.list.url, loaded.host)}`, columns: ['Page', 'Address'], rows: found.list.links.slice(0, 8).map((l) => [cut(l.name, 80), short(l.href, loaded.host)]), note: found.list.summary ? `Its summary: ${cut(found.list.summary, 240)}` : 'It has no summary, a line that begins with >.' });
  say({ id: 'doors', kind: 'table', title: 'Who may read this page', columns: ['Name', 'From', 'What for', 'By robots.txt'], rows: found.doors, note: robots.there ? 'This is what the file asks for. A firewall may turn a program away all the same, which we cannot see: we do not pretend to be one of them.' : 'There is no robots.txt, so everybody may read everything.' });
  say({ id: 'good', kind: 'good', title: 'What is fine', list: good.map((f) => f.title) });
}
