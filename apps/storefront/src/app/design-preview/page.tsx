import { notFound } from 'next/navigation';
import { HomeCatalog } from '@/components/home-catalog';
import type { CatalogProduct } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Referencia visual', robots: { index: false, follow: false } };

export default function DesignPreview() {
  if (process.env.NODE_ENV === 'production' && process.env.KROMA_DESIGN_PREVIEW !== 'true') notFound();
  const products: CatalogProduct[] = Array.from({ length: 8 }, (_, index) => ({
    id: index + 1, slug: `referencia-${index + 1}`, name: 'Gorillaz', descriptionHtml: '', shortDescriptionHtml: 'Baby Tee', images: [],
    price: { currencyCode: 'ARS', amountMinor: '2500000', minorUnit: 2, regularAmountMinor: '2500000', onSale: false, display: '$25.000' },
    availability: { inStock: true, stockStatus: 'instock', purchasable: false }, categories: [], updatedAt: null,
  }));
  return <HomeCatalog products={products} reference />;
}

