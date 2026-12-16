import { ProductCard } from './product-card';
import Link from 'next/link';
import { StoreBenefits } from './store-benefits';
import type { CatalogProduct } from '@/lib/catalog';

export function HomeCatalog({ products, heading = 'Lo más elegido', reference = false, error = false, query = '' }: {
  products: CatalogProduct[]; heading?: string; reference?: boolean; error?: boolean; query?: string;
}) {
  return <main id="contenido" className="home-page">
    <section className="brand-hero" aria-label="Kroma" data-figma-node="12:25" />
    <StoreBenefits reference={reference} />
    <section className={`home-catalog${reference ? ' home-catalog--reference' : ''}`} id="catalogo" aria-labelledby="catalog-title">
      <h1 className="section-heading" id="catalog-title"><img src="/design/featured-banner.svg" width="235.016" height="47.9661" alt="" /><span>{heading}</span></h1>
      {query && <p className="catalog-query">Resultados para «{query}»</p>}
      {error ? <div className="catalog-state" role="alert"><h2>No pudimos cargar los productos</h2><p>Volvé a intentarlo en unos minutos.</p><Link href="/#catalogo">Volver a intentar</Link></div> : products.length ? <div className="product-grid">{products.map(product => <ProductCard key={product.id} product={product} reference={reference} />)}</div> : <div className="catalog-state"><h2>{query ? 'No encontramos productos' : 'Estamos preparando el catálogo'}</h2><p>{query ? 'Probá con otra búsqueda o volvé al inicio.' : 'Muy pronto vas a encontrar las novedades de Kroma acá.'}</p>{query && <Link href="/#catalogo">Ver todos los productos</Link>}</div>}
      <section className="custom-orders" aria-labelledby="custom-orders-title">
        <h2 id="custom-orders-title">Consultanos por compras mayoristas<br />y trabajos personalizados</h2>
        <p>Si tenés alguna idea en mente, escribinos que lo diseñamos juntas :)</p>
        <a href="mailto:kromamensajeria@gamil.com" className="custom-orders__button"><img src="/design/featured-banner.svg" width="235.016" height="47.9661" alt="" /><span>Contactanos</span></a>
      </section>
    </section>
  </main>;
}
