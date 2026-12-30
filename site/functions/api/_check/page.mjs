// What all tests begin with: the page itself, and the small words that reports are made of.
import { Refused, nameOf } from './address.mjs';
import { readPage, textOf } from './html.mjs';

export const kilo = (bytes) => (bytes < 1000 ? `${bytes} B` : bytes < 1e6 ? `${bytes < 1e4 ? (bytes / 1000).toFixed(1).replace('.0', '') : Math.round(bytes / 1000)} kB` : `${bytes < 1e7 ? (bytes / 1e6).toFixed(1).replace('.0', '') : Math.round(bytes / 1e6)} MB`);
export const time = (ms) => (ms < 995 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);
export const count = (n) => Math.round(n).toLocaleString('en-US');
export const many = (n, one, more = one + 's') => `${n <= 10 && Number.isInteger(n) ? ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] : count(n)} ${n === 1 ? one : more}`;
export const start = (text) => text.charAt(0).toUpperCase() + text.slice(1);
/** Somebody else's text, short enough for a report. */
export const cut = (text, most = 300) => { const s = String(text ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, ' ').trim(); return s.length > most ? s.slice(0, most - 1).trimEnd() + '…' : s; };

/** An address for people: without `https://`, and with its middle left out when it is long. */
export function short(address, host = '') {
  let text = address;
  try {
    const url = new URL(address);
    text = (nameOf(url) === host ? '' : url.host) + url.pathname + url.search;
  } catch { /* It is shown as it is. */ }
  return text.length > 90 ? text.slice(0, 44) + '…' + text.slice(-44) : text;
}

export const isHtml = (answer) => /html/i.test(answer.headers['content-type'] ?? '');

/** Why a page that was answered cannot be tested, if so. */
function closed(answer) {
  const { status, headers } = answer;
  if (status === 401) return new Refused('login', 'It asks for a password. Only pages that everybody can open can be tested.');
  if (status === 403 || status === 429 || (status === 503 && (headers['cf-mitigated'] || headers['retry-after']))) {
    return new Refused('blocked', `The site turns our request away (${status}). Something in front of it, such as a firewall, takes the test for an unwanted program. It may treat search engines and coding agents the same way.`);
  }
  if (status === 404 || status === 410) return new Refused('missing', `The server answers ${status}, which says that nothing is there.`);
  if (status >= 400) return new Refused('answer', `The server answers with an error (${status}).`);
  if (!isHtml(answer)) return new Refused('kind', `This address holds no page but ${cut(headers['content-type'] || 'something without a type', 60)}. Give the address of a page that people read.`);
  return null;
}

/** Loads and reads a page. A page that does nothing but send the reader on is followed too, twice at most. */
export async function loadPage(visit, url) {
  let hops = [];
  for (let turn = 0; ; turn++) {
    const answer = await visit.get(url, { accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5', keep: 5e6 });
    hops = [...hops, ...answer.hops];
    const no = closed(answer);
    if (no) throw no;
    const html = textOf(answer.body, answer.headers['content-type']);
    const page = readPage(html, answer.url);
    const on = page.metas.find((m) => m.name === 'refresh' && /^\s*[01]\s*;/.test(m.content));
    const to = on && /url\s*=\s*["']?([^"']+)/i.exec(on.content)?.[1];
    let next = null;
    try { next = to && new URL(to, answer.url); } catch { /* Then it is a page like others. */ }
    if (next && turn < 2 && next.href !== answer.url) {
      hops.push({ url: answer.url, status: 0, time: answer.time.total });
      url = next;
      continue;
    }
    return { answer, page, html, hops, url: new URL(answer.url), host: nameOf(new URL(answer.url)) };
  }
}

/** Runs `work` on each of `list`, `most` at a time, in order of the list. */
export async function each(list, most, work) {
  const out = new Array(list.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(most, list.length) }, async () => {
    while (next < list.length) {
      const i = next++;
      out[i] = await work(list[i], i);
    }
  }));
  return out;
}

/** Puts findings in order: what to fix, what would be better, what to know, each with the weightiest first. */
export function inOrder(findings) {
  const levels = ['fix', 'better', 'note', 'good'];
  return findings.filter(Boolean).sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level) || (b.rank ?? 0) - (a.rank ?? 0)).map(({ rank, ...f }) => f);
}

/** The part of a report with the findings, and the one with what is fine. */
export function reportFindings(say, findings, { id = 'findings', title = 'What to fix first', none = 'Nothing found that needs work.' } = {}) {
  const sorted = inOrder(findings);
  say({ id, kind: 'findings', title, none, list: sorted.filter((f) => f.level !== 'good') });
  return sorted.filter((f) => f.level === 'good');
}
