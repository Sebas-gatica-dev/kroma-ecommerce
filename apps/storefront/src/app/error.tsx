'use client';

import Link from 'next/link';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="status-page"><h1>No pudimos cargar esta página</h1><p>Intentá nuevamente en unos momentos.</p><button type="button" onClick={reset}>Volver a intentar</button><Link href="/">Volver al inicio</Link></main>;
}
