import Link from 'next/link';
import { CartButton } from './cart-provider';
import { CatalogSearch } from './catalog-search';

/* Original exported Figma resources are deliberately kept at their native sizes. */
export function SiteHeader() {
  return (
    <header className="site-header" data-figma-node="3:2">
      <a className="skip-link" href="#contenido">Ir al contenido</a>
      <CatalogSearch />
      <Link className="brand" href="/" aria-label="KROMA, inicio">
        <img src="/design/brand-logo.png" width="437" height="167" alt="Kroma" fetchPriority="high" />
      </Link>
      <div className="header-actions">
        <Link href="/mi-cuenta" aria-label="Mi cuenta"><img src="/design/account.svg" width="30" height="30" alt="" /></Link>
        <CartButton />
      </div>
      <nav className="site-nav" aria-label="Navegación principal">
        <Link href="/">INICIO</Link>
        <Link href="/productos?category=remeras">REMERAS <img src="/design/chevron.svg" width="13" height="13" alt="" /></Link>
        <Link href="/productos?category=accesorios">ACCESORIOS <img src="/design/chevron.svg" width="13" height="13" alt="" /></Link>
        <Link href="/quienes-somos">¿QUIÉNES SOMOS?</Link>
      </nav>
    </header>
  );
}

