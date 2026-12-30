# The function behind the tools

`/tools/docs-speed-test`, `/tools/docs-seo-checker` and `/tools/llms-txt-checker` are static pages. A browser may not read
other sites, so they ask one small server function, `/api/check`, which loads the page that a visitor names and answers with
what it measured. It is plain JavaScript for Node 20 or newer, without packages.

```
api/check.mjs         the function, for a host that runs what lies in `api`
api/_check/           its parts. A host such as Vercel makes no function out of a folder that begins with `_`
  address.mjs         which addresses may be asked
  fetch.mjs           asks for them, with limits for time, bytes and the number of requests
  limits.mjs          how often a visitor may ask, and how often a site may be tested
  handler.mjs         who gets an answer, and in which form
  speed.mjs seo.mjs agents.mjs    the three tests, with all that they say about a page
serve.mjs             the site and the function on your own computer
tests/                run them with: node --test site/functions/tests/*.test.mjs
```

To try it, build the site and run `node site/functions/serve.mjs`. It is then at http://localhost:3346/tools.

## Publishing on Vercel

1. `scripts/site-hosting.sh` copies `site/functions/api` into the folder that is published, beside the function that is the
   MCP server, and leaves out `serve.mjs`, `tests` and this file. `scripts/hosting-test.mjs` asks both.
2. `vercel.json` needs nothing new, since `api/check.mjs` sets its own time limit of 30 seconds. To end a test as soon as
   the visitor closes the page, add this:

   ```json
   "functions": { "api/check.mjs": { "supportsCancellation": true } }
   ```

3. The project must run Node 20 or newer. A rule that sends all addresses to a file must leave out `/api/`.
4. In the project's firewall, add a rule for the path `/api/check` that lets 20 requests a minute through from one address,
   and answers more of them with 429. See "Limits" for the reason.

5. See that it works:

   ```sh
   curl -i https://bloodydocs.com/api/check                  # 405: only POST
   curl -i https://bloodydocs.com/api/_check/handler.mjs     # 404: a part and no function
   curl -i https://bloodydocs.com/api/check -H 'Origin: https://bloodydocs.com' \
     -H 'Content-Type: application/json' -d '{"test":"speed","url":"http://169.254.169.254/"}'   # 400, "private"
   ```

   Then open `/tools/docs-speed-test#bloodydocs.com/docs`. The parts of the result have to appear one after the other. When
   they come all at once, something in between collects the answer.

## Safety

Strangers type the addresses in, so the function is built to be of no use for anything else.

- Only `https` and `http` on ports 443 and 80, without a user name and a password.
- It looks each name up itself. When one of the addresses behind it is not public, the name is refused. This covers private
  networks, the computer itself, link-local addresses with the metadata of clouds, carrier networks, multicast, reserved
  blocks, and every way to write one of these in IPv6 or as another number.
- It connects to the number that it has checked and not to the name, and keeps to it for the whole test. A name server that
  changes its mind has no effect.
- Each redirect goes through the same checks. There are five at most.
- Limits for one file and for one test: time, bytes as sent, bytes unpacked, and requests. They are in `LIMITS`.
- It sends no cookies and no referrer, says who it is in `User-Agent`, and follows links only where robots.txt allows it. The
  name there is `BloodyDocsTools`.
- It answers only `POST` requests that a browser marks as coming from a page of the same site. The answer has numbers and
  short texts, such as the title, and never the page.
- It keeps no list of visitors or addresses and writes neither to the log. The page puts the tested address behind `#` in its
  own address, so it does not reach the host's log either.

## Limits

They are in `RULES` in `limits.mjs`, in the memory of one running copy of the function. That is enough against one visitor who
presses the button again and again, and against many who test one site through the same copy. It does not hold over several
copies: a host starts more of them under load and in other regions, and each begins with nothing. A program can also claim to
be a browser on this site. So the host's firewall has to set the outer limit. Vercel's counts for each region on its own.

An answer is kept for five minutes, so the same test twice asks a site once.
