export interface CartIntent { product_id: number; quantity: number }
/** Only identity and quantity are persisted. Prices are always fetched again. */
export function validateCart(value: unknown): CartIntent[] {
  if (!Array.isArray(value) || value.length > 20) throw new Error('El carrito admite hasta 20 productos.');
  const ids = new Set<number>();
  return value.map(item => {
    if (!item || typeof item !== 'object' || Object.keys(item).length !== 2 || !Number.isSafeInteger(item.product_id) || item.product_id < 1 || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10 || ids.has(item.product_id)) throw new Error('Producto o cantidad no válidos.');
    ids.add(item.product_id);
    return { product_id: item.product_id, quantity: item.quantity };
  });
}
