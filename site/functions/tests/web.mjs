// A small internet on this computer. Names have addresses that look public, and the last step of a connection
// ends at a server here. Everything before that step is the code that runs in earnest, with its real rules.
import http from 'node:http';
import https from 'node:https';
import { certificate } from './certificate.mjs';

export const IP = '93.184.216.34';

/** Starts the servers. `sites` has for each host a function `(request, response, url)`, or an object from paths to
 *  answers `{ status, type, body, headers }`. `names` has for each host its addresses, or a function that is asked
 *  each time. */
export async function web(sites, { names = {}, cert } = {}) {
  const pair = cert ?? certificate(Object.keys(sites));
  const seen = [], dialled = [], looked = [];
  const serve = (safe) => (request, response) => {
    const url = new URL(request.url, `${safe ? 'https' : 'http'}://${request.headers.host}`);
    seen.push({ method: request.method, url: url.href, headers: request.headers });
    const site = sites[url.host];
    if (typeof site === 'function') return site(request, response, url);
    const found = site?.[url.pathname + url.search] ?? site?.[url.pathname];
    const answer = typeof found === 'function' ? found(request, url) : found;
    if (!answer) { response.writeHead(404, { 'Content-Type': 'text/plain' }); response.end('Not here'); return; }
    const body = answer.body ?? '';
    response.writeHead(answer.status ?? 200, { 'Content-Type': answer.type ?? 'text/html; charset=utf-8', 'Content-Length': Buffer.byteLength(body), ...answer.headers });
    response.end(request.method === 'HEAD' ? undefined : body);
  };
  const servers = { 80: http.createServer(serve(false)), 443: https.createServer(pair, serve(true)) };
  await Promise.all(Object.values(servers).map((s) => new Promise((done) => s.listen(0, '127.0.0.1', done))));
  return {
    seen, dialled, looked, servers,
    options: {
      ca: pair.cert,
      async resolve(host) {
        looked.push(host);
        const found = names[host] ?? (sites[host] ? [IP] : null);
        if (!found) throw Object.assign(new Error(host), { code: 'ENOTFOUND' });
        return typeof found === 'function' ? found() : found;
      },
      dial(goal) {
        dialled.push(`${goal.ip}:${goal.port}`);
        return { ip: '127.0.0.1', port: servers[goal.port].address().port };
      },
    },
    async close() {
      await Promise.all(Object.values(servers).map((s) => new Promise((done) => { s.close(done); s.closeAllConnections(); })));
    },
  };
}
