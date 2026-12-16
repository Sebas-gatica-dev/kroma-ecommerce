import { getProductsByIds, publicCatalogError, CatalogError } from '@/lib/catalog';
import { validateCart } from '@/lib/cart';

export async function POST(request: Request) {
  try {
    const text = await request.text();
    if (text.length > 4096) return Response.json({ message: 'Carrito demasiado grande.' }, { status: 413 });
    let items;
    try { items = validateCart(JSON.parse(text)); } catch { throw new CatalogError('INVALID_QUERY', 400, 'Carrito no válido.'); }
    const products = items.length ? await getProductsByIds(items.map(item => item.product_id)) : [];
    if (items.some(item => !products.some(product => product.id === item.product_id && product.availability.purchasable && product.availability.inStock))) return Response.json({ message: 'Un producto ya no está disponible. Quitalo del carrito para continuar.' }, { status: 409 });
    return Response.json({ products }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const result = publicCatalogError(error);
    return Response.json({ message: error instanceof SyntaxError ? 'Carrito no válido.' : result.body.error.message }, { status: error instanceof SyntaxError ? 400 : result.status, headers: { 'Cache-Control': 'no-store' } });
  }
}

