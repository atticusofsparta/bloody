// Asks for the files of a site, for one test. It connects to exactly the address that it has checked, and
// it stops at its limits: time, bytes as sent, bytes unpacked, redirects and the number of requests.
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import tls from 'node:tls';
import zlib from 'node:zlib';
import { isIP } from 'node:net';
import { Refused, allow, isPublic, nameOf } from './address.mjs';

/** Says who asks, and where it is explained. `gzip` is there for Google's servers, which pack a file only for
 *  programs that name it here too. */
export const AGENT = 'Mozilla/5.0 (compatible; BloodyDocsTools/1.0; gzip; +https://bloodydocs.com/tools)';

export const LIMITS = {
  /** For one test. */
  requests: 70, wire: 25e6, unpacked: 80e6, time: 25000,
  /** For one file. */
  fileWire: 6e6, fileUnpacked: 25e6, fileTime: 9000,
  redirects: 5,
};

/** All addresses behind a name, from the name servers. `/etc/hosts` has no say in it. */
export function systemResolver() {
  const own = new dns.promises.Resolver({ timeout: 2000, tries: 2 });
  return async (host) => {
    const [four, six] = await Promise.allSettled([own.resolve4(host), own.resolve6(host)]);
    const found = [...(four.value ?? []), ...(six.value ?? [])];
    if (found.length) return found;
    const why = four.reason?.code ?? six.reason?.code;
    // Some computers have no name server that can be asked directly.
    if (why === 'ECONNREFUSED') return (await dns.promises.lookup(host, { all: true })).map((a) => a.address);
    throw four.reason ?? six.reason ?? Object.assign(new Error('no address'), { code: 'ENODATA' });
  };
}

const PLAIN = {
  ENOTFOUND: ['dns', 'There is no website with this name. Is it spelled right?'],
  ENODATA: ['dns', 'This name exists, but no website is behind it.'],
  ESERVFAIL: ['dns', 'The name servers of this site give no answer.'],
  ETIMEOUT: ['dns', 'The name servers of this site give no answer.'],
  ECONNREFUSED: ['connect', 'The server refuses the connection.'],
  ECONNRESET: ['connect', 'The server broke off the connection.'],
  EPIPE: ['connect', 'The server broke off the connection.'],
  ETIMEDOUT: ['slow', 'The server cannot be reached.'],
  EHOSTUNREACH: ['connect', 'The server cannot be reached.'],
  ENETUNREACH: ['connect', 'The server cannot be reached from here.'],
  CERT_HAS_EXPIRED: ['tls', 'The certificate of this site has expired. Browsers show a warning and not the page.'],
  ERR_TLS_CERT_ALTNAME_INVALID: ['tls', 'The certificate of this site is made out for another name. Browsers show a warning and not the page.'],
  DEPTH_ZERO_SELF_SIGNED_CERT: ['tls', 'This site has signed its certificate itself. Browsers show a warning and not the page.'],
  SELF_SIGNED_CERT_IN_CHAIN: ['tls', 'The certificate of this site is signed by nobody that browsers know.'],
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: ['tls', 'The server leaves out a part of its certificate, the one in between. Some browsers and most programs cannot open the site.'],
  UNABLE_TO_GET_ISSUER_CERT_LOCALLY: ['tls', 'The certificate of this site is signed by nobody that browsers know.'],
  HPE_HEADER_OVERFLOW: ['answer', 'The server sends more than 32 kB of headers.'],
};

/** An error of the network in words. What it was called stays out of the answer. */
export function plain(error) {
  if (error instanceof Refused) return error;
  const known = PLAIN[error?.code];
  if (known) return new Refused(...known);
  if (/^(ERR_SSL|EPROTO|ERR_TLS)/.test(error?.code ?? '')) return new Refused('tls', 'No safe connection to this server is possible: it answers https in a way that cannot be read.');
  if (/^HPE_/.test(error?.code ?? '')) return new Refused('answer', 'The server answers with something that is not HTTP.');
  return new Refused('connect', 'The server cannot be reached.');
}

const now = () => performance.now();
const REDIRECTS = [301, 302, 303, 307, 308];

/** The requests of one test. Each name is looked up once, and its answer holds until the end. */
export class Visit {
  /** `options` are for the tests: `resolve` finds the addresses of a name, `dial` says where the connection
   *  to an address that has been checked really goes, `ca` is who signs certificates, `limits` are other
   *  limits, and `ask` is told each host before it is asked and may say no. */
  constructor(options = {}) {
    this.limits = { ...LIMITS, ...options.limits };
    this.resolve = options.resolve ?? systemResolver();
    this.dial = options.dial;
    this.ask = options.ask ?? (() => true);
    this.ca = options.ca;
    this.places = new Map();
    this.requests = 0;
    this.wire = 0;
    this.unpacked = 0;
    const agent = { keepAlive: true, maxSockets: 6, maxFreeSockets: 6 };
    this.agents = { 'http:': new http.Agent(agent), 'https:': new https.Agent(agent) };
    this.stopped = new AbortController();
    this.clock = setTimeout(() => this.stop(new Refused('slow', 'The site takes too long. The test stops after 25 seconds.')), this.limits.time);
  }

  /** Ends everything that is still running. */
  stop(why) {
    if (!this.stopped.signal.aborted) this.stopped.abort(why ?? new Refused('stopped', 'The test was stopped.'));
  }

  close() {
    clearTimeout(this.clock);
    this.stop();
    for (const agent of Object.values(this.agents)) agent.destroy();
  }

  /** The one address that a name stands for in this test. When one of its addresses is not public the name
   *  is refused, whatever the others are. */
  place(host) {
    let found = this.places.get(host);
    if (!found) {
      found = this.#look(host);
      found.catch(() => {});
      this.places.set(host, found);
    }
    return found;
  }

  async #look(host) {
    const from = now();
    const all = isIP(host) ? [host] : await this.resolve(host);
    if (!all.length) throw new Refused('dns', 'This name exists, but no website is behind it.');
    if (!all.every(isPublic)) throw new Refused('private', 'This name leads into a private network. Only public pages can be tested.');
    const ip = all.find((a) => isIP(a) === 4) ?? all[0];
    return { ip, time: now() - from };
  }

  #count(host) {
    if (this.stopped.signal.aborted) throw this.stopped.signal.reason;
    if (++this.requests > this.limits.requests) throw new Refused('budget', 'This test has used up its requests.');
    if (this.wire > this.limits.wire || this.unpacked > this.limits.unpacked) throw new Refused('budget', 'This test has loaded as much as it may.');
    if (!this.ask(host)) throw new Refused('busy', 'This site has been tested a lot in the last minute. Try again in a minute.');
  }

  /** Asks for `address` and follows its redirects, each checked like the first address. Options: `method`,
   *  `accept`, `headers`, `keep` for how many bytes of the text to hold, `limits`, and `follow: false`. */
  async get(address, options = {}) {
    let url = address instanceof URL ? address : new URL(address);
    const hops = [];
    for (;;) {
      allow(url);
      const answer = await this.#once(url, options);
      const to = answer.headers.location;
      if (!REDIRECTS.includes(answer.status) || !to || options.follow === false) return { ...answer, hops };
      hops.push({ url: url.href, status: answer.status, time: answer.time.total });
      if (hops.length > this.limits.redirects) throw new Refused('redirects', `This address sends the visitor on more than ${this.limits.redirects} times, perhaps in a circle.`);
      try {
        url = new URL(to, url);
      } catch {
        throw new Refused('redirects', 'This address sends the visitor on to something that is not an address.');
      }
      url.hash = '';
    }
  }

  async #once(url, options, again = false) {
    const host = nameOf(url);
    this.#count(host);
    const limits = { ...this.limits, ...options.limits };
    const from = now();
    const late = new AbortController();
    const clock = setTimeout(() => late.abort(new Refused('slow', 'The server takes too long to answer.')), limits.fileTime);
    const signal = AbortSignal.any([late.signal, this.stopped.signal]);
    try {
      const place = await orStop(this.place(host), signal);
      return await this.#ask(url, host, place, options, limits, signal, from);
    } catch (error) {
      if (signal.aborted) throw signal.reason;
      // A server may close a kept connection just when it is used again. That says nothing about the site.
      if (error.reused && !again) return this.#once(url, options, true);
      throw plain(error);
    } finally {
      clearTimeout(clock);
    }
  }

  #ask(url, host, place, options, limits, signal, from) {
    const safe = url.protocol === 'https:';
    const port = safe ? 443 : 80;
    const goal = this.dial?.({ ip: place.ip, port }) ?? { ip: place.ip, port };
    const time = { dns: place.time, connect: 0, tls: 0, wait: 0, load: 0, total: 0 };
    return new Promise((done, fail) => {
      const asked = (safe ? https : http).request({
        // The number and not the name, so that nothing looks the name up a second time.
        host: goal.ip, port: goal.port, method: options.method ?? 'GET', path: url.pathname + url.search,
        agent: this.agents[url.protocol], signal, maxHeaderSize: 32768, setHost: false,
        ...(safe && { servername: isIP(host) ? '' : host, rejectUnauthorized: true, ca: this.ca, ALPNProtocols: ['http/1.1'] }),
        headers: { Host: url.host, 'User-Agent': AGENT, Accept: options.accept ?? '*/*', 'Accept-Encoding': 'gzip, deflate, br', 'Accept-Language': 'en', ...options.headers },
      });
      let sent = now();
      asked.on('socket', (socket) => {
        if (!socket.connecting) { sent = now(); return; }
        const begun = now();
        socket.once('connect', () => {
          if (plainNumber(socket.remoteAddress) !== plainNumber(goal.ip)) asked.destroy(new Refused('private', 'The connection went somewhere else.'));
          time.connect = now() - begun;
          sent = now();
          if (safe) socket.once('secureConnect', () => { time.tls = now() - sent; sent = now(); });
        });
      });
      asked.on('error', (error) => fail(Object.assign(error, { reused: asked.reusedSocket && error.code === 'ECONNRESET' })));
      asked.on('response', (answer) => {
        time.wait = now() - sent;
        const first = now();
        this.#read(answer, options, limits, signal).then((body) => {
          time.load = now() - first;
          time.total = now() - from;
          done({ url: url.href, status: answer.statusCode, headers: oneEach(answer.headers), time, ip: place.ip, ...body });
        }, fail);
      });
      asked.end();
    });
  }

  /** Counts a body, unpacks it, and keeps the first `keep` bytes. What goes over a limit is cut off there
   *  and says so in `cut`, so a small file that unpacks to a huge one ends early. */
  #read(answer, options, limits, signal) {
    const how = (answer.headers['content-encoding'] ?? '').trim().toLowerCase();
    const unpack = { gzip: zlib.createGunzip, 'x-gzip': zlib.createGunzip, deflate: zlib.createInflate, br: zlib.createBrotliDecompress }[how]?.();
    const out = { sent: 0, size: 0, encoding: unpack ? how.replace('x-', '') : '', cut: '', body: null };
    const kept = [];
    let room = options.keep ?? 0;
    return new Promise((done, fail) => {
      let over = false;
      const end = (error) => {
        if (over) return;
        over = true;
        answer.off('data', take);
        if (error || out.cut || !answer.complete) answer.destroy();
        unpack?.destroy();
        if (error) return fail(error);
        if (options.keep) out.body = Buffer.concat(kept);
        done(out);
      };
      const count = (piece) => {
        out.size += piece.length;
        this.unpacked += piece.length;
        if (room > 0) {
          const part = piece.subarray(0, room);
          kept.push(part);
          room -= part.length;
        }
        if (out.size > limits.fileUnpacked || this.unpacked > limits.unpacked) { out.cut = 'unpacked'; end(); }
      };
      const take = (piece) => {
        out.sent += piece.length;
        this.wire += piece.length;
        if (out.sent > limits.fileWire || this.wire > limits.wire) { out.cut = 'sent'; end(); return; }
        if (!unpack) count(piece);
        else if (!unpack.write(piece)) { answer.pause(); unpack.once('drain', () => answer.resume()); }
      };
      signal.addEventListener('abort', () => end(signal.reason), { once: true });
      answer.on('data', take);
      answer.on('error', end);
      answer.on('close', () => { if (!answer.complete) end(Object.assign(new Error('cut off'), { code: 'ECONNRESET' })); });
      answer.on('end', () => (unpack && out.sent ? unpack.end() : end()));
      unpack?.on('data', count);
      unpack?.on('end', () => end());
      unpack?.on('error', () => end(new Refused('answer', `The server says that the file is packed with ${how}, and it cannot be unpacked.`)));
    });
  }

  /** What the server speaks when a client may choose: HTTP/2 or only HTTP/1.1, and which TLS. Empty when it
   *  cannot be found out. */
  async speaks(url) {
    if (url.protocol !== 'https:') return { http: '1.1', tls: '' };
    const host = nameOf(url);
    try {
      this.#count(host);
      const place = await this.place(host);
      const goal = this.dial?.({ ip: place.ip, port: 443 }) ?? { ip: place.ip, port: 443 };
      return await new Promise((done, fail) => {
        const socket = tls.connect({ host: goal.ip, port: goal.port, servername: isIP(host) ? '' : host, ca: this.ca, ALPNProtocols: ['h2', 'http/1.1'] });
        const stop = () => socket.destroy(new Refused('slow', ''));
        const clock = setTimeout(stop, 4000);
        this.stopped.signal.addEventListener('abort', stop, { once: true });
        socket.on('error', fail);
        socket.on('close', () => { clearTimeout(clock); this.stopped.signal.removeEventListener('abort', stop); });
        socket.on('secureConnect', () => {
          done({ http: socket.alpnProtocol === 'h2' ? '2' : '1.1', tls: (socket.getProtocol() ?? '').replace('TLSv', '') });
          socket.destroy();
        });
      });
    } catch {
      return { http: '', tls: '' };
    }
  }
}

function plainNumber(ip) {
  return String(ip).replace(/^::ffff:(?=\d+\.)/, '');
}

function oneEach(headers) {
  const out = {};
  for (const [name, value] of Object.entries(headers)) {
    if (name !== 'set-cookie') out[name] = Array.isArray(value) ? value.join(', ') : value;
  }
  return out;
}

function orStop(promise, signal) {
  return new Promise((done, fail) => {
    const stop = () => fail(signal.reason);
    if (signal.aborted) return stop();
    signal.addEventListener('abort', stop, { once: true });
    promise.then(done, fail).finally(() => signal.removeEventListener('abort', stop));
  });
}
