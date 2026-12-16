import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { root, requireFigmaKey, safeError } from './lib/project.mjs';

try {
  requireFigmaKey();
  const packageDir = resolve(root, 'node_modules/figma-developer-mcp');
  const pkg = JSON.parse(readFileSync(resolve(packageDir, 'package.json'), 'utf8'));
  const child = spawn(process.execPath, [resolve(packageDir, pkg.bin['figma-developer-mcp']), '--stdio'], {
    cwd: root, env: { ...process.env }, stdio: 'inherit', windowsHide: true,
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
  child.on('error', error => { console.error(safeError(error)); process.exitCode = 1; });
  child.on('exit', code => { process.exitCode = code ?? 1; });
} catch (error) {
  console.error(safeError(error));
  process.exitCode = 1;
}
