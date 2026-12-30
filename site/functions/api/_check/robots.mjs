// robots.txt as RFC 9309 has it: the group for a name, or the one for all, and in it the longest rule.

export function readRobots(text) {
  const groups = [];
  const sitemaps = [];
  let names = null, open = false;
  for (const line of text.slice(0, 500000).split(/\r\n|\r|\n/)) {
    const [, key, rest] = /^\s*([a-z-]+)\s*:\s*(.*)$/i.exec(line.replace(/#.*/, '')) ?? [];
    if (!key) continue;
    const name = key.toLowerCase(), value = rest.trim();
    if (name === 'sitemap') sitemaps.push(value);
    else if (name === 'user-agent') {
      if (!open) groups.push((names = { agents: [], rules: [] }));
      open = true;
      names.agents.push(value.toLowerCase());
    } else if (name === 'allow' || name === 'disallow') {
      open = false;
      if (names && value) names.rules.push({ allow: name === 'allow', path: value });
    } else open = false;
  }
  return { groups, sitemaps };
}

/** Whether `rule` fits `path`: `*` is anything and `$` the end. Without a regular expression, since the rule
 *  is somebody else's text. */
function fits(rule, path) {
  const whole = rule.endsWith('$');
  const parts = (whole ? rule.slice(0, -1) : rule).split('*');
  if (!path.startsWith(parts[0])) return false;
  let at = parts[0].length;
  for (let i = 1; i < parts.length; i++) {
    const last = i === parts.length - 1;
    if (last && whole) return path.length - parts[i].length >= at && path.endsWith(parts[i]);
    const found = path.indexOf(parts[i], at);
    if (found < 0) return false;
    at = found + parts[i].length;
  }
  return !whole || at === path.length;
}

/** Whether `agent` may ask for `path`, and whether it has rules of its own. */
export function mayRead(robots, agent, path) {
  const name = agent.toLowerCase();
  const own = robots.groups.filter((g) => g.agents.includes(name));
  const rules = (own.length ? own : robots.groups.filter((g) => g.agents.includes('*'))).flatMap((g) => g.rules);
  let best = { allow: true, path: '' };
  for (const rule of rules) {
    if (fits(rule.path, path) && (rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow))) best = rule;
  }
  return { allowed: best.allow, rule: best.path, named: own.length > 0 };
}
