export function customerReturn(value: unknown): string {
  // Only the customer area is an accepted destination. Never follow arbitrary return URLs.
  return value === '/mi-cuenta' ? value : '/mi-cuenta';
}
export function sameOrigin(origin: string | null, destination: string): boolean {
  return origin !== null && origin === new URL(destination).origin;
}
