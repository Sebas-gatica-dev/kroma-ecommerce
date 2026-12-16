import assert from 'node:assert/strict';
import test from 'node:test';
import { createHmac } from 'node:crypto';
import { validateRevalidateRequest } from '../src/lib/revalidate';
import { renderBlockContract } from '../src/lib/blocks';

test('revalidación rechaza firma inválida y cuerpo manipulado', () => {
  const secret = 'test-secret';
  const body = JSON.stringify({
    eventId: '12345678-1234-4234-8234-123456789abc',
    event: 'product.updated',
    resourceType: 'product',
    resourceId: 7,
    slug: 'remera',
    occurredAt: new Date().toISOString(),
  });

  test('bloques desconocidos se omiten y HTML activo no pasa al contrato', () => {
    assert.equal(renderBlockContract({ blockName: 'core/html', innerHTML: '<script>alert(1)</script>' }), null);
    assert.deepEqual(renderBlockContract({ blockName: 'core/heading', attrs: { level: 1, content: '<script>x</script><strong>Historia</strong>' } }), {
      type: 'heading', level: 2, content: '<strong>Historia</strong>',
    });
    assert.equal(renderBlockContract({ blockName: 'core/image', attrs: { src: 'javascript:alert(1)', alt: 'invalida' } }), null);
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = `sha256=${createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')}`;
  assert.equal(validateRevalidateRequest({ rawBody: body, secret, signature, timestamp, event: 'product.updated' }).resourceId, 7);
  assert.throws(() => validateRevalidateRequest({ rawBody: body + ' ', secret, signature, timestamp, event: 'product.updated' }), (error: unknown) => (error as { status: number }).status === 401);
});
