---
title: Cryptography and TLS
description: Hash, sign, encrypt and make tokens with std, and know when to use an audited library instead.
icon: lock
---

After this page you can use the cryptography in Blood, and you know what it is not ready for.

:::danger[Not audited]
No independent expert has checked the cryptography and TLS in Blood, and their APIs will change. Do not
protect anything real with them. For a public server, let Caddy, nginx or a similar program handle TLS in
front of yours. For the rest, bind an audited C library such as libsodium in a package of your own.
:::

## Fingerprint data

```blood title="digest.blood"
pub fn fingerprint(data: [u8]) -> str {
    std.enc.hex_32(std.crypto.sha256(data))
}

test "a known value" {
    let empty = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    assert fingerprint("") == empty
}
```

For data in pieces, use `std.crypto.Sha256.new()` with `update` and `finish`. To find changed files or
make cache keys, `std.hash.blake3` is much faster.

MD5 and SHA-1 are there for old formats that need them. Never pick them for something new.

## Make secrets

Take keys, tokens and session IDs from `std.sys.Random`. `std.rand` is for games and tests: whoever knows
its seed knows every number.

```blood title="token.blood"
/// 32 random bytes as text, for a session or a reset link.
pub fn new_token() -> str needs { std.sys.Random } fails { std.os.Errno } {
    std.enc.hex_str(std.sys.Random.bytes(32)?)
}

test "tokens are long and differ" {
    provide { std.sys.Random.Live } {
        let first = new_token()?
        assert first.len() == 64
        assert first != new_token()?
    }
}
```

Keep a secret in `std.Redacted`. It shows as `<REDACTED>` in logs and errors, and `eq_str` compares
without giving away how much of a guess was right:

```blood title="config.blood"
pub struct Config {
    api_key: std.Redacted<str>,
}

pub fn allowed(config: Config, given: str) -> bool {
    config.api_key.eq_str(given)
}

test "the key does not show" {
    let config = Config { api_key: std.Redacted.new("s3cret") }
    assert allowed(config, "s3cret") && !allowed(config, "guess")
    assert "${config.api_key}" == "<REDACTED>"
}
```

## Check that a message is genuine

Two sides that share a key can sign messages with HMAC. This is how most webhooks work:

```blood title="webhook.blood"
pub fn is_genuine(key: [u8], body: [u8], signature: [u8]) -> bool {
    std.crypto.hmac_sha256_verify(key, body, signature)
}

test "a changed message is refused" {
    let signature = std.crypto.hmac_sha256("key", "paid: 10")
    assert is_genuine("key", "paid: 10", signature)
    assert !is_genuine("key", "paid: 1000", signature)
}
```

Always use the `verify` function and never `==`. When the other side must check a message but not write
one, use `ed25519_sign_bytes` and `ed25519_verify_bytes` with a key pair.

## Store passwords

Never store a password or a plain hash of it. Argon2 is slow and needs much memory on purpose:

```blood title="passwords.blood"
/// What to store for a password, next to its salt.
pub fn hash_password(password: str, salt: [u8]) -> Vec<u8>
    fails { std.crypto.Argon2Error }
{
    std.crypto.argon2id(password, salt, 65_536, 3, 4, 32)?
}

pub fn password_matches(password: str, salt: [u8], stored: [u8]) -> bool
    fails { std.crypto.Argon2Error }
{
    std.crypto.ct_eq(hash_password(password, salt)?, stored)
}

test "only the right password matches" {
    let stored = hash_password("correct horse", "sixteen byte salt")?
    assert password_matches("correct horse", "sixteen byte salt", stored)?
    assert !password_matches("wrong", "sixteen byte salt", stored)?
}
```

Each password needs its own salt of 16 bytes from `std.sys.Random`. The numbers mean 64 MiB of memory,
three rounds and four lanes. Store them too, so that you can raise them later.

## Encrypt data

`chacha20_poly1305_seal` encrypts, and `chacha20_poly1305_open` refuses data that was changed:

```blood title="seal.blood"
pub fn seal(key: [u8; 32], nonce: [u8; 12], text: str) -> std.bytes.Bytes
    fails { std.crypto.AeadSealError }
{
    let out = std.bytes.Bytes.new()
    std.crypto.chacha20_poly1305_seal(key, nonce, "", text, mut out)?
    out
}

test "changed data does not open" {
    let sealed = seal([7; 32], [1; 12], "meet at noon")?
    let plain = std.bytes.Bytes.new()
    std.crypto.chacha20_poly1305_open([7; 32], [1; 12], "", sealed, mut plain)?
    assert plain.to_str()? == "meet at noon"

    let other = std.bytes.Bytes.new()
    let wrong_key: [u8; 32] = [8; 32]
    let result = try std.crypto.chacha20_poly1305_open(
        wrong_key, [1; 12], "", sealed, mut other,
    )
    assert result.is_err()
}
```

:::warning[Never use a nonce twice]
Two messages with the same key and the same nonce break the encryption. Count upward, and keep the
counter.
:::

## Sign in with tokens

```add
jwt
```

`jwt` signs and checks JSON Web Tokens. You say which algorithms, issuer and audience you accept, and
everything else is refused:

```blood title="session.blood" deps=jwt
pub fn issue(key: jwt.SigningKey, user: str, now: i64) -> str fails { jwt.Error } {
    let claims = jwt.Claims { sub: .Some(user.clone()), exp: .Some(now + 3600) }
    jwt.sign(jwt.Header.new(.HS256), claims, key)?
}

pub fn user_of(key: jwt.VerifyingKey, token: str, now: i64) -> Option<str>
    fails { jwt.Error }
{
    let allowed_algorithms = jwt.AlgorithmSet.only(.HS256)
    let rules = jwt.Validation { allowed_algorithms, now }
    jwt.verify_claims(token, key, rules)?.claims.sub.clone()
}

test "a token ends after an hour" {
    let secret = "a key with at least 32 characters"
    let token = issue(jwt.SigningKey.hs256(secret)?, "ada", 1_000)?
    let key = jwt.VerifyingKey.hs256(secret)?
    assert user_of(key, token, 1_500)? == .Some("ada")
    assert (try user_of(key, token, 9_000)).is_err()
}
```

It knows HS256, HS384, HS512 and EdDSA. RSA and ECDSA tokens, which many sign-in providers send, are not
supported.

## TLS

The [HTTP client](./http-client.md) uses Blood's own TLS 1.3 for `https` addresses, so the warning above
covers it as well. `tls` and `tls.io` are for building a server or another protocol on it. There are no
older versions of TLS, no client certificates and no check for revoked certificates.
