export interface CatalogImage {
  id: number;
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
}

export interface CatalogProduct {
  id: number;
  slug: string;
  name: string;
  descriptionHtml: string;
  shortDescriptionHtml: string;
  images: CatalogImage[];
  price: {
    currencyCode: string;
    amountMinor: string;
    minorUnit: number;
    regularAmountMinor: string;
    onSale: boolean;
    display: string;
  };
  availability: {
    inStock: boolean;
    stockStatus: 'instock' | 'outofstock' | 'onbackorder';
    purchasable: boolean;
  };
  categories: { id: number; name: string; slug: string }[];
  updatedAt: string | null;
}

export type CatalogSort = 'latest' | 'price-asc' | 'price-desc' | 'name';
export interface CatalogQuery {
  search?: string;
  category?: string;
  page?: number;
  perPage?: number;
  sort?: CatalogSort;
}
export interface CatalogPage {
  products: CatalogProduct[];
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}
