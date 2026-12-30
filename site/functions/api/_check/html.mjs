// Reads a page of HTML the way a check needs it. No document is built: the text is gone through once, from
// the start to the end, so the time it takes grows with its length and with nothing else.

const NAMED = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', copy: '©', reg: '®', trade: '™', laquo: '«', raquo: '»',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', middot: '·', bull: '•', times: '×', larr: '←', rarr: '→', sect: '§', para: '¶',
};

export function decode(text) {
  if (!text.includes('&')) return text;
  return text.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]{2,8}));/gi, (whole, hex, dec, name) => {
    if (name) return NAMED[name] ?? NAMED[name.toLowerCase()] ?? whole;
    const code = hex ? parseInt(hex, 16) : Number(dec);
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : whole;
  });
}

const squash = (text) => text.replace(/[\u200b\u2060\ufeff\u00ad]/g, '').replace(/\s+/g, ' ').trim();

/** Elements whose content is text up to their own closing tag, whatever it looks like. */
const RAW = new Set(['script', 'style', 'textarea', 'title', 'iframe', 'noembed', 'noframes', 'xmp']);

/** The attributes in `html` from `at`, up to the end of the tag. The first one of a name counts. */
function attributes(html, at) {
  const found = {};
  const end = html.length;
  let i = at;
  for (;;) {
    while (i < end && /[\s/]/.test(html[i])) i++;
    if (i >= end || html[i] === '>') break;
    const from = i;
    i++;
    while (i < end && !/[\s/>=]/.test(html[i])) i++;
    const name = html.slice(from, i).toLowerCase();
    while (i < end && /\s/.test(html[i])) i++;
    let value = '';
    if (html[i] === '=') {
      i++;
      while (i < end && /\s/.test(html[i])) i++;
      const quote = html[i];
      if (quote === '"' || quote === "'") {
        const close = html.indexOf(quote, i + 1);
        const stop = close < 0 ? end : close;
        value = html.slice(i + 1, stop);
        i = stop + 1;
      } else {
        const start = i;
        while (i < end && !/[\s>]/.test(html[i])) i++;
        value = html.slice(start, i);
      }
    }
    if (!Object.hasOwn(found, name)) found[name] = decode(value);
  }
  return { found, end: Math.min(i + 1, end) };
}

/** Goes through the tags and texts of `html`. `see` has `open(name, attrs, at)`, `close(name, at)`,
 *  `text(raw)` and `raw(name, attrs, text)` for the elements in `RAW`. */
export function walk(html, see) {
  let i = 0;
  const end = html.length;
  while (i < end) {
    const lt = html.indexOf('<', i);
    if (lt < 0) { see.text(html.slice(i)); return; }
    if (lt > i) see.text(html.slice(i, lt));
    const next = html[lt + 1];
    if (next === '!' || next === '?') {
      const comment = html.startsWith('<!--', lt);
      const stop = comment ? html.indexOf('-->', lt + 4) : html.indexOf('>', lt);
      if (!comment && /^<!doctype/i.test(html.slice(lt, lt + 9))) see.doctype?.();
      if (stop < 0) return;
      i = stop + (comment ? 3 : 1);
    } else if (next === '/') {
      const stop = html.indexOf('>', lt);
      if (stop < 0) return;
      see.close(html.slice(lt + 2, stop).trim().toLowerCase(), lt);
      i = stop + 1;
    } else if (next && /[a-z]/i.test(next)) {
      let j = lt + 1;
      while (j < end && !/[\s/>]/.test(html[j])) j++;
      const name = html.slice(lt + 1, j).toLowerCase();
      const { found, end: after } = attributes(html, j);
      if (RAW.has(name)) {
        const closing = new RegExp(`</${name}(?=[\\s/>])`, 'gi');
        closing.lastIndex = after;
        const hit = closing.exec(html);
        const stop = hit ? hit.index : end;
        see.raw(name, found, html.slice(after, stop), lt);
        const gt = hit ? html.indexOf('>', stop) : end;
        i = gt < 0 ? end : gt + 1;
      } else {
        see.open(name, found, lt);
        i = after;
      }
    } else {
      see.text('<');
      i = lt + 1;
    }
  }
}

const HIDDEN = new Set(['template', 'noscript', 'svg', 'datalist', 'object']);
/** Elements that begin a new line: text before and after them is not one word. */
const BLOCK = new Set(['p', 'div', 'br', 'li', 'ul', 'ol', 'tr', 'td', 'th', 'table', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'section', 'article', 'header', 'footer', 'nav', 'aside', 'main', 'pre', 'blockquote', 'dt', 'dd', 'figure', 'figcaption', 'hr', 'summary', 'details', 'button', 'option', 'body']);

/** What a page holds. `most` keeps lists of a strange page from growing without end. */
export function readPage(html, address, most = 4000) {
  const page = {
    doctype: false, lang: '', base: address, titles: [], metas: [], links: [], scripts: [], images: [], headings: [], anchors: [], ids: new Set(), classes: new Set(), tags: new Set(),
    data: [], frames: 0, videos: 0, landmarks: new Set(), headEnd: 0, bodyStyles: 0,
    inlineScript: 0, inlineStyle: 0, inlineStyles: '', fontStyles: [], drawn: 0, codeBlocks: 0,
    text: '', main: '', beforeTitle: 0, pointer: false, navLinks: 0,
  };
  const inside = { head: 0, main: 0, article: 0, nav: 0, aside: 0, h: 0, a: 0, pre: 0 };
  const hidden = [];
  const text = [], main = [];
  let heading = null, anchor = null, svgFrom = 0, started = false, before = -1, first = 0;
  const say = (piece) => {
    if (hidden.length || inside.head) return;
    text.push(piece);
    if (inside.main || inside.article) main.push(piece);
    if (heading) heading.text += piece;
    if (anchor) anchor.text += piece;
  };
  const place = (href) => { try { return new URL(href, page.base).href; } catch { return ''; } };
  walk(html, {
    doctype() { page.doctype = true; },
    text(raw) { say(decode(raw)); },
    raw(name, attrs, content, at) {
      const type = (attrs.type ?? '').trim().toLowerCase();
      if (name === 'title') { if (!hidden.length && page.titles.length < 5) page.titles.push(squash(decode(content))); return; }
      if (name === 'style') {
        page.inlineStyle += content.length;
        if (page.inlineStyles.length < 400000) page.inlineStyles += content + '\n';
        return;
      }
      if (name === 'iframe') { page.frames++; return; }
      if (name !== 'script' || hidden.length) return;
      if (type === 'application/ld+json') { if (page.data.length < 20) page.data.push(content); return; }
      const program = !type || type === 'module' || /^(text|application)\/(x-)?(java|ecma)script/.test(type);
      if (!attrs.src) page.inlineScript += content.length;
      if (!program || page.scripts.length >= most) return;
      page.scripts.push({
        src: attrs.src ? place(attrs.src) : '', size: content.length, module: type === 'module', later: 'async' in attrs || 'defer' in attrs || type === 'module',
        old: 'nomodule' in attrs, head: Boolean(inside.head) || !page.headEnd, early: !started, at,
      });
    },
    open(name, attrs, at) {
      if (attrs.id && page.ids.size < 20000) page.ids.add(attrs.id);
      if (name === 'html') page.lang = attrs.lang ?? '';
      else if (name === 'head') inside.head = 1;
      else if (name === 'body') { inside.head = 0; page.headEnd ||= at; }
      if (name === 'svg' && !hidden.length) svgFrom = at;
      if (HIDDEN.has(name) && !('shadowrootmode' in attrs)) hidden.push(name);
      if (hidden.length && name !== 'link') return;
      page.tags.add(name);
      if (attrs.class && page.classes.size < 20000) for (const one of attrs.class.split(/\s+/)) page.classes.add(one);
      if (attrs.style && /font/i.test(attrs.style) && page.fontStyles.length < 100) page.fontStyles.push(/font-family\s*:\s*([^;]{1,500})/i.exec(attrs.style)?.[1] ?? '');
      if (BLOCK.has(name)) say(' ');
      switch (name) {
        case 'base': if (attrs.href && page.base === address) page.base = place(attrs.href) || address; break;
        case 'meta': if (page.metas.length < 300) page.metas.push({ name: (attrs.name ?? attrs.property ?? attrs['http-equiv'] ?? '').trim().toLowerCase(), content: squash(attrs.content ?? ''), charset: 'charset' in attrs }); break;
        case 'link':
          if (page.links.length < most && !hidden.length) {
            page.links.push({
              rel: (attrs.rel ?? '').toLowerCase().split(/\s+/), href: attrs.href ? place(attrs.href) : '', raw: attrs.href ?? '', as: (attrs.as ?? '').toLowerCase(), type: (attrs.type ?? '').toLowerCase(),
              media: (attrs.media ?? '').trim().toLowerCase(), hreflang: attrs.hreflang ?? '', off: 'disabled' in attrs, late: /media|rel/.test(attrs.onload ?? ''), early: !started,
            });
          }
          break;
        case 'img':
          if (page.images.length < most) {
            page.images.push({ src: attrs.src ? place(attrs.src) : '', set: attrs.srcset ?? '', alt: 'alt' in attrs, sized: Boolean((attrs.width && attrs.height) || /aspect-ratio|height\s*:/.test(attrs.style ?? '')), lazy: (attrs.loading ?? '').toLowerCase() === 'lazy' });
          }
          if (attrs.alt) say(attrs.alt);
          break;
        case 'video': page.videos++; break;
        case 'pre': inside.pre++; page.codeBlocks++; break;
        case 'a':
          if (inside.nav || inside.aside) page.navLinks++;
          anchor = null;
          if (attrs.href !== undefined && page.anchors.length < most) {
            anchor = { href: attrs.href.trim(), to: place(attrs.href), text: attrs['aria-label'] ? attrs['aria-label'] + ' ' : '', main: Boolean(inside.main || inside.article) && !inside.nav && !inside.aside, follow: !/nofollow/i.test(attrs.rel ?? '') };
            page.anchors.push(anchor);
            if (/llms(-full)?\.txt/i.test(attrs.href)) page.pointer = true;
          }
          break;
        case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6':
          if (page.headings.length < most) page.headings.push((heading = { level: Number(name[1]), text: '', id: attrs.id ?? '' }));
          if (!started) first = text.length;
          started = true;
          if (name === 'h1' && before < 0) before = text.length;
          break;
        case 'main': case 'nav': case 'header': case 'footer': case 'article': case 'aside':
          page.landmarks.add(name);
          if (name in inside) inside[name]++;
          break;
      }
      if (attrs.role === 'main') page.landmarks.add('main');
    },
    close(name, at) {
      if (name === 'head') { inside.head = 0; page.headEnd ||= at; }
      if (hidden.length) {
        const from = hidden.lastIndexOf(name);
        if (from >= 0) hidden.length = from;
        if (name === 'svg' && !hidden.length) page.drawn += at - svgFrom;
        return;
      }
      if (BLOCK.has(name)) say(' ');
      if (name in inside && inside[name] > 0) inside[name]--;
      if (name === 'a') anchor = null;
      if (/^h[1-6]$/.test(name)) heading = null;
    },
  });
  page.text = squash(text.join(''));
  page.main = squash(main.join(''));
  page.beforeTitle = started ? squash(text.slice(0, before < 0 ? first : before).join('')).length : 0;
  for (const h of page.headings) h.text = squash(h.text).replace(/^#\s*|\s*[#¶]$/g, '');
  for (const a of page.anchors) a.text = squash(a.text);
  if (/llms\.txt/i.test(page.text)) page.pointer = true;
  return page;
}

/** How many words a text has. Scripts without spaces between words count two signs as one. */
export function words(text) {
  const signs = (text.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g) ?? []).length;
  return (text.replace(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g, ' ').match(/[\p{L}\p{N}][^\s]*/gu) ?? []).length + Math.round(signs / 2);
}

/** The bytes of a body as text, by the character set that the header or the page itself names. */
export function textOf(body, type = '') {
  const named = /charset=["']?([\w-]+)/i.exec(type)?.[1] ?? /<meta[^>]{0,200}charset=["']?([\w-]+)/i.exec(body.subarray(0, 2048).toString('latin1'))?.[1] ?? 'utf-8';
  try {
    return new TextDecoder(named).decode(body);
  } catch {
    return new TextDecoder().decode(body);
  }
}
