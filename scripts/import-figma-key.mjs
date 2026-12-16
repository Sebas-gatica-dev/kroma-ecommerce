import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs, parseEnv } from 'node:util';
import { root, safeError } from './lib/project.mjs';

try {
  const { values } = parseArgs({ options: { from: { type: 'string' } } });
  if (!values.from) throw new Error('Uso: npm run setup:figma -- --from <archivo .env de origen>');
  const source = parseEnv(readFileSync(resolve(values.from), 'utf8'));
  const key = source.FIGMA_API_KEY?.trim();
  if (!key) throw new Error('El archivo de origen no contiene FIGMA_API_KEY. No se modificó .env.');
  const target = resolve(root, '.env');
  if (existsSync(target)) {
    const current = parseEnv(readFileSync(target, 'utf8'));
    if (current.FIGMA_API_KEY === key) {
      console.log('FIGMA_API_KEY ya está configurada; no se modificó .env.');
      process.exit(0);
    }
    throw new Error('.env ya existe con otra configuración. Revisar manualmente; no se sobrescribe.');
  }
  // Solo esta credencial: no se copia el archivo completo ni se imprime el valor.
  writeFileSync(target, `FIGMA_API_KEY=${JSON.stringify(key)}\n`, { mode: 0o600, flag: 'wx' });
  console.log('FIGMA_API_KEY importada en .env local. Ninguna otra variable fue copiada.');
} catch (error) {
  console.error(safeError(error));
  process.exitCode = 1;
}
