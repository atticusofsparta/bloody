// Which addresses the checks may ask. Strangers type them in, so everything that is not a public
// website is refused, by its name here and by the numbers behind the name before each connection.
import { isIP } from 'node:net';

/** What went wrong, in words for the person who typed the address. `code` is for the page. */
export class Refused extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

/** Blocks of IPv4 that no public website is in: the registry of special addresses at IANA, multicast,
 *  what is reserved, and one address that Azure gives to its own machinery. */
const CLOSED_V4 = [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['168.63.129.16', 32], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.31.196.0', 24], ['192.52.193.0', 24], ['192.88.99.0', 24],
  ['192.168.0.0', 16], ['192.175.48.0', 24], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24],
  ['224.0.0.0', 4], ['240.0.0.0', 4],
].map(([base, bits]) => [number(base), bits]);

function number(v4) {
  return v4.split('.').reduce((sum, part) => sum * 256 + Number(part), 0);
}

/** The eight groups of an IPv6 address that `isIP` has accepted. */
function groups(v6) {
  let text = v6;
  const last = text.slice(text.lastIndexOf(':') + 1);
  if (last.includes('.')) {
    const n = number(last);
    text = text.slice(0, -last.length) + Math.floor(n / 65536).toString(16) + ':' + (n % 65536).toString(16);
  }
  const [head, tail] = text.split('::');
  const read = (part) => (part ? part.split(':').map((g) => parseInt(g, 16)) : []);
  if (tail === undefined) return read(head);
  const from = read(head), to = read(tail);
  return [...from, ...Array(8 - from.length - to.length).fill(0), ...to];
}

/** Whether `ip` is an address of the public internet. Anything that is not understood is not.
 *
 *  For IPv6 the question is turned around: only the block that is given to the public counts, less the
 *  parts of it with a purpose of their own. So loopback, link-local, private and multicast addresses are
 *  out, and so is every way to write an IPv4 address in IPv6 (mapped, translated, 6to4, Teredo). */
export function isPublic(ip) {
  const kind = isIP(ip);
  if (kind === 4) {
    const n = number(ip);
    return !CLOSED_V4.some(([base, bits]) => Math.floor(n / 2 ** (32 - bits)) === Math.floor(base / 2 ** (32 - bits)));
  }
  if (kind !== 6 || ip.includes('%')) return false;
  const [a, b] = groups(ip);
  if (a < 0x2000 || a > 0x3fff) return false;
  if (a === 0x2001 && (b < 0x0200 || b === 0x0db8)) return false;
  return a !== 0x2002 && !(a === 0x3fff && b < 0x1000);
}

/** The network an address of a visitor is in: itself for IPv4, and for IPv6 the part that one household or one
 *  server gets, since anybody has billions of the numbers in it. */
export function networkOf(ip) {
  const text = String(ip ?? '').trim();
  return isIP(text) === 6 && !text.includes('%') && !text.includes('.') ? groups(text).slice(0, 4).join(':') : text;
}

/** Names that lead to a computer nearby and not to a website. The check of the numbers would refuse
 *  most of them too. With this the answer can say why. */
const CLOSED_NAMES = ['localhost', 'local', 'localdomain', 'internal', 'intranet', 'lan', 'home', 'corp', 'private', 'test', 'invalid', 'onion', 'arpa'];

export const LONGEST = 2000;

/** Checks an address that is already a `URL`. Used for what somebody typed, and again for each address
 *  that a redirect or a page leads to. */
export function allow(url) {
  if (url.href.length > LONGEST) throw new Refused('address', 'This address is too long.');
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Refused('address', 'Only addresses that start with https:// or http:// can be tested.');
  if (url.username || url.password) throw new Refused('address', 'This address holds a user name or a password. Leave them out: only public pages can be tested.');
  const host = nameOf(url);
  if (isIP(host)) {
    if (!isPublic(host)) throw new Refused('private', 'This address leads into a private network. Only public pages can be tested.');
  } else {
    const labels = host.split('.');
    if (labels.length < 2 || CLOSED_NAMES.includes(labels.at(-1))) {
      throw new Refused('private', 'This name is not one of the public internet. A page on your own computer cannot be tested from here: publish it first, a preview is enough.');
    }
  }
  if (url.port) throw new Refused('port', 'This address names a port. Only the usual ones, 443 and 80, can be tested.');
  return url;
}

/** The host of an address as a name or a number, without brackets and without the dot at the end. */
export function nameOf(url) {
  return url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
}

/** The address in what somebody typed. `docs.example.com/guide` is enough. The part after `#` never
 *  reaches a server, so it is left out. */
export function readAddress(text) {
  const typed = String(text ?? '').trim();
  if (!typed) throw new Refused('address', 'Type the address of a page first, such as docs.example.com.');
  if (typed.length > LONGEST) throw new Refused('address', 'This address is too long.');
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(typed) ? typed : 'https://' + typed);
  } catch {
    throw new Refused('address', 'This is not an address of a page. It looks like docs.example.com/guide.');
  }
  url.hash = '';
  return allow(url);
}

/** The site an address belongs to, for the limits. There is no list of public suffixes here, so
 *  `docs.example.co.uk` counts as `example.co.uk` and `a.pages.dev` as `pages.dev`. */
export function siteOf(host) {
  if (isIP(host)) return host;
  const labels = host.split('.');
  const short = labels.length > 2 && labels.at(-1).length === 2 && labels.at(-2).length <= 3;
  return labels.slice(short ? -3 : -2).join('.');
}
