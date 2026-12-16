'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { validateCart } from '@/lib/cart';
import { formatMinorAmount } from '@/lib/money';

type Quote = { customer: 'guest' | 'customer'; currency: string; minorUnit: number; lines: { id: number; name: string; quantity: number; amount: string }[]; subtotal: string; shipping: string; tax: string; total: string; rates: { id: string; label: string; amount: string }[]; selectedRate: string; paymentMethods: { id: string; label: string }[]; paymentNotice: string };
type Order = { id: number; status: string; paid: boolean; total: string; currency: string; message: string };
const provinces: Record<string, string> = { B: 'Buenos Aires', C: 'Ciudad Autónoma de Buenos Aires', K: 'Catamarca', H: 'Chaco', U: 'Chubut', X: 'Córdoba', W: 'Corrientes', E: 'Entre Ríos', P: 'Formosa', Y: 'Jujuy', L: 'La Pampa', F: 'La Rioja', M: 'Mendoza', N: 'Misiones', Q: 'Neuquén', R: 'Río Negro', A: 'Salta', J: 'San Juan', D: 'San Luis', Z: 'Santa Cruz', S: 'Santa Fe', G: 'Santiago del Estero', V: 'Tierra del Fuego', T: 'Tucumán' };
export function Checkout() {
  const [csrf, setCsrf] = useState(''); const [enabled, setEnabled] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null); const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [uncertain, setUncertain] = useState(false);
  const [payment, setPayment] = useState(''); const [rate, setRate] = useState('');
  const revision = useRef(0); const quotedItems = useRef('');
  useEffect(() => { const invalidate = () => { revision.current++; setQuote(null); setPayment(''); }; window.addEventListener('storage', invalidate); window.addEventListener('focus', invalidate); return () => { window.removeEventListener('storage', invalidate); window.removeEventListener('focus', invalidate); }; }, []);
  useEffect(() => { let active = true; fetch('/api/checkout', { cache: 'no-store' }).then(r => r.json()).then(r => { if (active) { setCsrf(r.csrf); setEnabled(r.enabled); } }).catch(() => { if (active) setError('No pudimos iniciar el checkout.'); }); return () => { active = false; }; }, []);
  const amount = (value: string) => quote ? formatMinorAmount(value, quote.minorUnit, quote.currency) : '';
  async function request(data: unknown) {
    const response = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Checkout-CSRF': csrf }, body: JSON.stringify(data) });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.message || 'No pudimos completar la solicitud.'), { status: response.status });
    return result;
  }
  async function calculate(form: HTMLFormElement) {
    setBusy(true); setError(''); setQuote(null); setPayment('');
    const currentRevision = revision.current;
    try {
      const data = new FormData(form); const address = Object.fromEntries(['email', 'first_name', 'last_name', 'address_1', 'city', 'state', 'postcode', 'phone'].map(key => [key, String(data.get(key) || '')]));
      const items = validateCart(JSON.parse(localStorage.getItem('kroma-cart') || '[]'));
      const result = await request({ action: 'quote', items, address, ...(rate ? { shippingRate: rate } : {}) });
      if (currentRevision === revision.current) { setQuote(result); setRate(result.selectedRate); quotedItems.current = JSON.stringify(items); setUncertain(false); }
    } catch (e) { setError(e instanceof Error ? e.message : 'No pudimos calcular la compra.'); } finally { setBusy(false); }
  }
  async function submit() {
    try { if (JSON.stringify(validateCart(JSON.parse(localStorage.getItem('kroma-cart') || '[]'))) !== quotedItems.current) { setQuote(null); setPayment(''); setError('El carrito cambió. Volvé a calcular la compra.'); return; } } catch { setError('No pudimos leer el carrito. Volvé a calcular.'); return; }
    setBusy(true); setError(''); setUncertain(true);
    try { const result = await request({ action: 'submit', expectedTotal: quote?.total, paymentMethod: payment }); setOrder(result.order); setUncertain(false); }
    catch (e) { setError(e instanceof Error ? e.message : 'No recibimos la respuesta. Consultá el estado antes de volver a confirmar.'); }
    finally { setBusy(false); }
  }
  async function recover() {
    setBusy(true); setError('');
    try { const result = await request({ action: 'status' }); if (result.order) setOrder(result.order); else setError('No hay un pedido confirmado en esta sesión. Podés volver a revisar y confirmar.'); setUncertain(false); }
    catch (e) { setError(e instanceof Error ? e.message : 'No pudimos consultar el estado.'); } finally { setBusy(false); }
  }
  return <><div className="checkout-main"><header className="checkout-header"><Link href="/productos" aria-label="Volver al catálogo"><img src="/design/new-143-91-imgArrowLeft.svg" width="34" height="34" alt="" /></Link><Link href="/" className="checkout-logo" aria-label="Kroma inicio"><img src="/design/brand-logo.png" width="437" height="167" alt="Kroma" /></Link></header><ol className="checkout-steps"><li aria-current={!quote ? 'step' : undefined}>1. ENVÍO</li><li aria-current={quote && !order ? 'step' : undefined}>2. PAGO</li><li aria-current={order ? 'step' : undefined}>3. REVISIÓN</li></ol>
  <div className="checkout-fields"><h1>Finalizar compra</h1><p>Podés comprar como invitado. <Link href="/ingresar">Ingresar con tu cuenta o Google</Link> es opcional.</p>{!enabled && <p role="status">El checkout todavía no está habilitado en este entorno.</p>}{error && <p role="alert" className="checkout-error">{error}</p>}
  {order ? <section aria-label="Estado del pedido"><h2>Pedido #{order.id}</h2><p>{order.message}</p><p>Estado: {order.status} · {order.paid ? 'Pago confirmado por WooCommerce' : 'Sin pago confirmado'}</p><Link href="/productos">Volver al catálogo</Link></section> : <><form onChange={() => { revision.current++; setQuote(null); setPayment(''); }} onSubmit={e => { e.preventDefault(); void calculate(e.currentTarget); }}><h2>CONTACTO</h2><label>Email<input name="email" type="email" autoComplete="email" required maxLength={150} /></label><div className="checkout-two"><label>Nombre<input name="first_name" autoComplete="given-name" required maxLength={80} /></label><label>Apellido<input name="last_name" autoComplete="family-name" required maxLength={80} /></label></div><label>Teléfono<input name="phone" type="tel" autoComplete="tel" required maxLength={30} /></label><h2>OPCIONES DE ENVÍO</h2><p>Origen KROMA: 1846. Argentina.</p><label>Dirección<input name="address_1" autoComplete="street-address" required maxLength={150} /></label><div className="checkout-two"><label>Provincia<select name="state" defaultValue="B">{Object.entries(provinces).map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select></label><label>Localidad<input name="city" autoComplete="address-level2" required maxLength={80} /></label></div><label>Código postal<input name="postcode" autoComplete="postal-code" required maxLength={8} pattern="([0-9]{4}|[A-Za-z][0-9]{4}[A-Za-z]{3})" /></label>{quote && quote.rates.length > 0 && <label>Método de envío<select value={rate} onChange={e => { setRate(e.target.value); setQuote(null); }}>{quote.rates.map(r => <option key={r.id} value={r.id}>{r.label} — {amount(r.amount)}</option>)}</select></label>}<button disabled={!enabled || !csrf || busy || uncertain}>Calcular y revisar importes</button></form>
  {quote && <section className="checkout-payment"><h2>MEDIO DE PAGO</h2>{quote.rates.length === 0 ? <p role="status">No hay métodos de envío disponibles para este destino. No significa envío gratis.</p> : <><p>{quote.paymentNotice}</p>{quote.paymentMethods.map(method => <label key={method.id}><input type="radio" name="payment" value={method.id} checked={payment === method.id} onChange={() => setPayment(method.id)} />{method.label}</label>)}{quote.paymentMethods.length === 0 && <p role="status">No hay un medio de pago habilitado. No se creó un pedido.</p>}<button disabled={!payment || busy || uncertain} onClick={() => void submit()}>Confirmar {payment === 'kroma_test_pending' ? 'pedido de prueba sin cobro' : 'compra'}</button></>}</section>}{uncertain && <button disabled={busy} onClick={() => void recover()}>Consultar estado del intento</button>}</>}{busy && <p role="status">Consultando WooCommerce…</p>}</div></div>
  <aside className="checkout-summary"><h2>MI COMPRA</h2>{quote ? <><p>{quote.customer === 'customer' ? 'Compra asociada a tu cuenta de cliente.' : 'Compra como invitado.'}</p><ul>{quote.lines.map(line => <li key={line.id}>{line.quantity} × {line.name}<strong>{amount(line.amount)}</strong></li>)}</ul><dl><div><dt>Productos</dt><dd>{amount(quote.subtotal)}</dd></div><div><dt>Envío</dt><dd>{quote.rates.length ? amount(quote.shipping) : 'Sin cobertura'}</dd></div><div><dt>Impuestos</dt><dd>{amount(quote.tax)}</dd></div><div><dt>Total calculado</dt><dd>{amount(quote.total)}</dd></div></dl></> : <p>Completá tus datos para consultar productos, envío y total directamente en WooCommerce.</p>}<p className="checkout-note">Las tarifas SDD-TEST son de prueba; todavía no representan una cotización de Correo Argentino.</p></aside></>;
}
