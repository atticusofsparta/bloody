// Finds in a stylesheet what a browser loads because of it: other stylesheets, and typefaces.

/** Without comments. By hand, since a pattern would look for the end of each `/*` again and again. */
function strip(css) {
  let out = '', i = 0;
  for (;;) {
    const from = css.indexOf('/*', i);
    if (from < 0) return out + css.slice(i);
    out += css.slice(i, from) + ' ';
    const end = css.indexOf('*/', from + 2);
    if (end < 0) return out;
    i = end + 2;
  }
}

const place = (href, base) => { try { return new URL(href, base).href; } catch { return ''; } };
const bare = (name) => name.trim().replace(/^["']|["']$/g, '').trim().toLowerCase();

function value(block, name) {
  return new RegExp(`(?:^|[;{\\s])${name}\\s*:\\s*([^;}]*)`, 'i').exec(block)?.[1].trim() ?? '';
}

/** `U+0-FF, U+4??` as pairs of numbers. Empty for all signs. */
function ranges(text) {
  const out = [];
  for (const part of text.split(',').slice(0, 200)) {
    const [, from, to] = /u\+([0-9a-f?]{1,6})(?:-([0-9a-f]{1,6}))?/i.exec(part) ?? [];
    if (!from) continue;
    out.push([parseInt(from.replace(/\?/g, '0'), 16), parseInt(to ?? from.replace(/\?/g, 'f'), 16)]);
  }
  return out;
}

export function readStyles(source, base) {
  const css = strip(source);
  const { blocks, fonts, imports } = scan(css);
  const faces = [];
  for (const block of blocks) {
    const sources = [...value(block, 'src').matchAll(/url\(\s*["']?([^"')]{1,2000})["']?\s*\)(?:\s*format\(\s*["']?([\w-]+))?/gi)];
    const best = sources.find((s) => /woff2/i.test(s[2] ?? s[1])) ?? sources[0];
    // One that is written into the stylesheet itself is not loaded.
    if (!best || /^data:/i.test(best[1])) continue;
    const weight = value(block, 'font-weight').split(/\s+/).map((w) => ({ normal: 400, bold: 700 })[w] ?? Number(w)).filter(Boolean);
    faces.push({
      family: bare(value(block, 'font-family')), url: place(best[1], base), display: value(block, 'font-display').toLowerCase(),
      italic: /italic|oblique/i.test(value(block, 'font-style')), low: weight[0] ?? 400, high: weight[1] ?? weight[0] ?? 400, ranges: ranges(value(block, 'unicode-range')),
    });
  }
  return { imports: imports.map((href) => place(href, base)).filter(Boolean), faces, fonts };
}

/** Goes through the rules once. `imports` are the stylesheets that it names, `blocks` is what stands in each
 *  `@font-face`, and `fonts` every rule that names a typeface, or a custom property that may hold one, with its
 *  selector. */
function scan(css) {
  const out = [], blocks = [], imports = [];
  const stack = [], begun = [];
  let from = 0, depth = 0;
  const say = (end) => {
    if (!stack.length) {
      const [, one, media] = /^\s*@import\s+(?:url\()?\s*["']?([^"')\s;]+)([^]*)$/i.exec(css.slice(from, Math.min(end, from + 2400))) ?? [];
      if (one && imports.length < 50 && !/\bprint\b/i.test(media)) imports.push(one);
      return;
    }
    const [, name, said] = /^\s*(--[\w-]+|font-family|font)\s*:\s*([^]{1,1000})$/i.exec(css.slice(from, Math.min(end, from + 1200))) ?? [];
    if (!name || out.length >= 8000 || stack.length > 40 || /^@font-face$/i.test(stack.at(-1) ?? '') || stack.some((s) => /^@media[^,]*\bprint\b/i.test(s))) return;
    out.push({ selector: stack.filter((s) => !s.startsWith('@')).join(' ').slice(0, 3000), name: name.toLowerCase(), value: said.replace(/!important/i, '').trim() });
  };
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === '"' || c === "'") {
      do i++; while (i < css.length && css[i] !== c && (css[i] !== '\\' || ++i));
    } else if (c === '(') depth++;
    else if (c === ')') depth = Math.max(0, depth - 1);
    else if (depth) continue;
    else if (c === '{') { stack.push(css.slice(from, Math.min(i, from + 2000)).trim()); begun.push(i + 1); from = i + 1; }
    else if (c === ';') { say(i); from = i + 1; }
    else if (c === '}') {
      say(i);
      const start = begun.pop();
      if (/^@font-face$/i.test(stack.pop() ?? '') && i - start < 20000 && blocks.length < 2000) blocks.push(css.slice(start, i));
      from = i + 1;
    }
  }
  return { blocks, imports, fonts: out };
}

/** The parts of `a, b:not(.c)` without what stands in brackets, each with the language it is for. */
function choices(selector) {
  const out = [{ bare: '', lang: '' }];
  let depth = 0, square = false, from = 0;
  for (let i = 0; i < selector.length; i++) {
    const c = selector[i], last = out.at(-1);
    if (c === '\\') { if (!depth && !square) last.bare += c + (selector[i + 1] ?? ''); i++; }
    else if (square) square = c !== ']';
    else if (c === '[') square = true;
    else if (c === '(') { if (!depth++) from = i + 1; }
    else if (c === ')') {
      if (!depth || --depth || last.bare.endsWith(':not')) continue;
      const inside = selector.slice(from, i);
      last.lang ||= (last.bare.endsWith(':lang') ? inside : /:lang\(([^)]*)/i.exec(inside)?.[1] ?? '').replace(/["'\s]/g, '').split(',')[0].toLowerCase();
    }
    else if (depth) continue;
    else if (c === ',') out.push({ bare: '', lang: '' });
    else last.bare += c;
  }
  return out;
}

/** Whether a selector can fit something on the page: all its classes, ids and elements are there. Where they
 *  stand to each other is not looked at. */
function canFit(selector, page) {
  return choices(selector).some(({ bare, lang }) => {
    if (lang && !page.lang.toLowerCase().startsWith(lang)) return false;
    for (const [whole, sign, name] of bare.matchAll(/([.#:]|::)?((?:[\w-]|[^\x00-\x7f]|\\.)+)/g)) {
      const plain = name.replace(/\\(.)/g, '$1');
      if (sign === '.' ? !page.classes.has(plain) : sign === '#' ? !page.ids.has(plain) : !sign && /^[a-z]/i.test(whole) && !page.tags.has(plain.toLowerCase())) return false;
    }
    return true;
  });
}

const GENERIC = /^(ui-)?(sans-serif|serif|monospace|rounded)$|^system-ui$|^-apple-system$/;

/** The faces that a page needs, as far as its HTML and its styles show. A rule that can fit something on the
 *  page names their family, and they hold signs of the text that no family before them in the rule has. They
 *  are upright, in the weight of the text or of headings. A browser decides all this for every single element,
 *  so what comes out is an estimate. */
export function facesFor(faces, rules, page) {
  if (!faces.length) return [];
  const known = new Map();
  for (const face of faces.slice(0, 1000)) if (face.family) known.set(face.family, [...(known.get(face.family) ?? []), face]);
  const vars = new Map();
  const lists = new Set();
  const fitting = rules.filter((rule) => canFit(rule.selector, page));
  for (const { name, value, selector } of fitting) {
    if (!name.startsWith('--')) continue;
    // What is said for the language of the page takes the place of the rest.
    const own = /:lang\(/i.test(selector), before = vars.get(name);
    if (!before || (own && !before.own)) vars.set(name, { own, list: [value] });
    else if (own === before.own) before.list.push(value);
  }
  let steps = 0;
  const open = (value, deep = 0) => {
    const [whole, name, other] = /var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/i.exec(value) ?? [];
    if (++steps > 4000 || lists.size > 120) return;
    if (!whole) { lists.add(value); return; }
    if (deep > 6) return;
    for (const said of vars.get(name.toLowerCase())?.list.slice(-6) ?? [other ?? '']) open(value.replace(whole, () => said), deep + 1);
  };
  for (const { name, value } of fitting) if (!name.startsWith('--')) open(value);

  const signs = new Set();
  for (const sign of page.text) if (signs.size < 1200) signs.add(sign.codePointAt(0));
  const covered = new Map();
  const cover = (f) => {
    if (!covered.has(f)) covered.set(f, f.ranges.length ? new Set([...signs].filter((sign) => f.ranges.some(([a, b]) => sign >= a && sign <= b))) : signs);
    return covered.get(f);
  };
  const out = new Map();
  for (const list of lists) {
    let left = [...signs];
    for (const part of list.split(',')) {
      const name = bare(part);
      if (GENERIC.test(name) || !left.length) break;
      // In the short form, `font: 14px/1.5 Inter`, the first family has more before it.
      const own = known.get(name) ?? known.get([...known.keys()].find((k) => name.endsWith(' ' + k) || name.endsWith(`"${k}`) || name.endsWith(`'${k}`)));
      if (!own) continue;
      const upright = own.filter((f) => !f.italic && left.some((sign) => cover(f).has(sign)));
      const far = (f, weight) => (f.low <= weight && f.high >= weight ? 0 : Math.min(Math.abs(f.low - weight), Math.abs(f.high - weight)));
      for (const weight of [400, 700]) {
        const near = Math.min(...upright.map((f) => far(f, weight)));
        for (const f of upright) if (far(f, weight) === near) out.set(f.url, f);
      }
      left = left.filter((sign) => !own.some((f) => cover(f).has(sign)));
    }
  }
  return [...out.values()];
}
