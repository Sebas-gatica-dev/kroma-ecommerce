import { getProductBySlug, publicCatalogError } from '@/lib/catalog';

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const product = await getProductBySlug(slug);
    if (!product) return Response.json({ error: { code: 'NOT_FOUND', message: 'No encontramos ese producto.', recoverable: false } }, { status: 404 });
    return Response.json(product, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const result = publicCatalogError(error);
    return Response.json(result.body, { status: result.status });
  }
}
