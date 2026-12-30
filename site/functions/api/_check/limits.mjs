// How often the checks may be used. All of it is in the memory of one running copy of the function, and
// is gone when that copy ends.
//
// What this can do: stop one visitor, or many through the same copy, from sending request after request to
// one site. What it cannot do: count over several copies. A host starts more of them under load and in more
// than one region, and each begins with nothing. The host's own firewall has to hold the outer limit: see
// the README of this folder.
import { createHmac, randomBytes } from 'node:crypto';
import { networkOf, siteOf } from './address.mjs';

const MINUTE = 60000;

/** Counts what happened under a name in the last while. Holds at most `most` names, and forgets the ones that
 *  were quiet the longest. */
export class Window {
  constructor(count, time, { most = 5000, now = Date.now } = {}) {
    Object.assign(this, { count, time, most, now, seen: new Map() });
  }

  /** How long to wait before `name` may do it again, in milliseconds. 0 when it may now. */
  wait(name) {
    const times = this.#recent(name);
    return times.length < this.count ? 0 : times[0] + this.time - this.now();
  }

  add(name) {
    const times = this.#recent(name);
    times.push(this.now());
    this.seen.delete(name);
    this.seen.set(name, times);
    if (this.seen.size > this.most) this.seen.delete(this.seen.keys().next().value);
  }

  /** Lets go of every name whose time is over. */
  forget() {
    for (const name of this.seen.keys()) if (!this.#recent(name).length) this.seen.delete(name);
    return this.seen.size;
  }

  #recent(name) {
    const since = this.now() - this.time;
    return (this.seen.get(name) ?? []).filter((t) => t > since);
  }
}

export const RULES = {
  visitorMinute: 8, visitorHour: 60, hostMinute: 6, siteMinute: 20, filesMinute: 150,
  atOnce: 8, atOnceVisitor: 2, cacheTime: 5 * MINUTE, cacheMost: 60,
};

export class Limits {
  constructor({ rules = {}, now = Date.now } = {}) {
    const r = (this.rules = { ...RULES, ...rules });
    this.now = now;
    this.visitors = [new Window(r.visitorMinute, MINUTE, { now }), new Window(r.visitorHour, 60 * MINUTE, { now })];
    this.hosts = new Window(r.hostMinute, MINUTE, { now });
    this.sites = new Window(r.siteMinute, MINUTE, { now });
    this.files = new Window(r.filesMinute, MINUTE, { now, most: 1000 });
    this.running = new Map();
    this.kept = new Map();
    this.secret = randomBytes(32);
  }

  /** Lets go of all whose time is over. It is done once a minute, as long as something is remembered. */
  forget() {
    let left = 0;
    for (const w of [...this.visitors, this.hosts, this.sites, this.files]) left += w.forget();
    for (const key of [...this.kept.keys()]) if (this.cached(key)) left++;
    return left;
  }

  #forgetLater() {
    this.clock ??= setTimeout(() => { this.clock = null; if (this.forget()) this.#forgetLater(); }, MINUTE).unref();
  }

  /** A name for a visitor that says nothing about them: their address mixed with a secret that ends with this
   *  copy of the function. One IPv6 network counts as one visitor. */
  visitor(ip) {
    return createHmac('sha256', this.secret).update(networkOf(ip)).digest('base64').slice(0, 16);
  }

  /** Lets a test begin or says why not: how long to wait, and in which words. */
  begin(visitor, host) {
    const mine = this.running.get(visitor) ?? 0;
    const all = [...this.running.values()].reduce((a, b) => a + b, 0);
    if (mine >= this.rules.atOnceVisitor) return { wait: 10000, message: 'Two of your tests are still running. Wait until one of them has ended.' };
    if (all >= this.rules.atOnce) return { wait: 15000, message: 'Many tests are running right now. Try again in a moment.' };
    const own = Math.max(...this.visitors.map((w) => w.wait(visitor)));
    if (own > 0) return { wait: own, message: `You have run many tests in a short time. You can go on in ${inWords(own)}.` };
    const theirs = Math.max(this.hosts.wait(host), this.sites.wait(siteOf(host)));
    if (theirs > 0) return { wait: theirs, message: `This site has been tested a lot in the last minute, and we do not want to be a burden to it. Try again in ${inWords(theirs)}.` };
    for (const w of this.visitors) w.add(visitor);
    this.hosts.add(host);
    this.sites.add(siteOf(host));
    this.running.set(visitor, mine + 1);
    this.#forgetLater();
    return { wait: 0 };
  }

  end(visitor) {
    const left = (this.running.get(visitor) ?? 1) - 1;
    if (left > 0) this.running.set(visitor, left);
    else this.running.delete(visitor);
  }

  /** Whether one more request may go to `host`, over all tests. */
  ask(host) {
    if (this.files.wait(host) > 0) return false;
    this.files.add(host);
    return true;
  }

  /** The answer of a test that ended a short time ago. */
  cached(key) {
    const found = this.kept.get(key);
    if (!found || found.until < this.now()) {
      this.kept.delete(key);
      return null;
    }
    return found.value;
  }

  keep(key, value) {
    this.kept.delete(key);
    this.kept.set(key, { value, until: this.now() + this.rules.cacheTime });
    if (this.kept.size > this.rules.cacheMost) this.kept.delete(this.kept.keys().next().value);
  }
}

function inWords(ms) {
  const seconds = Math.max(1, Math.ceil(ms / 1000));
  return seconds < 90 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minutes`;
}
