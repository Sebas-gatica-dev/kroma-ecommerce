'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { CatalogProduct } from '@/lib/catalog/types';
import { formatMinorAmount } from '@/lib/money';
import { validateCart, type CartIntent } from '@/lib/cart';
import Link from 'next/link';

const CartContext = createContext<{ add: (id: number, quantity: number) => void; open: () => void } | null>(null);
export function useCart() { const cart = useContext(CartContext); if (!cart) throw new Error('Carrito no disponible.'); return cart; }
export function CartButton() { const cart = useCart(); return <button type="button" aria-label="Ver carrito" onClick={cart.open}><img src="/design/cart.svg" width="31" height="31" alt="" /></button>; }

export function CartProvider({ children }: { children: React.ReactNode; handoffBase: string | null }) {
  const [items, setItems] = useState<CartIntent[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [postal, setPostal] = useState('');
  const [shippingNote, setShippingNote] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const requestSequence = useRef(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => { try { setItems(validateCart(JSON.parse(localStorage.getItem('kroma-cart') || '[]'))); } catch { try { localStorage.removeItem('kroma-cart'); } catch { /* Storage unavailable. */ } } });
    return () => cancelAnimationFrame(frame);
  }, []);
  const save = (next: CartIntent[]) => { setItems(next); try { localStorage.setItem('kroma-cart', JSON.stringify(next)); } catch { /* In-memory cart remains available. */ } };
  const refresh = useCallback(async (next: CartIntent[]) => {
    const sequence = ++requestSequence.current;
    setLoading(true); setError(''); setProducts([]);
    try {
      const response = await fetch('/api/cart/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) });
      const result = await response.json();
      if (sequence !== requestSequence.current) return;
      if (!response.ok) throw new Error(result.message || 'No pudimos actualizar el carrito.');
      setProducts(result.products);
    } catch (error) { if (sequence === requestSequence.current) setError(error instanceof Error ? error.message : 'No pudimos actualizar el carrito.'); }
    finally { if (sequence === requestSequence.current) setLoading(false); }
  }, []);
  const open = () => { trigger.current = document.activeElement as HTMLElement; dialog.current?.showModal(); void refresh(items); };
  const close = () => { dialog.current?.close(); trigger.current?.focus(); };
  const change = (id: number, quantity: number) => {
    const next = quantity ? items.map(item => item.product_id === id ? { ...item, quantity } : item) : items.filter(item => item.product_id !== id);
    save(validateCart(next)); void refresh(next);
  };
  const add = (id: number, quantity: number) => {
    const found = items.find(item => item.product_id === id);
    try {
      const next = validateCart(found ? items.map(item => item.product_id === id ? { ...item, quantity: Math.min(10, item.quantity + quantity) } : item) : [...items, { product_id: id, quantity }]);
      save(next); trigger.current = document.activeElement as HTMLElement; dialog.current?.showModal(); void refresh(next);
    } catch (error) { setError(error instanceof Error ? error.message : 'Carrito no válido.'); dialog.current?.showModal(); }
  };
  const subtotal = products.length && products.every(p => p.price.currencyCode === products[0].price.currencyCode && p.price.minorUnit === products[0].price.minorUnit) ? formatMinorAmount(products.reduce((sum, p) => sum + BigInt(p.price.amountMinor) * BigInt(items.find(item => item.product_id === p.id)?.quantity || 0), 0n).toString(), products[0].price.minorUnit, products[0].price.currencyCode) : null;
  const canCheckout = items.length > 0 && !loading && !error && products.length === items.length;
  return <CartContext.Provider value={{ add, open }}>{children}<dialog ref={dialog} className="cart-drawer" aria-labelledby="cart-title" onClick={event => { if (event.target === dialog.current) close(); }}>
    <button className="cart-close" aria-label="Cerrar carrito" onClick={close}><img src="/design/new-141-2-imgClose.svg" width="31" height="23" alt="" /></button>
    <h2 id="cart-title">MI CARRITO</h2>
    {loading && <p role="status">Actualizando productos…</p>}
    {error && <p role="alert">{error} <button onClick={() => void refresh(items)}>Reintentar</button></p>}
    {!items.length && <p>Tu carrito está vacío.</p>}
    <ul className="cart-lines">{items.map(item => { const product = products.find(p => p.id === item.product_id); return <li key={item.product_id}>
      {product?.images[0] && <img className="cart-product-image" src={product.images[0].src} alt={product.images[0].alt || product.name} width="53" height="71" />}
      <div className="cart-product-info"><h3>{product?.name || `Producto ${item.product_id}`}</h3><div className="cart-quantity"><button disabled={item.quantity <= 1 || loading} aria-label={`Reducir cantidad de ${product?.name || item.product_id}`} onClick={() => change(item.product_id, item.quantity - 1)}>−</button><span aria-label="Cantidad">{item.quantity}</span><button disabled={item.quantity >= 10 || loading} aria-label={`Aumentar cantidad de ${product?.name || item.product_id}`} onClick={() => change(item.product_id, item.quantity + 1)}>+</button></div></div>
      <p>{product ? formatMinorAmount((BigInt(product.price.amountMinor) * BigInt(item.quantity)).toString(), product.price.minorUnit, product.price.currencyCode) : ''}</p><button className="cart-remove" aria-label={`Quitar ${product?.name || item.product_id}`} onClick={() => change(item.product_id, 0)}><img src="/design/new-141-2-imgTrash.svg" width="16" height="16" alt="" /></button>
    </li>; })}</ul>
    {subtotal && !loading && !error && <p className="cart-total"><span>Subtotal</span><span>{subtotal}</span></p>}
    <form className="shipping-estimator" onSubmit={e => { e.preventDefault(); setShippingNote('El costo y las opciones de envío se confirman en WooCommerce al iniciar la compra.'); }}><label htmlFor="cart-postal">Calculá el costo de envío</label><div><input id="cart-postal" value={postal} onChange={e => setPostal(e.target.value)} placeholder="Código postal" maxLength={12} required /><button>Calcular</button></div><p role="status">{shippingNote}</p></form>
    {subtotal && !loading && !error && <p className="cart-total"><span>Productos</span><span>{subtotal}</span></p>}
    {canCheckout ? <Link className="figma-action cart-checkout" href="/checkout" onClick={close}><img src="/design/new-141-2-imgRectangle30.svg" width="397.935" height="47.9661" alt="" /><span>Iniciar compra</span></Link> : <p className="cart-note">{items.length ? 'Actualizá el carrito para continuar.' : 'Agregá un producto para continuar.'}</p>}
    <p className="cart-note">Envío y total final a confirmar en WooCommerce.</p><button className="cart-continue" onClick={close}>Seguir comprando</button>
  </dialog></CartContext.Provider>;
}



