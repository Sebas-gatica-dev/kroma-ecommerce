import assert from 'node:assert/strict';
import test from 'node:test';
import { customerReturn, sameOrigin } from '../src/lib/auth-policy';
test('customer destinations never redirect to external URLs or administration', () => {
  for (const value of ['https://evil.test', '//evil.test', '/wp-admin/', '/api/auth/login', '\\evil.test', undefined, ['https://evil.test']]) assert.equal(customerReturn(value), '/mi-cuenta');
});
test('customer POST origin must exactly match scheme host and port', () => {
  assert.equal(sameOrigin('http://localhost:3010', 'http://localhost:3010/api/auth/login'), true);
  for (const value of [null, 'http://evil.test', 'http://localhost:3000', 'https://localhost:3010', 'null']) assert.equal(sameOrigin(value, 'http://localhost:3010/api/auth/login'), false);
});
