'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { CatalogProduct } from '@/lib/catalog/types';
import { useCart } from './cart-provider';

export function ProductDetail({ product }: { product: CatalogProduct }) {
  const [imageIndex, setImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [postal, setPostal] = useState('');
  const [shipping, setShipping] = useState('');
  const cart = useCart();
  const active = product.images[imageIndex];
  return <main id="contenido" className="product-detail" data-figma-node="106:8">
    <div className="detail-toolbar"><Link href="/productos">Volver al catálogo</Link></div>
    <div className="product-detail__layout">
      <div className="product-detail__gallery" aria-label="Imágenes del producto"><div className="product-thumbnails">{product.images.map((image, index) => <button key={image.id} type="button" aria-label={`Ver imagen ${index + 1}`} aria-pressed={imageIndex === index} onClick={() => setImageIndex(index)}><img src={image.src} alt={image.alt || product.name} width="153" height="205" /></button>)}</div><div className="product-main-image">{active ? <img src={active.src} alt={active.alt || product.name} width="608" height="690" /> : <div className="product-image-placeholder" role="img" aria-label="Imagen no disponible" />}</div></div>
      <section className="product-detail__information" aria-labelledby="product-title"><p className="product-category">{product.categories.map(c => c.name).join(' | ') || 'REMERAS'}</p><h1 id="product-title">{product.name}</h1><p className="product-detail__price">{product.price.display}</p>
        <details className="payment-information"><summary><img src="/design/new-106-8-imgHangtag.svg" width="12" height="12" alt="" /> Consultá las opciones de pago</summary><p>Los medios, cuotas y descuentos disponibles se confirman en el checkout de WooCommerce.</p></details>
        <label className="detail-field">Talle<select disabled aria-describedby="size-note"><option>Único</option></select></label><p id="size-note" className="detail-muted">Este producto simple no tiene variantes de talle configuradas.</p>
        <label className="detail-field">Cantidad<input type="number" min="1" max="10" value={quantity} onChange={e => setQuantity(Math.max(1, Math.min(10, Math.floor(Number(e.target.value)) || 1)))} /></label>
        <button className="figma-action detail-add" disabled={!product.availability.inStock || !product.availability.purchasable} onClick={() => cart.add(product.id, quantity)}><img src="/design/new-106-8-imgRectangle15.svg" width="379.673" height="47.9661" alt="" /><span>{product.availability.inStock ? 'Agregar al carrito' : 'Agotado'}</span></button>
        <form className="shipping-estimator detail-shipping" onSubmit={e => { e.preventDefault(); setShipping('Las opciones y el costo final se confirman en WooCommerce.'); }}><label htmlFor="detail-postal"><img src="/design/new-106-8-imgQuickDelivery.svg" width="24" height="24" alt="" /> Calculá el costo del envío</label><div><input id="detail-postal" placeholder="Código postal" value={postal} onChange={e => setPostal(e.target.value)} maxLength={12} required /><button>Calcular</button></div><p role="status">{shipping}</p></form>
      </section>
    </div>
    <section className="product-description" aria-label="Descripción"><div dangerouslySetInnerHTML={{ __html: product.descriptionHtml }} /><section><h2><img src="/design/new-106-8-imgClock.svg" width="21" height="21" alt="" /> Tiempo de producción</h2><p>Consultá el plazo de preparación de este producto antes de comprar.</p></section><section><h2><img src="/design/new-106-8-imgQuickDelivery1.svg" width="22" height="22" alt="" /> Envíos y puntos de retiro</h2><p>Las opciones disponibles se confirman al iniciar la compra.</p></section><section><h2><img src="/design/new-106-8-imgCreditCard.svg" width="22" height="22" alt="" /> Medios de pago</h2><p>Consultá las opciones habilitadas en WooCommerce.</p></section><section><h2><img src="/design/new-106-8-imgPin.svg" width="22" height="22" alt="" /> Guía de talles</h2><p>Consultanos las medidas de este producto.</p></section></section>
  </main>;
}


