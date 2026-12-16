import Link from 'next/link';

export default function NotFound() {
  return <main className="status-page"><h1>No encontramos ese producto</h1><p>Puede haber cambiado o ya no estar disponible.</p><Link href="/">Volver al catálogo</Link></main>;
}
