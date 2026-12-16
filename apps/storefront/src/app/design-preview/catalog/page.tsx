import { notFound } from 'next/navigation';
import { ProductCard } from '@/components/product-card';
import { designProducts } from '@/lib/design-fixtures';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Referencia de catálogo', robots: { index: false, follow: false } };
export default function CatalogPreview() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <main id="contenido" className="listing-page" data-figma-node="94:8"><div className="listing-toolbar"><h1>REMERAS | BABY TEE</h1><select aria-label="Orden de referencia" disabled><option>Destacados</option></select></div><div className="product-grid">{designProducts(12).map(product => <ProductCard key={product.id} product={product} reference />)}</div><div className="catalog-pagination"><div className="catalog-more-reference"><img src="/design/new-94-8-imgRectangle12.svg" width="56.594" height="47.9661" alt="" /><img src="/design/new-94-8-imgArrowDown3.svg" width="43" height="43" alt="Más productos (referencia visual)" /></div><span className="sr-only">Referencia visual · 12 espacios del diseño</span></div></main>;
}

