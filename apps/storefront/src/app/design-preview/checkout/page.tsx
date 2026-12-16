import Link from 'next/link';
import { notFound } from 'next/navigation';
import '@/styles/checkout-preview.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Referencia de envío', robots: { index: false, follow: false } };

/** Referencia del frame parcial 143:91: no inicia pedidos ni transmite datos. */
export default function CheckoutDesignPreview() {
  if (process.env.NODE_ENV === 'production' && process.env.KROMA_DESIGN_PREVIEW !== 'true') notFound();
  return <main id="main-content" className="checkout-preview" data-figma-node="143:91">
    <div className="checkout-preview-content">
      <header className="checkout-preview-header">
        <Link className="checkout-preview-back" href="/productos" aria-label="Volver al catálogo"><img src="/design/new-143-91-imgArrowLeft.svg" width="34" height="34" alt="" /></Link>
        <Link className="checkout-preview-logo" href="/" aria-label="KROMA, inicio"><img src="/design/brand-logo.png" width="437" height="167" alt="Kroma" /></Link>
      </header>
      <ol className="checkout-preview-steps" aria-label="Pasos de la compra"><li aria-current="step">1. ENVÍO</li><li>2. PAGO</li><li>3. REVISIÓN</li></ol>
      <section className="checkout-preview-contact" aria-labelledby="preview-contact-title">
        <h1 id="preview-contact-title">CONTACTO</h1>
        <label htmlFor="preview-email">Email</label>
        <div className="checkout-preview-email"><input id="preview-email" type="email" autoComplete="off" placeholder="Ej: franciscaperez@gmail.com" aria-describedby="preview-limit" /><img src="/design/search.svg" width="14" height="14" alt="" /></div>
      </section>
      <section className="checkout-preview-shipping" aria-labelledby="preview-shipping-title">
        <h2 id="preview-shipping-title">OPCIONES DE ENVÍO</h2>
        <label htmlFor="preview-postcode">Ingresá el código postal de destino para buscar opciones de envío</label>
        <div className="checkout-preview-postcode"><input id="preview-postcode" type="text" inputMode="text" maxLength={8} autoComplete="off" placeholder="Código postal" /><img src="/design/search.svg" width="14" height="14" alt="" /><button type="button" popoverTarget="preview-shipping-notice">Buscar</button></div>
        <p id="preview-limit" className="checkout-preview-notice">Vista de referencia del diseño. No se guardan estos datos ni se crean pedidos.</p>
        <div id="preview-shipping-notice" popover="auto"><p>La cotización de envío todavía requiere configurar y verificar los métodos de WooCommerce.</p><button type="button" popoverTarget="preview-shipping-notice" popoverTargetAction="hide">Cerrar</button></div>
      </section>
    </div>
    <aside className="checkout-preview-summary" aria-label="Compra de ejemplo del frame">
      <div className="checkout-preview-summary-title"><h2>MI COMPRA</h2><span aria-label="Un producto de ejemplo">1</span></div>
      <div className="checkout-preview-line"><div className="checkout-preview-placeholder" role="img" aria-label="Espacio de imagen del diseño" /><div><p>1x Baby Tee Gorillaz</p><p className="checkout-preview-size">Talle: S</p><p className="checkout-preview-price">$25.000,00</p></div></div>
      <dl><div><dt>Subtotal</dt><dd>$25.000,00</dd></div><div><dt>Total</dt><dd>$25.000,00</dd></div></dl>
      <p className="checkout-preview-sample-note">Importes y talle de muestra del frame; no es una cotización.</p>
    </aside>
  </main>;
}
