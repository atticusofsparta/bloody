// A certificate for the tests, made anew each time, so that no key has to lie in the repository.
import { createSign, generateKeyPairSync, randomBytes } from 'node:crypto';

const wrap = (tag, ...parts) => {
  const body = Buffer.concat(parts);
  const length = body.length < 128 ? Buffer.from([body.length]) : body.length < 256 ? Buffer.from([0x81, body.length]) : Buffer.from([0x82, body.length >> 8, body.length & 255]);
  return Buffer.concat([Buffer.from([tag]), length, body]);
};
const list = (...parts) => wrap(0x30, ...parts);
const id = (...bytes) => wrap(0x06, Buffer.from(bytes));
const ECDSA = list(id(0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02));
const time = (date) => wrap(0x17, Buffer.from(date.toISOString().slice(2, 19).replace(/[-:T]/g, '') + 'Z'));

/** A key and a certificate for `names`, signed by itself. */
export function certificate(names, { days = 2 } = {}) {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const who = list(wrap(0x31, list(id(0x55, 0x04, 0x03), wrap(0x0c, Buffer.from(names[0])))));
  const from = new Date(Date.now() - 5 * 86400000), to = new Date(Date.now() + days * 86400000);
  const alt = list(...names.map((n) => wrap(0x82, Buffer.from(n))));
  const more = wrap(0xa3, list(list(id(0x55, 0x1d, 0x11), wrap(0x04, alt)), list(id(0x55, 0x1d, 0x13), wrap(0x04, list(wrap(0x01, Buffer.from([255])))))));
  const body = list(wrap(0xa0, wrap(0x02, Buffer.from([2]))), wrap(0x02, Buffer.concat([Buffer.from([1]), randomBytes(8)])), ECDSA, who, list(time(from), time(to)), who, publicKey.export({ type: 'spki', format: 'der' }), more);
  const signed = createSign('SHA256').update(body).sign(privateKey);
  const der = list(body, ECDSA, wrap(0x03, Buffer.from([0]), signed));
  return { key: privateKey.export({ type: 'pkcs8', format: 'pem' }), cert: `-----BEGIN CERTIFICATE-----\n${der.toString('base64').match(/.{1,64}/g).join('\n')}\n-----END CERTIFICATE-----\n` };
}
