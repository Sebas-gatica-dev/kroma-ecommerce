import { getCatalog } from '@/lib/catalog';
import { HomeCatalog } from '@/components/home-catalog';
import { redirect } from 'next/navigation';
import { catalogHref, catalogParams } from '@/lib/catalog/navigation';

export const dynamic = 'force-dynamic';

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  // Preserve old bookmarks while keeping a single catalog/filter route.
  if (Object.keys(params).length) {
    let target = '/productos?invalid=1';
    try { target = catalogHref(catalogParams(params)); } catch { /* Show the explicit invalid-filter state. */ }
    redirect(target);
  }
  let products: Awaited<ReturnType<typeof getCatalog>>['products'] = [];
  let error = false;
  try { ({ products } = await getCatalog({ perPage: 8 })); }
  catch { error = true; }
  return <HomeCatalog products={products} error={error} />;
}
