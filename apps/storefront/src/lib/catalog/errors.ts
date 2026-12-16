export type CatalogErrorCode = 'INVALID_QUERY' | 'UNAVAILABLE' | 'TIMEOUT' | 'INVALID_RESPONSE' | 'CONFIGURATION';

export class CatalogError extends Error {
  constructor(public readonly code: CatalogErrorCode, public readonly status: number, message: string) {
    super(message);
    this.name = 'CatalogError';
  }
}

export function publicCatalogError(error: unknown) {
  const known = error instanceof CatalogError ? error : new CatalogError('UNAVAILABLE', 503, 'No pudimos cargar el catálogo. Intentá nuevamente.');
  return { status: known.status, body: { error: { code: known.code, message: known.message, recoverable: known.status >= 500 } } };
}
