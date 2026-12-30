// The SEO test: what a search engine and a link preview find on a page of docs, whether they may keep it, and
// whether the links lead somewhere. It says what is there and what is missing. It does not say how a page
// ranks, since nobody outside a search engine can know that.
import { nameOf } from './address.mjs';
import { lookForAgents, loadRobots, small } from './agents.mjs';
import { words } from './html.mjs';
import { headOf, look, ownLinks, spread } from './links.mjs';
import { count, cut, each, isHtml, loadPage, many, reportFindings, short, start } from './page.mjs';
import { mayRead } from './robots.mjs';

const GENERAL = /^(introduction|intro|overview|getting started|get started|quick ?start|installation|install|setup|home|index|docs|documentation|welcome|guide|guides|configuration|usage|api|reference|faq)$/i;
const EMPTY_LINK = /^(here|click here|this|this page|this link|link|read more|more|learn more|see here|details)\.?$/i;

/** One address in the form in which two are compared: without `#`, and without the slash at the end. */
const same = (a) => { try { const u = new URL(a); u.hash = ''; return u.href.replace(/\/$/, ''); } catch { return a; } };

/** Reads a sitemap, or the list of sitemaps that a large site has, and looks for the page in it. */
async function loadSitemap(visit, robots, url) {
  const named = robots.sitemaps.map((s) => { try { return new URL(s, url).href; } catch { return ''; } }).filter(Boolean);
  const folder = '/' + (url.pathname.split('/')[1] ?? '');
  const places = named.length ? named.slice(0, 2) : [...new Set([url.origin + '/sitemap.xml', url.origin + folder.replace(/\/$/, '') + '/sitemap.xml'])];
  const read = (text) => [...text.matchAll(/<loc>\s*(?:<!\[CDATA\[\s*)?([^<\]\s]{1,2000})/gi)].map((m) => m[1].replace(/&amp;/g, '&'));
  const good = (a) => a && a.status === 200 && /<(urlset|sitemapindex)[\s>]/i.test(a.text);
  const wanted = same(url.href);
  for (const place of places) {
    const first = await small(visit, place, { keep: 8e6, limits: { fileWire: 4e6, fileUnpacked: 2e7 } });
    if (!good(first)) continue;
    let pages = read(first.text), whole = !first.cut, dated = /<lastmod>/i.test(first.text);
    const parts = /<sitemapindex[\s>]/i.test(first.text) ? pages : [];
    if (parts.length) {
      pages = [];
      const near = [...parts].sort((a, b) => Number(b.includes(folder + '/') || b.includes('docs')) - Number(a.includes(folder + '/') || a.includes('docs')));
      whole = parts.length <= 3;
      for (const part of near.slice(0, 3)) {
        const next = await small(visit, part, { keep: 8e6, limits: { fileWire: 4e6, fileUnpacked: 2e7 } });
        if (!good(next)) { whole = false; continue; }
        pages.push(...read(next.text));
        dated ||= /<lastmod>/i.test(next.text);
        if (pages.some((p) => same(p) === wanted)) break;
      }
    }
    return { url: first.url, parts: parts.length, pages: pages.length, holds: pages.some((p) => same(p) === wanted), whole, dated, named: named.length > 0 };
  }
  return null;
}

/** The kinds of things that the structured data of a page describes, and what cannot be read of it. */
function readData(blocks) {
  const kinds = new Set();
  let broken = 0;
  const go = (value, deep = 0) => {
    if (!value || typeof value !== 'object' || deep > 6 || kinds.size > 40) return;
    if (Array.isArray(value)) { for (const v of value.slice(0, 50)) go(v, deep + 1); return; }
    for (const kind of [value['@type']].flat()) if (typeof kind === 'string') kinds.add(cut(kind, 40));
    for (const v of Object.values(value)) go(v, deep + 1);
  };
  for (const block of blocks) {
    try { go(JSON.parse(block)); } catch { broken++; }
  }
  return { kinds: [...kinds], broken };
}

export async function seo(visit, url, say) {
  say({ step: 'Loading the page' });
  const loaded = await loadPage(visit, url);
  const { answer, page, hops, host } = loaded;
  const here = loaded.url;
  const out = [];
  const add = (finding) => out.push(finding);
  const meta = (name) => page.metas.find((m) => m.name === name)?.content ?? '';
  const title = page.titles[0] ?? '', description = meta('description');
  const h1 = page.headings.filter((h) => h.level === 1);
  const text = words(page.text);
  say({ id: 'facts', kind: 'facts', address: answer.url, list: [
    { name: 'Title', value: title ? `${title.length}` : 'none', note: title ? 'characters' : 'there is no title' },
    { name: 'Description', value: description ? `${description.length}` : 'none', note: description ? 'characters' : 'search engines pick a text' },
    { name: 'Headings', value: count(page.headings.length), note: h1.length === 1 ? 'one of them is the main one' : `${many(h1.length, 'main one')}` },
    { name: 'Text without scripts', value: count(text), note: 'words' },
  ] });
  say({ id: 'result', kind: 'result', title: 'In a search result', head: cut(title || answer.url, 120), address: here.host + decodeSafe(here.pathname), text: cut(description, 320), note: description ? 'Search engines show other words when they fit the question better.' : 'Without a description the engine takes some sentences from the page.' });

  say({ step: 'Reading robots.txt and the sitemap' });
  const robots = await loadRobots(visit, here);
  const og = Object.fromEntries(['title', 'description', 'image', 'url', 'type', 'site_name'].map((k) => [k, meta('og:' + k)]));
  const image = og.image || meta('twitter:image') || meta('twitter:image:src');
  let imageAddress = '';
  try { imageAddress = image ? new URL(image, answer.url).href : ''; } catch { /* No address. */ }
  const [sitemap, icon, plainHttp, wrong] = await Promise.all([
    loadSitemap(visit, robots, here),
    imageAddress ? look(visit, imageAddress) : null,
    here.protocol === 'https:' ? visit.get(`http://${here.host}${here.pathname}`, { method: 'HEAD', follow: false }).catch(() => null) : null,
    small(visit, new URL(here.pathname.replace(/\/[^/]*$/, '/') + 'no-such-page-5d1c', here)),
  ]);
  const seen = icon && icon.status === 200 && /^image\//i.test(icon.type);
  say({ id: 'card', kind: 'card', title: 'As a link in a chat', head: cut(og.title || title, 120), text: cut(og.description || description, 240), site: cut(og.site_name || here.host, 80), image: seen && icon.to.startsWith('https:') ? icon.to : '', note: seen ? '' : imageAddress ? 'The picture that the page names cannot be loaded.' : 'The page names no picture, so most apps show text alone.' });

  // Title, description, headings
  if (!title) add({ id: 'title', level: 'fix', rank: 1000, title: 'The page has no title', why: 'The title is the line people click in a search result, and the name of the tab.', fix: 'Give each page a title of its own. In most docs tools it is the title line at the top of the file.', code: '<title>Install the command line - Project</title>' });
  else if (GENERAL.test(title.trim())) add({ id: 'title', level: 'fix', rank: 700, title: `The title is only "${cut(title, 60)}"`, why: 'Thousands of docs have a page of that name. In a search result nobody sees whose it is.', fix: 'Add the name of the project to every title. Docs tools have a setting for it, called title template or site name. "Install the Shelter command line" says more than "Installation".' });
  else if (title.length > 65) add({ id: 'title', level: 'better', rank: 200, title: `The title has ${title.length} characters and will be cut off`, why: 'Search engines show about 60.', fix: 'Put what is special about this page first and the name of the project last, and leave out what stands in between, such as the name of the section.', seen: [cut(title, 200)] });
  else if (title.length < 15) add({ id: 'title', level: 'better', rank: 280, title: `The title is only "${cut(title, 60)}"`, why: 'There is room for about 60 characters. So short a title mostly names the project or the page, and not both, and leaves out the words that people search for.', fix: 'Say what the page is about and whose it is: "Command line for animal shelters - Shelter docs", not "Shelter".' });
  else add({ id: 'title', level: 'good', title: `The title fits: "${cut(title, 80)}"` });
  if (page.titles.length > 1) add({ id: 'titles', level: 'better', rank: 260, title: `The page has ${many(page.titles.length, 'title')}`, why: 'The first one counts, and it may not be the one you mean.', fix: 'Look for a plugin or a template that adds a second one.', seen: page.titles.map((t) => cut(t, 100)) });
  if (!description) add({ id: 'description', level: 'fix', rank: 600, title: 'The page has no description', why: 'It is the text under the title in a search result, and in the preview of a link. Without it an engine takes sentences from the page, in docs often from the sidebar or a warning.', fix: 'Write one sentence for each page: what the reader can do after reading it. In most docs tools it is the description line at the top of the file. It does not lift a page in the results. It helps people to choose it.', code: '<meta name="description" content="Install the command line on Linux, macOS and Windows, and check that it runs.">' });
  else if (description.length > 175) add({ id: 'description', level: 'better', rank: 120, title: `The description has ${description.length} characters`, why: 'About 155 are shown.', fix: 'Say the important thing in the first sentence.' });
  else if (description.length < 45) add({ id: 'description', level: 'better', rank: 130, title: `The description has only ${description.length} characters`, why: 'There is room for about 155, enough to say what the page answers and for whom.', fix: 'Name the things the page covers, in the words people search for.', seen: [cut(description, 100)] });
  else add({ id: 'description', level: 'good', title: `The description fits (${description.length} characters)` });
  if (!h1.length) add({ id: 'h1', level: 'better', rank: 320, title: 'The page has no main heading', why: 'Search engines and screen readers look for one h1 that names the page.', fix: 'Let the title at the top of the article be an h1. Some docs themes draw it as plain text.' });
  else if (h1.length > 1) add({ id: 'h1', level: 'better', rank: 160, title: `The page has ${many(h1.length, 'main heading')}`, why: 'It is allowed, but in docs it mostly means that the title is there twice, or that a "#" in the text should have been "##".', fix: 'Begin the headings in your text with ##, when the docs tool writes the title itself.', seen: h1.slice(0, 5).map((h) => cut(h.text, 100)) });
  else add({ id: 'h1', level: 'good', title: `One main heading: "${cut(h1[0].text, 80)}"` });
  const jumps = page.headings.filter((h, i) => i > 0 && h.level > page.headings[i - 1].level + 1 && h.level > 2);
  if (jumps.length) add({ id: 'steps', level: 'better', rank: 60, title: `${start(many(jumps.length, 'heading'))} ${jumps.length === 1 ? 'skips' : 'skip'} a level`, why: 'People who go from heading to heading with a screen reader think that a part is missing.', fix: 'Go down one level at a time, and choose a level for its meaning and not for its size.', seen: jumps.slice(0, 5).map((h) => `h${h.level}  ${cut(h.text, 80)}`) });

  // Indexing
  const rules = [...page.metas.filter((m) => m.name === 'robots' || m.name === 'googlebot').map((m) => m.content), answer.headers['x-robots-tag'] ?? ''].join(',').toLowerCase();
  const path = here.pathname + here.search;
  const google = mayRead(robots, 'Googlebot', path), bing = mayRead(robots, 'Bingbot', path);
  if (/\bnoindex\b|\bnone\b/.test(rules)) add({ id: 'noindex', level: 'fix', rank: 2000, title: 'The page tells search engines to leave it out (noindex)', why: 'It cannot appear in any search result as long as that stands there.', fix: 'If that is meant, as for a draft or an old version, all is well. If not, look for a robots line in the head, and for the header X-Robots-Tag, which hosts add to previews.', seen: [cut(rules.replace(/^,|,$/g, ''), 120)] });
  else if (!google.allowed || !bing.allowed) add({ id: 'robots', level: 'fix', rank: 1900, title: `robots.txt keeps ${!google.allowed ? 'Google' : 'Bing'} from reading this page`, why: 'The address can still appear in results, but without a title and a text, since the engine may not look.', fix: 'Take the rule out, or make it narrower. To keep a page out of search, use noindex and not robots.txt.', seen: [`Disallow: ${cut((!google.allowed ? google : bing).rule, 100)}`] });
  else add({ id: 'robots', level: 'good', title: 'Search engines may read the page and keep it' });
  if (robots.html) add({ id: 'robots-file', level: 'better', rank: 280, title: 'At /robots.txt there is a page of HTML', why: 'Programs ask there for rules and get your site instead.', fix: 'Publish a text file at that address, or let the server answer 404.', code: `User-agent: *\nAllow: /\n\nSitemap: ${here.origin}/sitemap.xml` });
  const canonicals = page.links.filter((l) => l.rel.includes('canonical'));
  const canonical = canonicals[0]?.href ?? '';
  const spots = [...new Set(canonicals.map((c) => c.href))];
  let original = null;
  if (!canonicals.length) add({ id: 'canonical', level: 'better', rank: 380, title: 'The page does not name its own address (canonical)', why: 'Docs are often reachable at several addresses: with and without a slash at the end, as /latest and as /v3, on a preview host. The engine then has to guess which one to show.', fix: 'Tell the docs tool the address of the site, and most write this line by themselves.', code: `<link rel="canonical" href="${here.origin}${here.pathname}">` });
  else if (spots.length > 1) add({ id: 'canonical', level: 'fix', rank: 800, title: 'The page names two different addresses as its own', why: 'When they disagree, an engine may ignore both.', fix: 'Look for a plugin or a template that adds a second one.', seen: spots.map((s) => cut(s, 200)) });
  else if (same(canonical) !== same(answer.url)) {
    original = await look(visit, canonical);
    const gone = [404, 410].includes(original.status);
    const toHost = canonical && nameOf(new URL(canonical)) !== host;
    add({ id: 'canonical', level: gone ? 'fix' : 'note', rank: gone ? 1500 : 500, title: gone ? 'The page names another address as the original, and nothing is there' : 'The page says that another address is the original', why: gone ? 'An engine is sent to a page that does not exist, and may drop both.' : 'An engine then shows the other one. For an old version of the docs that is right. For the current page it hides it.', fix: toHost ? 'Look at the address of the site in the settings of the docs tool. It may still be the one of a preview, or the domain before the last move.' : 'If this page should be found itself, let it name its own address.', seen: [`canonical  ${cut(canonical, 200)}`, `this page  ${cut(answer.url, 200)}`] });
  } else add({ id: 'canonical', level: 'good', title: 'The page names its own address (canonical)' });
  if (!sitemap) add({ id: 'sitemap', level: 'better', rank: 420, title: 'No sitemap found', why: 'With a list of all addresses, engines find new pages without following links. In docs many pages are linked only from a closed folder of the sidebar.', fix: 'Turn it on in the docs tool. It mostly needs the address of the site. Then name it in robots.txt.', code: `Sitemap: ${here.origin}/sitemap.xml` });
  else if (!sitemap.holds && sitemap.whole) add({ id: 'sitemap', level: 'better', rank: 440, title: `The page is not in the sitemap (${count(sitemap.pages)} addresses)`, why: 'Either it was forgotten, or the sitemap writes its address in another way, for example with a slash at the end.', fix: 'Write the sitemap with each build. Its addresses have to be the ones the pages name as their own.', seen: [short(sitemap.url)] });
  else {
    add({ id: 'sitemap', level: 'good', title: sitemap.holds ? `The page is in the sitemap${sitemap.parts ? '' : `, with ${count(Math.max(0, sitemap.pages - 1))} others`}` : `There is a sitemap, in ${count(sitemap.parts)} parts, of which we read three` });
    if (!sitemap.dated) add({ id: 'sitemap-days', level: 'note', rank: 40, title: 'The sitemap does not say when pages changed', why: 'With lastmod, an engine comes back sooner to pages that are new. A wrong date is worse than none: Google stops believing it.', fix: 'Let the docs tool take the day from Git. Its history has to be there when the site is built, and many build servers leave it out (a shallow clone).' });
  }
  if (sitemap && !sitemap.named) add({ id: 'sitemap-named', level: 'better', rank: 100, title: 'robots.txt does not name the sitemap', why: 'We found it at its usual place, but engines look for it in robots.txt. Without the line you have to hand it to each of them yourself.', fix: 'Add one line.', code: `Sitemap: ${sitemap.url}` });
  if (wrong?.status === 200 && isHtml(wrong)) add({ id: 'soft404', level: 'fix', rank: 750, title: 'Addresses that do not exist are answered as if they did', why: 'We asked for a page that cannot be there and got 200 and not 404. Engines call it a soft 404, spend their visits on it, and links that broke stay unnoticed.', fix: 'Let the host send your page for missing addresses with the status 404. In apps that load every page by script, a rule that sends all addresses to index.html is the usual cause.', seen: [short(wrong.url)] });
  else if (wrong && wrong.status === 404) add({ id: 'soft404', level: 'good', title: 'Addresses that do not exist get a 404' });
  if (here.protocol === 'http:') add({ id: 'https', level: 'fix', rank: 1600, title: 'The page is not served over https', why: 'Browsers mark it as not secure, and search engines prefer https.', fix: 'Get a certificate, which is free at most hosts, and send http on to https.' });
  else if (plainHttp && plainHttp.status === 200) add({ id: 'https', level: 'better', rank: 460, title: 'The page is there a second time without https', why: 'http and https are two addresses for the same page, and readers on the first one are not protected.', fix: 'Let the server send http on to https with a redirect (301 or 308).' });
  else add({ id: 'https', level: 'good', title: plainHttp ? 'http is sent on to https' : 'The page is served over https' });
  if (hops.length > 1 || hops.some((h) => h.status === 0)) add({ id: 'hops', level: 'better', rank: 240, title: `The address you typed is sent on ${many(hops.length, 'time')}`, why: 'Engines follow, but each step costs a visit, and a page that sends the reader on by itself is understood less well than a redirect of the server.', fix: 'Send old addresses to the last one in one step, with 301 or 308.', seen: [...hops.map((h) => `${h.status || 'page'}  ${short(h.url)}`), `200  ${short(answer.url)}`] });

  // Text, pictures, languages
  if (text < 40 && page.scripts.length) add({ id: 'text', level: 'fix', rank: 1700, title: text ? `Without JavaScript the page has ${many(text, 'word')}` : 'Without JavaScript the page is empty', why: 'Google runs scripts, though sometimes later. Many others do not: smaller engines, previews of links, and most AI products.', fix: 'Let the docs tool write the text into the HTML when it builds the site (static generation or prerendering).' });
  else add({ id: 'text', level: 'good', title: `The text is in the HTML (${count(text)} words)` });
  const mute = page.images.filter((i) => !i.alt);
  if (mute.length) add({ id: 'alt', level: 'better', rank: 180 + mute.length, title: `${start(many(mute.length, 'picture'))} without a description`, why: 'People who cannot see them, and engines, learn nothing of what is on a screenshot.', fix: 'Say in the alt text what the picture shows. In Markdown it stands between the brackets. For a picture that is only decoration, leave it empty but there: alt="".', code: '![The settings page with the "Tokens" tab open](/img/tokens.webp)', seen: mute.slice(0, 5).map((i) => short(i.src, host) || 'a picture inside the page') });
  if (!page.lang) add({ id: 'lang', level: 'better', rank: 300, title: 'The page does not say which language it is in', why: 'Screen readers choose their voice by it, and browsers offer to translate by it.', fix: 'Set the language in the docs tool.', code: '<html lang="en">' });
  else add({ id: 'lang', level: 'good', title: `The page says its language (${cut(page.lang, 20)})` });
  const languages = page.links.filter((l) => l.rel.includes('alternate') && l.hreflang);
  if (languages.length) {
    const self = languages.some((l) => same(l.href) === same(canonical || answer.url)), rest = languages.some((l) => l.hreflang.toLowerCase() === 'x-default');
    const odd = languages.filter((l) => !/^([a-z]{2,3}(-[a-z]{4})?(-([a-z]{2}|\d{3}))?|x-default)$/i.test(l.hreflang));
    if (!self) add({ id: 'hreflang', level: 'better', rank: 340, title: 'The list of languages leaves out this page', why: 'Each translation has to name all of them and itself. Otherwise engines do not trust the list.', fix: 'Let every page name every language, its own too.', seen: languages.slice(0, 6).map((l) => `${cut(l.hreflang, 20)}  ${short(l.href, host)}`) });
    else if (odd.length) add({ id: 'hreflang', level: 'better', rank: 330, title: `${start(many(odd.length, 'language'))} ${odd.length === 1 ? 'has' : 'have'} a code that engines do not know`, why: 'They read codes such as en, pt-BR or zh-Hant and skip others.', fix: 'Write the language first, then the country in two letters. Britain is GB and not UK.', seen: odd.slice(0, 6).map((l) => cut(l.hreflang, 40)) });
    else add({ id: 'hreflang', level: 'good', title: `The page names its ${many(new Set(languages.map((l) => l.hreflang.toLowerCase())).size - (rest ? 1 : 0), 'language')}` });
  }
  const loose = page.anchors.filter((a) => a.main && EMPTY_LINK.test(a.text));
  if (loose.length > 1) add({ id: 'link-text', level: 'better', rank: 70, title: `${start(many(loose.length, 'link'))} in the text ${loose.length === 1 ? 'says' : 'say'} only "${cut(loose[0].text, 20)}"`, why: 'The words of a link tell engines and people with screen readers what is behind it.', fix: 'Put the link on the words that name the page: "see the list of all settings", not "click here".' });

  // Previews
  const lacks = ['title', 'description', 'image'].filter((k) => !og[k] && !(k === 'image' && image));
  if (lacks.length === 3) add({ id: 'og', level: 'better', rank: 360, title: 'The page has no Open Graph lines', why: 'Chats, forums and social networks take the preview of a link from them. Without them a link to your docs is a bare address or a guess.', fix: 'Turn them on in the docs tool, or put these into the head.', code: `<meta property="og:title" content="${cut(title, 60).replace(/"/g, '&quot;')}">\n<meta property="og:description" content="…">\n<meta property="og:image" content="${here.origin}/card.png">\n<meta name="twitter:card" content="summary_large_image">` });
  else if (lacks.length) add({ id: 'og', level: 'better', rank: 150, title: `The preview of a link lacks ${lacks.map((k) => ({ title: 'a title', description: 'a text', image: 'a picture' })[k]).join(' and ')}`, why: 'Chats and social networks take it from the Open Graph lines in the head.', fix: 'Add what is missing. One picture for the whole site is enough to begin with, 1200 by 630 pixels.', code: lacks.map((k) => `<meta property="og:${k}" content="…">`).join('\n') });
  else add({ id: 'og', level: 'good', title: 'The preview of a link has a title, a text and a picture' });
  if (image && !/^https?:\/\//i.test(image)) add({ id: 'og-image', level: 'fix', rank: 410, title: 'The address of the preview picture is not a whole one', why: 'Most apps do not know which site it belongs to and show none.', fix: 'Write it with https:// and the domain. Docs tools need the address of the site in their settings for that.', seen: [cut(image, 200)] });
  else if (imageAddress && !seen) add({ id: 'og-image', level: 'fix', rank: 400, title: 'The preview picture cannot be loaded', why: 'Every link to this page is shown without it.', fix: 'Correct the address, or publish the file there.', seen: [`${icon?.status || 'no answer'}  ${short(imageAddress, host)}`] });
  if (og.url && same(og.url) !== same(canonical || answer.url)) add({ id: 'og-url', level: 'note', rank: 110, title: 'The preview names another address than the page', why: 'Shares are counted for the address in og:url, and some apps open that one.', fix: 'Give both the same address.', seen: [`og:url  ${cut(og.url, 200)}`] });
  const data = readData(page.data);
  if (data.broken) add({ id: 'data', level: 'fix', rank: 390, title: 'The structured data cannot be read', why: 'It is not correct JSON, so engines skip all of it.', fix: 'Build it with a JSON function and not by joining texts. A quotation mark in a title is the usual cause.' });
  else if (data.kinds.length) add({ id: 'data', level: 'good', title: `Structured data: ${data.kinds.slice(0, 6).join(', ')}` });
  else add({ id: 'data', level: 'note', rank: 80, title: 'The page has no structured data', why: 'It does not lift a page. For docs one kind can be seen: with BreadcrumbList, a result can show the path to the page in place of its address.', fix: 'Turn on breadcrumbs as JSON-LD when your docs tool has them. Say only what people can see on the page.' });
  if (!page.links.some((l) => /(^|\s)icon(\s|$)/.test(l.rel.join(' ')))) add({ id: 'icon', level: 'better', rank: 50, title: 'The page names no icon', why: 'Search results on phones and browser tabs show it beside the name of the site.', fix: 'Add a square picture of 48 pixels or more, best as SVG with an ICO beside it.', code: '<link rel="icon" href="/favicon.svg" type="image/svg+xml">' });

  // Links
  say({ step: 'Trying some of its links' });
  const links = ownLinks(page, here, robots.there ? robots : null);
  const chosen = spread(links, 8);
  const tried = await each(chosen, 3, (address, i) => look(visit, address, { head: i < 4 }));
  const dead = tried.filter((t) => [404, 410].includes(t.status));
  if (dead.length) add({ id: 'links', level: 'fix', rank: 850, title: `${start(many(dead.length, 'link'))} of the ${tried.length} we tried ${dead.length === 1 ? 'leads' : 'lead'} nowhere`, why: 'Readers give up at such a link, and engines stop there too. We tried only a few, so there may be more.', fix: 'Let the build of your docs fail when a link leads nowhere. Most docs tools have a check for it, sometimes turned off. Send old addresses of pages that moved on to the new ones.', seen: dead.map((t) => `${t.status}  ${short(t.address, host)}`) });
  else if (tried.some((t) => t.status === 200)) add({ id: 'links', level: 'good', title: `${start(many(tried.filter((t) => t.status === 200).length, 'link'))} of the page tried, all lead to a page` });
  const moved = tried.filter((t) => t.status === 200 && t.hops.length);
  if (moved.length > 1) add({ id: 'links-moved', level: 'better', rank: 140, title: `${start(many(moved.length, 'link'))} of the ${tried.length} we tried lead to an address that sends the reader on`, why: 'It works, but each click takes a trip more, and engines see an address that is not the real one.', fix: 'Often it is only the slash at the end. Choose one form in the docs tool and in the host, the same in both.', seen: moved.slice(0, 4).map((t) => `${short(t.address, host)}  to  ${short(t.to, host)}`) });
  const targets = page.anchors.filter((a) => /^#./.test(a.href) && a.href !== '#top');
  const lost = [...new Set(targets.map((a) => a.href))].filter((h) => { const id = h.slice(1); return !page.ids.has(id) && !page.ids.has(decodeSafe(id)); });
  if (lost.length && text >= 40) add({ id: 'anchors', level: 'better', rank: 220, title: `${start(many(lost.length, 'link'))} to a part of this page ${lost.length === 1 ? 'finds' : 'find'} nothing`, why: 'The heading was renamed, or its id is only made by a script. The reader stays where they are and does not know why.', fix: 'Give headings that others link to an id of their own, one that does not change with the words.', seen: lost.slice(0, 6).map((h) => cut(h, 100)) });
  const others = tried.map(headOf).filter(Boolean);
  const alike = others.filter((o) => description && o.description === description);
  if (others.length > 1 && alike.length > 1 && alike.length === others.length) add({ id: 'alike', level: 'fix', rank: 620, title: 'Other pages have the same description', why: 'We looked at some of the pages this one links to, and all say the same about themselves. It is the text of the whole site, and tells nobody what a page is about. Engines then ignore it.', fix: 'Use the general text only for the first page. Give the others a sentence of their own, or none.', seen: [cut(description, 160)] });
  const titled = others.filter((o) => title && o.title === title);
  if (titled.length > 1) add({ id: 'alike-title', level: 'fix', rank: 780, title: 'Other pages have the same title', why: 'In a search result, and in a row of tabs, they cannot be told apart.', fix: 'Take the title of each page from its own text.', seen: [cut(title, 160)] });
  const pointing = others.filter((o) => canonical && same(o.canonical) === same(canonical));
  if (others.length > 1 && pointing.length === others.length) add({ id: 'alike-canonical', level: 'fix', rank: 1800, title: 'All pages name the same address as the original', why: 'An engine then keeps that one page and drops all others.', fix: 'The canonical address stands in the template as a fixed text. Let the docs tool write the address of each page.', seen: [cut(canonical, 200)] });

  const good = reportFindings(say, out);
  // The agents have a part of their own.
  const agents = await lookForAgents({ visit, ...loaded, robots, say }, 3);
  const twice = new Set(['agent-text', 'agent-lost']);
  const fine = reportFindings(say, agents.findings.filter((f) => !(twice.has(f.id) && f.level !== 'good')), { id: 'agent-findings', title: 'Ready for coding agents', none: 'Agents find a list of the pages, get Markdown, and can read this page at once.' });
  say({ id: 'agents', kind: 'table', title: 'What an agent finds', columns: ['It asks for', 'It gets'], rows: agents.rows });
  say({ id: 'read', kind: 'table', title: 'What we read', columns: ['What', 'On the page'], rows: [
    ['Title', cut(title, 200) || 'none'], ['Description', cut(description, 320) || 'none'], ['Canonical', cut(canonical, 200) || 'none'], ['Robots', cut(rules.replace(/^,+|,+$/g, ''), 120) || 'nothing said, so all is allowed'],
    ['Sitemap', sitemap ? short(sitemap.url) : 'none'], ['og:title', cut(og.title, 200) || 'none'], ['og:description', cut(og.description, 320) || 'none'], ['og:image', cut(image, 200) || 'none'], ['Structured data', data.kinds.join(', ') || 'none'],
    ['Languages', languages.map((l) => cut(l.hreflang, 20)).slice(0, 20).join(', ') || cut(page.lang, 20) || 'none'],
  ] });
  if (page.headings.length) say({ id: 'outline', kind: 'outline', title: 'Headings', list: page.headings.slice(0, 60).map((h) => ({ level: h.level, text: cut(h.text, 120) })), more: Math.max(0, page.headings.length - 60) });
  say({ id: 'good', kind: 'good', title: 'What is fine', list: [...good, ...fine].map((f) => f.title) });
}

function decodeSafe(text) {
  try { return decodeURIComponent(text); } catch { return text; }
}
