import Link from 'next/link';
export const metadata = { title: 'Quiénes somos' };
export default function About() {
  return <main id="contenido" className="editorial-page"><h1>Somos Kroma</h1><p>Remeras, accesorios y producción a pedido.</p><p>Estamos preparando nuestra tienda. Mientras tanto, podés conocer los productos disponibles en el catálogo.</p><Link className="text-link" href="/#catalogo">Ver productos</Link></main>;
}
