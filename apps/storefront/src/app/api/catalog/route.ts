import { getCatalog, parseCatalogQuery, publicCatalogError } from '@/lib/catalog';

export async function GET(request: Request) {
  try {
    const result = await getCatalog(parseCatalogQuery(new URL(request.url).searchParams));
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const result = publicCatalogError(error);
    return Response.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
  }
}
