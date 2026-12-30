import assert from 'node:assert/strict';
import test from 'node:test';
import { isPublic, nameOf, networkOf, readAddress, siteOf } from '../api/_check/address.mjs';

const code = (text) => { try { readAddress(text); return ''; } catch (error) { return error.code ?? 'NOT REFUSED IN WORDS'; } };

test('what people type becomes an address', () => {
  assert.equal(readAddress('docs.example.com').href, 'https://docs.example.com/');
  assert.equal(readAddress('  docs.example.com/guide?x=1#part ').href, 'https://docs.example.com/guide?x=1');
  assert.equal(readAddress('http://docs.example.com:80/').href, 'http://docs.example.com/');
  assert.equal(readAddress('HTTPS://Docs.Example.COM').href, 'https://docs.example.com/');
  assert.equal(readAddress('https://bücher.example.com/').hostname, 'xn--bcher-kva.example.com');
  assert.equal(readAddress('https://docs.example.com./').href, 'https://docs.example.com./');
});

test('only http and https, on their own ports, without a name and a password', () => {
  for (const text of ['ftp://example.com', 'file:///etc/passwd', 'gopher://example.com', 'data://text/plain,x', 'ws://example.com']) assert.equal(code(text), 'address', text);
  for (const text of ['example.com:22', 'https://example.com:8443', 'http://example.com:443', 'https://example.com:80', 'http://example.com:6379/', 'http://1.1.1.1:8080/', 'http://[2606:4700::1111]:22/']) assert.equal(code(text), 'port', text);
  // Whoever tries the page on their own computer learns why that cannot work.
  for (const text of ['localhost:3000', 'http://127.0.0.1:8080/']) assert.equal(code(text), 'private', text);
  for (const text of ['https://user:word@example.com', 'https://user@example.com', 'https://example.com@127.0.0.1/']) assert.equal(code(text), 'address', text);
  for (const text of ['', '   ', 'https://', 'not an address', 'https://exa mple.com', 'javascript:alert(1)', 'https://example.com/' + 'a'.repeat(3000)]) assert.equal(code(text), 'address', text.slice(0, 40));
});

test('names of computers nearby are refused', () => {
  for (const text of ['localhost', 'http://localhost/', 'LOCALHOST', 'localhost.', 'app.localhost', 'printer', 'printer.local', 'db.internal', 'metadata.google.internal', 'nas.lan', 'x.home.arpa', 'site.test', 'abc.onion']) assert.equal(code(text), 'private', text);
});

test('numbers are refused however they are written', () => {
  for (const text of [
    '127.0.0.1', '127.1', '0', '0.0.0.0', '2130706433', '0x7f000001', '0x7f.0.0.1', '0177.0.0.1', '017700000001', '127.0.0.1.', '①②⑦.⓪.⓪.①', '127。0。0。1', '%31%32%37.0.0.1',
    '10.0.0.1', '192.168.1.1', '172.16.0.1', '172.31.255.255', '169.254.169.254', '2852039166', '0xa9fea9fe', '100.100.100.200', '100.64.0.1', '224.0.0.1', '255.255.255.255', '240.0.0.1', '198.18.0.1', '192.0.0.192', '168.63.129.16',
    '[::]', '[::1]', '[0:0:0:0:0:0:0:1]', '[fe80::1]', '[fc00::1]', '[fd00:ec2::254]', '[ff02::1]', '[::ffff:127.0.0.1]', '[::ffff:7f00:1]', '[::127.0.0.1]', '[64:ff9b::7f00:1]', '[64:ff9b:1::1]', '[2002:7f00:1::]', '[2001:0:7f00:1::]', '[2001:db8::1]', '[::ffff:0:127.0.0.1]', '[100::1]',
  ]) assert.equal(code('http://' + text + '/'), 'private', text);
});

test('which numbers are public', () => {
  for (const ip of ['1.1.1.1', '8.8.8.8', '93.184.216.34', '172.15.255.255', '172.32.0.1', '100.63.255.255', '100.128.0.1', '169.253.255.255', '169.255.0.1', '192.0.1.1', '198.17.255.255', '198.20.0.1', '223.255.255.255', '2606:4700::1111', '2a00:1450:4001:82a::200e', '2001:4860:4860::8888', '3fff:1000::1']) assert.equal(isPublic(ip), true, ip);
  for (const ip of ['', 'example.com', '1.2.3', '::ffff:8.8.8.8', '2001:200:0:0:0:0:0:1%eth0', 'fe80::1%lo', '4000::1', '1fff::1', '3fff::1', '2002:808:808::1', '2001:1ff::1', undefined, null, 5]) assert.equal(isPublic(ip), false, String(ip));
});

test('what counts as one site and as one visitor', () => {
  assert.deepEqual(['docs.example.com', 'example.com', 'a.b.example.co.uk', '1.1.1.1', 'a.pages.dev'].map(siteOf), ['example.com', 'example.com', 'example.co.uk', '1.1.1.1', 'pages.dev']);
  assert.equal(networkOf('2001:db8:1:2:3::9'), networkOf('2001:db8:1:2:ffff:1:2:3'));
  assert.equal(networkOf('2001:db8::1'), networkOf('2001:db8:0:0:1::'));
  assert.notEqual(networkOf('2001:db8:1:2::1'), networkOf('2001:db8:1:3::1'));
  assert.equal(networkOf('203.0.113.9'), '203.0.113.9');
  assert.equal(nameOf(new URL('https://[2606:4700::1111]/')), '2606:4700::1111');
});
