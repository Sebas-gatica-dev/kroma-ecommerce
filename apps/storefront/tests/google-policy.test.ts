import test from 'node:test';
import assert from 'node:assert/strict';
import { googleIdentity, OAuthAttempts } from '../src/lib/google-policy';
import { generateKeyPairSync, sign } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
const now = 1000000;
const payload = { iss: 'https://accounts.google.com', sub: '123', email: 'customer@example.invalid', email_verified: true, exp: 2000, nonce: 'nonce', name: 'Cliente' };
test('Google verified payload canonicalizes issuer and preserves subject', () => {
  assert.equal(googleIdentity(payload, 'nonce', now).sub, '123');
  assert.equal(googleIdentity({ ...payload, iss: 'accounts.google.com' }, 'nonce', now).iss, 'https://accounts.google.com');
});
test('Google rejects missing verification, nonce, expiry and unrelated issuer', () => {
  for (const change of [{ email_verified: false }, { nonce: 'other' }, { exp: 500 }, { iss: 'https://attacker.invalid' }, { sub: '' }]) assert.throws(() => googleIdentity({ ...payload, ...change }, 'nonce', now));
});
test('OAuth attempt requires browser binding, expires, and is single-use', () => {
  const store = new OAuthAttempts();
  store.put('state', { binding: 'browser', nonce: 'nonce', verifier: 'secret', expires: now + 10 }, now);
  assert.equal(store.take('state', 'attacker', now), null);
  assert.equal(store.take('state', 'browser', now)?.verifier, 'secret');
  assert.equal(store.take('state', 'browser', now), null);
  store.put('expired', { binding: 'browser', nonce: 'nonce', verifier: 'secret', expires: now }, now);
  assert.equal(store.take('expired', 'browser', now + 1), null);
});
test('Google library verifies JWT signature and rejects a forged signature or audience (local keys)', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const epoch = Math.floor(Date.now() / 1000);
  const content = [Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'local-test' })).toString('base64url'), Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'test-client', sub: '123', iat: epoch, exp: epoch + 300 })).toString('base64url')].join('.');
  const jwt = content + '.' + sign('RSA-SHA256', Buffer.from(content), privateKey).toString('base64url');
  const certs = { 'local-test': publicKey.export({ type: 'spki', format: 'pem' }).toString() };
  const client = new OAuth2Client();
  assert.equal((await client.verifySignedJwtWithCertsAsync(jwt, certs, 'test-client', ['https://accounts.google.com'])).getPayload()?.sub, '123');
  await assert.rejects(client.verifySignedJwtWithCertsAsync(content + '.' + Buffer.alloc(256).toString('base64url'), certs, 'test-client', ['https://accounts.google.com']));
  await assert.rejects(client.verifySignedJwtWithCertsAsync(jwt, certs, 'different-client', ['https://accounts.google.com']));
});
