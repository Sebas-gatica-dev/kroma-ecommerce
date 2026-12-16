'use client';
import { catalogHref } from '@/lib/catalog/navigation';
import { parseCatalogQuery } from '@/lib/catalog/query';

export function CatalogSearch() {
  return <form className="site-search" action="/productos" method="get" role="search" onSubmit={event => {
    event.preventDefault();
    const search = String(new FormData(event.currentTarget).get('q') || '');
    let previous = {};
    if (location.pathname === '/productos') {
      try { previous = parseCatalogQuery(new URLSearchParams(location.search)); } catch { /* A new search repairs malformed filters. */ }
    }
    location.assign(catalogHref({ ...previous, search, page: 1 }));
  }}>
    <label className="sr-only" htmlFor="catalog-search">Buscar productos</label>
    <input id="catalog-search" type="search" name="q" placeholder="Buscar" maxLength={100} />
    <button type="submit" aria-label="Buscar"><img src="/design/search.svg" width="14" height="14" alt="" /></button>
  </form>;
}
