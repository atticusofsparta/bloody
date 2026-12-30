// Answers the pages under /tools, and nobody else: a test is asked for by name, and what comes back is what was
// measured, piece by piece, as one JSON object in each line. What was loaded is never handed on.
import { Refused, nameOf, readAddress } from './address.mjs';
import { agents } from './agents.mjs';
import { Visit, plain } from './fetch.mjs';
import { Limits } from './limits.mjs';
import { cut } from './page.mjs';
import { seo } from './seo.mjs';
import { speed } from './speed.mjs';

const TESTS = { speed, seo, agents };
const LONGEST_BODY = 4096;

/** Where the function runs, by the names that Vercel gives its places. */
const PLACES = {
  arn1: 'Stockholm', bom1: 'Mumbai', cdg1: 'Paris', cle1: 'Cleveland', cpt1: 'Cape Town', dub1: 'Dublin', dxb1: 'Dubai', fra1: 'Frankfurt', gru1: 'São Paulo', hkg1: 'Hong Kong', hnd1: 'Tokyo',
  iad1: 'Washington, D.C.', icn1: 'Seoul', kix1: 'Osaka', lhr1: 'London', pdx1: 'Portland, Oregon', sfo1: 'San Francisco', sin1: 'Singapore', syd1: 'Sydney', yul1: 'Montreal',
};

/** One line of an answer. Every text in it is short, so that no part of a page can travel in it. */
const line = (event) => JSON.stringify(event, (_, value) => (typeof value === 'string' && value.length > 700 ? cut(value, 700) : value)) + '\n';

const HEADERS = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' };

function no(status, code, message, more = {}) {
  return new Response(JSON.stringify({ error: { code, message } }) + '\n', { status, headers: { ...HEADERS, 'Content-Type': 'application/json; charset=utf-8', ...more } });
}

/** Whether a page of this site asks. A browser says so itself and lets no page change it. A program can claim
 *  what it likes, so the limits count for all. */
function isOurs(request) {
  const from = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? new URL(request.url).host;
  const said = request.headers.get('sec-fetch-site');
  if (said && said !== 'same-origin') return false;
  try { return Boolean(from) && new URL(from).host === host; } catch { return false; }
}

async function readBody(request) {
  if (Number(request.headers.get('content-length')) > LONGEST_BODY || !request.body) return null;
  const parts = [];
  let size = 0;
  for await (const part of request.body) {
    size += part.length;
    if (size > LONGEST_BODY) return null;
    parts.push(part);
  }
  try {
    const asked = JSON.parse(Buffer.concat(parts).toString('utf8'));
    return asked && typeof asked === 'object' ? asked : null;
  } catch {
    return null;
  }
}

/** Makes the function. `options` are for its own tests: `visit` for `Visit`, `limits` for `Limits`. */
export function makeHandler(options = {}) {
  const limits = new Limits(options.limits);
  return async function handle(request) {
    if (request.method !== 'POST') return no(405, 'method', 'This address answers the pages under /tools and nothing else.', { Allow: 'POST' });
    if (!isOurs(request)) return no(403, 'origin', 'This address answers the pages under /tools and nothing else.');
    if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return no(415, 'body', 'The question has to be JSON.');
    const asked = await readBody(request);
    const test = asked && Object.hasOwn(TESTS, asked.test) ? asked.test : null;
    if (!test || typeof asked.url !== 'string') return no(400, 'body', 'The question needs a test and an address.');
    let url;
    try {
      url = readAddress(asked.url);
    } catch (error) {
      const why = plain(error);
      return no(400, why.code, why.message);
    }

    const key = `${test} ${url.href}`;
    const before = limits.cached(key);
    if (before) return new Response(before, { headers: { ...HEADERS, 'Content-Type': 'application/x-ndjson; charset=utf-8' } });
    const visitor = limits.visitor(request.headers.get('x-vercel-forwarded-for') ?? request.headers.get('x-real-ip'));
    const wait = limits.begin(visitor, nameOf(url));
    if (wait.message) return no(429, 'busy', wait.message, { 'Retry-After': String(Math.ceil(wait.wait / 1000)) });

    const visit = new Visit({ ...options.visit, ask: (host) => limits.ask(host) });
    const { signal } = request;
    const gone = () => visit.stop();
    signal?.addEventListener('abort', gone, { once: true });
    const encoder = new TextEncoder();
    const body = new ReadableStream({
      async start(out) {
        const latest = new Map();
        const say = (event) => {
          if (event.id) latest.set(event.id, event);
          try { out.enqueue(encoder.encode(line(event))); } catch { visit.stop(); }
        };
        const begun = Date.now();
        try {
          const place = PLACES[process.env.VERCEL_REGION] ?? '';
          await TESTS[test](visit, url, say);
          const end = { done: true, place, requests: visit.requests, took: Date.now() - begun, at: new Date().toISOString() };
          say(end);
          limits.keep(key, [...latest.values(), { ...end, again: true }].map(line).join(''));
        } catch (error) {
          // A mistake of ours is not blamed on the site. The address stays out of the log.
          if (!(error instanceof Refused)) console.error('check failed:', test, error?.stack);
          const why = error instanceof Refused ? error : new Refused('ours', 'Something went wrong here, not on the site. Try again, and tell us when it stays like this.');
          say({ error: { code: why.code, message: why.message } });
        } finally {
          visit.close();
          limits.end(visitor);
          signal?.removeEventListener('abort', gone);
          try { out.close(); } catch { /* The reader has left. */ }
        }
      },
      cancel: gone,
    });
    return new Response(body, { headers: { ...HEADERS, 'Content-Type': 'application/x-ndjson; charset=utf-8' } });
  };
}
