import type { CatalogProduct } from './catalog/types';
/** Isolated design-only records, never merged into the WooCommerce catalog. */
export function designProducts(count: number): CatalogProduct[] {
  return Array.from({ length: count }, (_, index) => ({ id: index + 1, slug: `reference-${index + 1}`, name: 'Gorillaz', descriptionHtml: '', shortDescriptionHtml: 'Baby Tee', images: [], price: { currencyCode: 'ARS', amountMinor: '2500000', minorUnit: 2, regularAmountMinor: '2500000', onSale: false, display: '$25.000' }, availability: { inStock: true, stockStatus: 'instock', purchasable: false }, categories: [], updatedAt: null }));
}
