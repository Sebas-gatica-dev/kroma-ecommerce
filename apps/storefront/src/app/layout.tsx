import type { Metadata } from 'next';
import '@fontsource-variable/source-sans-3';
import './globals.css';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { CartProvider } from '@/components/cart-provider';
import { localHandoffBase } from '@/lib/checkout-link';

export const metadata: Metadata = {
  title: { default: 'KROMA', template: '%s · KROMA' },
  description: 'Remeras y accesorios KROMA.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-AR"><body><CartProvider handoffBase={localHandoffBase(process.env.NODE_ENV, process.env.WOOCOMMERCE_PUBLIC_URL)}><div className="site-shell"><SiteHeader />{children}<SiteFooter /></div></CartProvider></body></html>;
}
