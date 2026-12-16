import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export function loadLocalEnv() {
  const envPath = resolve(root, '.env');
  if (existsSync(envPath)) process.loadEnvFile(envPath);
}
export function figmaConfig() {
  return JSON.parse(readFileSync(resolve(root, 'config/figma.json'), 'utf8'));
}
export function requireFigmaKey() {
  loadLocalEnv();
  if (!process.env.FIGMA_API_KEY?.trim()) {
    throw new Error('Falta FIGMA_API_KEY. Ejecutar npm run setup:figma -- --from <ruta/.env>.');
  }
  return process.env.FIGMA_API_KEY.trim();
}
export function safeError(error) {
  let message = error instanceof Error ? error.message : String(error);
  if (process.env.FIGMA_API_KEY) message = message.replaceAll(process.env.FIGMA_API_KEY, '[REDACTED]');
  return message.replace(/figd_[A-Za-z0-9_-]+/g, '[REDACTED]');
}
export async function figmaGet(path) {
  const key = requireFigmaKey();
  const response = await fetch(`https://api.figma.com/v1/${path}`, {
    headers: { 'X-Figma-Token': key }, signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) {
    const retry = response.headers.get('retry-after');
    throw new Error(`Figma HTTP ${response.status}${retry ? `; Retry-After=${retry}` : ''}. Sin reintentos automáticos ni cambio de cuenta.`);
  }
  return response.json();
}
