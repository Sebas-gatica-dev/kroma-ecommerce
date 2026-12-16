export function GET() {
  return Response.json({ status: 'ok', service: 'kroma-storefront' }, { headers: { 'Cache-Control': 'no-store' } });
}
