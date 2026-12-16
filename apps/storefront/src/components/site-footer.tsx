import Link from 'next/link';

function PaymentMarks() {
  return <div className="payment-marks">
    <span className="payment-mark visa"><img src="/design/visa.png" width="40" height="40" alt="Visa" /></span>
    <span className="payment-mark mastercard"><img src="/design/mastercard.png" width="35" height="25" alt="Mastercard" /></span>
    <span className="payment-mark mercado"><img src="/design/mercado-pago.png" width="39" height="39" alt="Mercado Pago" /></span>
    <span className="payment-mark naranja"><img src="/design/naranja-x.png" width="39" height="39" alt="Naranja X" /></span>
  </div>;
}

export function SiteFooter() {
  return <footer className="site-footer" data-figma-node="61:85">
    <img className="footer-background" src="/design/footer-background.svg" width="1440" height="218" alt="" />
    <div className="footer-content">
      <div className="footer-brand">
        <Link href="/" aria-label="KROMA, inicio"><img src="/design/brand-logo.png" width="437" height="167" alt="Kroma" /></Link>
        <p>Diseño y fabricación desde 2026</p>
      </div>
      <nav className="footer-navigation" aria-label="Páginas">
        <p>Páginas</p>
        <Link href="/productos?category=remeras">Remeras</Link>
        <Link href="/productos?category=accesorios">Accesorios</Link>
        <Link href="/quienes-somos">¿Quiénes somos?</Link>
      </nav>
      <div className="footer-contact">
        <p>Contactanos</p>
        <a href="mailto:kromamensajeria@gamil.com">kromamensajeria@gamil.com</a>
      </div>
      <div className="footer-payment"><span>Medios de pago</span><PaymentMarks /></div>
      <div className="footer-shipping"><span>Medios de envío</span><img className="shipping-mark" src="/design/correo-argentino.png" width="40" height="25" alt="Correo Argentino" /></div>
      <a className="footer-instagram" href="https://instagram.com/" aria-label="Instagram" rel="noreferrer">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/></svg>
      </a>
      <p className="footer-copyright">Copyright Kroma - 2026. Todos los derechos reservados</p>
    </div>
  </footer>;
}
