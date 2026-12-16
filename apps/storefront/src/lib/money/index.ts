export function isMinorAmount(value: unknown): value is string {
  return typeof value === 'string' && /^(?:0|[1-9]\d*)$/.test(value) && value.length <= 100;
}

/** Mantiene los importes enteros incluso por encima de Number.MAX_SAFE_INTEGER. */
export function formatMinorAmount(amountMinor: string, minorUnit: number, currencyCode: string): string {
  if (!isMinorAmount(amountMinor) || !Number.isInteger(minorUnit) || minorUnit < 0 || minorUnit > 6 || !/^[A-Z]{3}$/.test(currencyCode)) {
    throw new Error('Importe monetario inválido.');
  }
  const divisor = 10n ** BigInt(minorUnit);
  const amount = BigInt(amountMinor);
  const whole = amount / divisor;
  const fraction = (amount % divisor).toString().padStart(minorUnit, '0');
  const formatter = new Intl.NumberFormat('es-AR', {
    style: 'currency', currency: currencyCode, currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: minorUnit, maximumFractionDigits: minorUnit,
  });
  return formatter.formatToParts(whole).map(part => part.type === 'fraction' ? fraction : part.value).join('');
}
