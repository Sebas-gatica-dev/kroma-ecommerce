import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CustomerAccess } from '@/components/customer-access';
import { currentCustomer, localCustomerAccess } from '@/lib/server/customer-auth';
import { googleConfig } from '@/lib/server/google-auth';
import '@/styles/customer.css';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Ingresar', robots: { index: false, follow: false } };
export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const googleFailed = (await searchParams).google === 'error';
  let available = localCustomerAccess();
  let customer = null;
  try { customer = await currentCustomer(); } catch { available = false; }
  if (customer) redirect('/mi-cuenta');
  return <main id="contenido" className="customer-page"><section><p className="customer-eyebrow">TU ESPACIO KROMA</p><h1>Ingresá a tu cuenta</h1><p>La cuenta es opcional. Podés comprar como invitado.</p>{googleFailed && <p role="alert">No pudimos completar el ingreso con Google. Intentá nuevamente o usá el método original de tu cuenta.</p>}{googleConfig() ? <form action="/api/auth/google/start" method="get"><button type="submit" className="customer-google">Continuar con Google</button></form> : <p role="status">El ingreso con Google estará disponible cuando se complete su configuración.</p>}{!available && <p role="status">El ingreso de clientes todavía no está habilitado en este entorno.</p>}<CustomerAccess enabled={available} /><p className="customer-note">El acceso administrativo se gestiona por separado.</p><ul className="customer-links"><li><Link href="/checkout">Continuar como invitado</Link></li><li><Link href="/productos">Seguir explorando productos</Link></li></ul></section></main>;
}
