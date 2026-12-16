import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CustomerAccess } from '@/components/customer-access';
import { currentCustomer } from '@/lib/server/customer-auth';
import '@/styles/customer.css';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mi cuenta', robots: { index: false, follow: false } };
export default async function Account() {
  let customer;
  try { customer = await currentCustomer(); }
  catch { return <main id="contenido" className="customer-page"><section><h1>Mi cuenta</h1><p role="alert">No pudimos consultar tu sesión. Intentá nuevamente.</p><Link href="/mi-cuenta">Volver a intentar</Link></section></main>; }
  if (!customer) redirect('/ingresar');
  return <main id="contenido" className="customer-page"><section><p className="customer-eyebrow">MI CUENTA</p><h1>Hola, {customer.name}</h1><p>Tu sesión de cliente está iniciada.</p><ul className="customer-links"><li><Link href="/productos">Explorar productos</Link></li><li><Link href="/checkout">Continuar la compra</Link></li></ul><CustomerAccess logout /></section></main>;
}
