import assert from 'node:assert/strict';
import test from 'node:test';
import { Limits, Window } from '../api/_check/limits.mjs';

test('a window lets so many through in so much time, and forgets', () => {
  let now = 1000;
  const window = new Window(2, 100, { now: () => now, most: 3 });
  window.add('a'); now += 10; window.add('a');
  assert.equal(window.wait('a'), 90);
  assert.equal(window.wait('b'), 0);
  now += 90;
  assert.equal(window.wait('a'), 0);
  for (const name of ['b', 'c', 'd', 'e']) window.add(name);
  assert.equal(window.seen.size, 3);
});

test('one visitor, one site, and all together have their limits', () => {
  let now = 0;
  const make = (rules) => new Limits({ now: () => now, rules });
  const run = (limits, who, host) => { const out = limits.begin(who, host); if (!out.message) limits.end(who); return out.message ?? ''; };
  let limits = make({ visitorMinute: 2, hostMinute: 9, siteMinute: 9 });
  assert.deepEqual(['a.com', 'b.com'].map((h) => run(limits, 'me', h)), ['', '']);
  assert.match(run(limits, 'me', 'c.com'), /many tests in a short time. You can go on in 60 seconds/);
  assert.equal(run(limits, 'you', 'c.com'), '');
  now += 60001;
  assert.equal(run(limits, 'me', 'c.com'), '');
  // Many visitors, one site: also when they go through its other names.
  limits = make({ hostMinute: 2, siteMinute: 3 });
  assert.deepEqual([run(limits, 'a', 'docs.x.com'), run(limits, 'b', 'docs.x.com'), run(limits, 'c', 'docs.x.com') !== '', run(limits, 'd', 'www.x.com'), run(limits, 'e', 'other.x.com') !== '', run(limits, 'f', 'y.com')], ['', '', true, '', true, '']);
  limits = make({ atOnce: 3, atOnceVisitor: 2 });
  assert.equal(limits.begin('a', '1.com').wait, 0);
  assert.equal(limits.begin('a', '2.com').wait, 0);
  assert.match(limits.begin('a', '3.com').message, /Two of your tests/);
  assert.equal(limits.begin('b', '3.com').wait, 0);
  assert.match(limits.begin('c', '4.com').message, /Many tests are running/);
  limits.end('a');
  assert.equal(limits.begin('c', '4.com').wait, 0);
});

test('one more file for a host only while it is not too much', () => {
  const limits = new Limits({ rules: { filesMinute: 3 } });
  assert.deepEqual([1, 2, 3, 4].map(() => limits.ask('cdn.com')), [true, true, true, false]);
  assert.equal(limits.ask('other.com'), true);
});

test('answers are kept a short time, and only so many', () => {
  let now = 0;
  const limits = new Limits({ now: () => now, rules: { cacheTime: 100, cacheMost: 2 } });
  limits.keep('a', 1); limits.keep('b', 2); limits.keep('c', 3);
  assert.deepEqual(['a', 'b', 'c'].map((k) => limits.cached(k)), [null, 2, 3]);
  now = 101;
  assert.equal(limits.cached('c'), null);
});

test('what is over is forgotten, and not only passed over', () => {
  let now = 0;
  const limits = new Limits({ now: () => now });
  limits.begin('me', 'docs.x.com'); limits.end('me'); limits.ask('docs.x.com'); limits.keep('speed https://docs.x.com/', 'answer');
  now = 5 * 60000 + 1;
  assert.equal(limits.forget(), 1);
  assert.equal(limits.kept.size + limits.hosts.seen.size + limits.sites.seen.size + limits.files.seen.size, 0);
  now = 60 * 60000 + 1;
  assert.equal(limits.forget(), 0);
  assert.equal(limits.visitors[1].seen.size, 0);
});

test('a visitor is remembered by a name that says nothing', () => {
  const one = new Limits(), two = new Limits();
  assert.equal(one.visitor('203.0.113.7'), one.visitor('203.0.113.7'));
  assert.notEqual(one.visitor('203.0.113.7'), one.visitor('203.0.113.8'));
  assert.notEqual(one.visitor('203.0.113.7'), two.visitor('203.0.113.7'));
  assert.equal(one.visitor('2001:db8:1:2::1'), one.visitor('2001:db8:1:2:9::1'));
  assert.ok(!one.visitor('203.0.113.7').includes('203'));
});
