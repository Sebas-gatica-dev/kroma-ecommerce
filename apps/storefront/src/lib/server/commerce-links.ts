import 'server-only';

export function getCommerceLinks() {
  let base: URL;
  try { base = new URL(process.env.WOOCOMMERCE_PUBLIC_URL || process.env.WOOCOMMERCE_URL || 'http://localhost:8080'); }
  catch { throw new Error('URL pública de la tienda no válida.'); }
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) throw new Error('URL pública de la tienda no válida.');
  function path(value: string | undefined, fallback: string) {
    const segment = value || fallback;
    if (!segment.startsWith('/') || segment.startsWith('//') || /[\\?#\u0000-\u0020]/.test(segment)) throw new Error('Ruta pública de la tienda no válida.');
    return base.href.replace(/\/$/, '') + segment;
  }
  return {
    accountUrl: path(process.env.WOOCOMMERCE_ACCOUNT_PATH, '/my-account/'),
    cartUrl: path(process.env.WOOCOMMERCE_CART_PATH, '/cart/'),
  };
}
