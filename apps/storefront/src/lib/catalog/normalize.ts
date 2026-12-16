import sanitizeHtml from 'sanitize-html';
import { decode } from 'html-entities';
import { formatMinorAmount, isMinorAmount } from '../money/index';
import type { CatalogImage, CatalogProduct } from './types';

type RecordData = Record<string, unknown>;
const object = (value: unknown): RecordData => value && typeof value === 'object' && !Array.isArray(value) ? value as RecordData : {};
const text = (value: unknown): string => typeof value === 'string' ? decode(sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} })) : '';
const dimension = (value: unknown): number | null => typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null;
const positiveId = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

export function sanitizeDescription(value: unknown): string {
  if (typeof value !== 'string') return '';
  return sanitizeHtml(value, {
    allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'ul', 'ol', 'li', 'a', 'blockquote', 'h2', 'h3', 'h4', 'code'],
    allowedAttributes: { a: ['href', 'title', 'target', 'rel'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
    transformTags: {
      a: (_tagName, attributes) => ({
        tagName: 'a', attribs: {
          href: attributes.href || '',
          ...(attributes.title ? { title: attributes.title } : {}),
          ...(attributes.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
        },
      }),
    },
  });
}

function image(value: unknown): CatalogImage | null {
  const candidate = object(value);
  if (!positiveId(candidate.id) || typeof candidate.src !== 'string') return null;
  let url: URL;
  try { url = new URL(candidate.src); } catch { return null; }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
  return {
    id: candidate.id, src: url.href, alt: text(candidate.alt),
    width: dimension(candidate.width), height: dimension(candidate.height),
  };
}

/** Solo devuelve el contrato público; no copia SKU, metadatos ni cantidades. */
export function normalizeProduct(value: unknown): CatalogProduct | null {
  const product = object(value);
  if (product.is_password_protected === true || product.password || product.catalog_visibility === 'hidden') return null;
  if (typeof product.status === 'string' && product.status !== 'publish') return null;
  if (typeof product.type === 'string' && product.type !== 'simple') return null;
  if (!positiveId(product.id) || typeof product.slug !== 'string' || !product.slug || product.slug.length > 200 || /[\u0000-\u0020/,?#]/.test(product.slug)) throw new Error('Respuesta de producto inválida.');
  const name = text(product.name);
  const prices = object(product.prices);
  if (!name || !isMinorAmount(prices.price) || !isMinorAmount(prices.regular_price) || typeof prices.currency_code !== 'string' || typeof prices.currency_minor_unit !== 'number') throw new Error('Respuesta monetaria de producto inválida.');
  const display = formatMinorAmount(prices.price, prices.currency_minor_unit, prices.currency_code);
  const inStock = product.is_in_stock === true;
  const onBackorder = product.is_on_backorder === true;
  const images = Array.isArray(product.images) ? product.images.map(image).filter((item): item is CatalogImage => item !== null) : [];
  const categories = (Array.isArray(product.categories) ? product.categories : []).flatMap(value => {
    const category = object(value);
    return positiveId(category.id) && typeof category.slug === 'string' ? [{ id: category.id, name: text(category.name), slug: category.slug }] : [];
  });
  const modified = typeof product.date_modified_gmt === 'string' ? product.date_modified_gmt : null;
  const modifiedUtc = modified && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?$/.test(modified) ? (modified.endsWith('Z') ? modified : modified + 'Z') : null;
  return {
    id: product.id, slug: product.slug, name,
    descriptionHtml: sanitizeDescription(product.description),
    shortDescriptionHtml: sanitizeDescription(product.short_description),
    images,
    price: {
      currencyCode: prices.currency_code, amountMinor: prices.price,
      minorUnit: prices.currency_minor_unit, regularAmountMinor: prices.regular_price,
      onSale: product.on_sale === true, display,
    },
    availability: { inStock, stockStatus: onBackorder ? 'onbackorder' : inStock ? 'instock' : 'outofstock', purchasable: product.is_purchasable === true },
    categories,
    updatedAt: modifiedUtc && !Number.isNaN(Date.parse(modifiedUtc)) ? modifiedUtc : null,
  };
}
