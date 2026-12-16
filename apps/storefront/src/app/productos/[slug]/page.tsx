import { notFound } from 'next/navigation';
import { getProductBySlug } from '@/lib/catalog';
import type { Metadata } from 'next';
import { ProductDetail } from '@/components/product-detail';
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  return { title: product?.name ?? 'Producto no encontrado' };
}
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = await getProductBySlug((await params).slug);
  if (!product) notFound();
  return <ProductDetail product={product} />;
}
