// Looks at a few other addresses of a site: whether they are there, and what they say about themselves.
// Unlike the address that a person typed, nobody asked for these by name, so robots.txt decides.
import { nameOf, siteOf } from './address.mjs';
import { readPage, textOf } from './html.mjs';
import { mayRead } from './robots.mjs';

/** The name that a site can use in its robots.txt to keep the checks from following links. */
export const ROBOT = 'BloodyDocsTools';

/** Asks whether an address is there, with as little as possible. Some servers answer HEAD with an error
 *  although the page is fine, so a bad answer is asked for once more in the usual way. */
export async function look(visit, address, { head = false } = {}) {
  try {
    let answer = head ? null : await visit.get(address, { method: 'HEAD' });
    if (head || answer.status >= 400) answer = await visit.get(address, { accept: 'text/html,text/markdown;q=0.9,*/*;q=0.5', keep: 150000, limits: { fileWire: 300000 } });
    return { address, status: answer.status, type: answer.headers['content-type'] ?? '', to: answer.url, hops: answer.hops, body: answer.body, headers: answer.headers };
  } catch (error) {
    if (visit.stopped.signal.aborted) throw error;
    return { address, status: 0, type: '', hops: [], error: error.code };
  }
}

/** `most` of `list`, spread evenly over it. */
export function spread(list, most) {
  if (list.length <= most) return list;
  return Array.from({ length: most }, (_, i) => list[Math.floor((i * list.length) / most)]);
}

/** Whether robots.txt lets the checks follow a link. */
export function mayFollow(robots, address) {
  const { pathname, search } = new URL(address);
  return !robots || mayRead(robots, ROBOT, pathname + search).allowed;
}

/** The addresses that a page of docs links to on its own site, the text before the menus. */
export function ownLinks(page, url, robots) {
  const here = url.href.replace(/#.*/, '');
  const found = new Map();
  for (const a of [...page.anchors.filter((a) => a.main), ...page.anchors]) {
    if (!/^https?:/.test(a.to)) continue;
    const to = new URL(a.to);
    to.hash = '';
    if (nameOf(to) !== nameOf(url) || to.href === here || found.has(to.href)) continue;
    // Addresses that do something, and files that are no pages.
    if (/logout|signout|delete|\/api\//i.test(to.pathname) || /\.(zip|gz|tgz|exe|dmg|msi|pdf|png|jpe?g|gif|svg|webp|mp4|json|xml)$/i.test(to.pathname)) continue;
    if (mayFollow(robots, to.href)) found.set(to.href, a);
  }
  return [...found.keys()];
}

/** What another page says about itself in its head. */
export function headOf(found) {
  if (!found.body || !/html/i.test(found.type)) return null;
  const page = readPage(textOf(found.body, found.type), found.to);
  return { title: page.titles[0] ?? '', description: page.metas.find((m) => m.name === 'description')?.content ?? '', canonical: page.links.find((l) => l.rel.includes('canonical'))?.href ?? '' };
}

export const sameSite = (a, b) => siteOf(nameOf(new URL(a))) === siteOf(nameOf(new URL(b)));
