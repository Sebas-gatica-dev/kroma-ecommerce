import Link from 'next/link';
import { getCatalog } from '@/lib/catalog';
import { catalogHref, catalogParams } from '@/lib/catalog/navigation';
import { ProductCard } from '@/components/product-card';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Catálogo' };
export default async function Catalog({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  let query;
  try { query = catalogParams(params); }
  catch { return <main id="contenido" className="listing-page"><div className="catalog-state" role="alert"><h1>Los filtros del catálogo no son válidos</h1><Link href="/productos">Restablecer filtros</Link></div></main>; }
  const { search: q, category, sort, page, perPage } = query;
  let result: Awaited<ReturnType<typeof getCatalog>> | null = null;
  try { result = await getCatalog(query); } catch { /* Render recoverable state. */ }
  const link = (nextPage: number) => catalogHref({ ...query, page: nextPage });
  return <main id="contenido" className="listing-page" data-figma-node="94:8"><div className="listing-toolbar"><h1>{q ? `Resultados para «${q}»` : category ? category.toUpperCase() : 'PRODUCTOS'}</h1><form action="/productos"><input type="hidden" name="q" value={q} /><input type="hidden" name="category" value={category} /><input type="hidden" name="perPage" value={perPage} /><label className="sr-only" htmlFor="catalog-sort">Ordenar productos</label><select id="catalog-sort" name="sort" defaultValue={sort}><option value="latest">Más recientes</option><option value="price-asc">Menor precio</option><option value="price-desc">Mayor precio</option><option value="name">Nombre</option></select><button>Ordenar</button></form></div>
    {!result ? <div className="catalog-state" role="alert"><h2>No pudimos cargar los productos</h2><Link href={link(page)}>Volver a intentar</Link></div> : !result.products.length ? <div className="catalog-state"><h2>No encontramos productos</h2><Link href="/productos">Ver todos los productos</Link></div> : <><div className="product-grid">{result.products.map(product => <ProductCard key={product.id} product={product} />)}</div><nav className="catalog-pagination" aria-label="Páginas del catálogo">{page > 1 && <Link href={link(page - 1)}>Anterior</Link>}<span>Página {page} de {Math.max(1, result.totalPages)}</span>{page < result.totalPages && <Link href={link(page + 1)}>Ver más productos ↓</Link>}</nav></>}
  </main>;
}
