'use client';
import { useEffect, useState } from 'react';

export function CustomerAccess({ logout = false, enabled = true }: { logout?: boolean; enabled?: boolean }) {
  const [csrf, setCsrf] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!enabled) return; let active = true; fetch('/api/auth/csrf', { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(result => { if (active) setCsrf(result.csrf); }).catch(() => { if (active) setError('No pudimos preparar el ingreso. Recargá la página.'); }); return () => { active = false; }; }, [enabled]);
  return <form className="customer-form" onSubmit={async event => {
    event.preventDefault(); setError(''); setBusy(true);
    const values = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/auth/' + (logout ? 'logout' : 'login'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ csrf, username: values.get('username'), password: values.get('password'), returnTo: '/mi-cuenta' }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'No pudimos completar el acceso.');
      window.location.assign(result.destination === '/mi-cuenta' ? '/mi-cuenta' : '/ingresar');
    } catch (error) { setError(error instanceof Error ? error.message : 'No pudimos completar el acceso.'); setBusy(false); }
  }}>
    {!logout && <><label htmlFor="customer-user">Email o usuario<input id="customer-user" name="username" autoComplete="username" maxLength={254} required disabled={!enabled || busy} /></label><label htmlFor="customer-password">Contraseña<input id="customer-password" name="password" type="password" autoComplete="current-password" maxLength={1024} required disabled={!enabled || busy} /></label></>}
    {error && <p role="alert">{error}</p>}
    <button className="figma-action customer-cta" disabled={!enabled || !csrf || busy}><img src="/design/new-106-8-imgRectangle15.svg" width="379.673" height="47.9661" alt="" /><span>{busy ? 'Procesando…' : logout ? 'Cerrar sesión' : 'Ingresar'}</span></button>
  </form>;
}
