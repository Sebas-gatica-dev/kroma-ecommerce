import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCart } from '../src/lib/cart';
import { localHandoffBase } from '../src/lib/checkout-link';
test('cart accepts identity and quantity only and rejects forged money or invalid quantities', () => {
  assert.deepEqual(validateCart([{ product_id: 35, quantity: 2 }]), [{ product_id: 35, quantity: 2 }]);
  for (const value of [null, [{ product_id: 35, quantity: 0 }], [{ product_id: 35, quantity: 11 }], [{ product_id: 35, quantity: 1, price: 1 }], [{ product_id: 35, quantity: 1 }, { product_id: 35, quantity: 2 }], Array.from({ length: 21 }, (_, i) => ({ product_id: i + 1, quantity: 1 }))]) assert.throws(() => validateCart(value));
});
test('hosted local cart remains disabled in production and external origins', () => {
  assert.equal(localHandoffBase('production', 'http://localhost:8080'), null);
  assert.equal(localHandoffBase('development', 'https://other.example'), null);
  assert.equal(localHandoffBase('development', 'http://user:pass@localhost:8080'), null);
  assert.equal(localHandoffBase('development', 'http://localhost:8080'), 'http://localhost:8080/');
});
