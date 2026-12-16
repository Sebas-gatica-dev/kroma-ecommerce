import Link from 'next/link';
import type { CatalogProduct } from '@/lib/catalog';

export function ProductCard({ product, reference = false }: { product: CatalogProduct; reference?: boolean }) {
  const contents = <>
    <div className="product-card__image">
      {product.images[0] ? <img src={product.images[0].src} alt={product.images[0].alt || product.name} loading="lazy" /> : <div className="product-image-placeholder" role="img" aria-label={reference ? 'Espacio de imagen del diseño' : 'Imagen del producto no disponible'} />}
      {!product.availability.inStock && <span className="stock-label">Agotado</span>}
    </div>
    <div className="product-card__info">
      <h3>{product.name}</h3>
      <div className="product-card__subtitle" dangerouslySetInnerHTML={{ __html: product.shortDescriptionHtml }} />
      <p className="product-card__price">{product.price.display}</p>
      <p className="product-card__finance">{reference ? 'Hasta 6 cuota sin intéres de $4.166,66' : 'Consultá las opciones de pago disponibles'}</p>
    </div>
  </>;
  return <article className="product-card">{reference ? contents : <Link href={`/productos/${encodeURIComponent(product.slug)}`} className="product-card__link">{contents}</Link>}</article>;
}
