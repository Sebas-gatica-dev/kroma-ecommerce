import { Checkout } from '@/components/checkout';
import '@/styles/checkout.css';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Finalizar compra', robots: { index: false, follow: false } };
export default function CheckoutPage() { return <main id="contenido" className="headless-checkout" data-figma-node="143:91"><Checkout /></main>; }
