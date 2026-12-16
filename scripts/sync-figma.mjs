import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
import { root, figmaConfig, figmaGet, safeError } from './lib/project.mjs';

try {
  const { values } = parseArgs({ options: { node: { type: 'string' }, image: { type: 'boolean' } } });
  const config = figmaConfig();
  const nodeId = (values.node || config.nodeId).replace('-', ':');
  if (!/^\d+:\d+$/.test(nodeId)) throw new Error('Nodo inválido. Usar un ID obtenido de Figma, por ejemplo 0:1.');
  const data = await figmaGet(`files/${config.fileKey}/nodes?ids=${encodeURIComponent(nodeId)}`);
  if (!data.nodes?.[nodeId]?.document) throw new Error(`El nodo ${nodeId} no existe o no es visible con esta credencial.`);
  const content = JSON.stringify(data.nodes[nodeId], null, 2);
  const hash = createHash('sha256').update(content).digest('hex');
  const directory = resolve(root, 'figma-refs/private', nodeId.replace(':', '-'));
  const manifestPath = resolve(directory, 'latest.json');
  let previous;
  try { previous = JSON.parse(await readFile(manifestPath, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const stamp = new Date().toISOString().replaceAll(':', '-');
  await mkdir(directory, { recursive: true });
  const snapshot = `${stamp}.json`;
  await writeFile(resolve(directory, snapshot), content + '\n');
  const manifest = {
    fileKey: config.fileKey, nodeId, capturedAt: new Date().toISOString(),
    version: data.version ?? null, lastModified: data.lastModified ?? null,
    hash, previousHash: previous?.hash ?? null,
    changed: previous ? previous.hash !== hash : null, snapshot,
    imageStatus: values.image ? 'pending' : 'not-requested',
  };
  // La exportación opcional puede fallar sin perder la referencia al snapshot válido.
  const saveManifest = () => writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  await saveManifest();
  if (values.image) {
    try {
    const node = data.nodes[nodeId].document;
    if (['CANVAS', 'DOCUMENT'].includes(node.type)) throw new Error('Para exportar una captura, pasar --node con un frame concreto, no una página. El snapshot estructural ya fue conservado.');
    const exported = await figmaGet(`images/${config.fileKey}?ids=${encodeURIComponent(nodeId)}&format=png&scale=1`);
    const url = exported.images?.[nodeId];
    if (!url) throw new Error('Figma no devolvió una imagen exportable para este nodo.');
    if (new URL(url).protocol !== 'https:') throw new Error('La URL exportada no es HTTPS.');
    const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error(`Exportación de imagen HTTP ${response.status}`);
    if (response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'image/png') {
      throw new Error('La exportación no devolvió Content-Type image/png.');
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > 16 * 1024 * 1024) throw new Error('Captura supera 16 MiB. Exportar un nodo más específico.');
      chunks.push(chunk);
    }
    const png = Buffer.concat(chunks);
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    if (png.length < 24 || !png.subarray(0, 8).equals(signature) || png.toString('ascii', 12, 16) !== 'IHDR') {
      throw new Error('La exportación no tiene una cabecera PNG válida.');
    }
    const imageName = `${stamp}.png`;
    await writeFile(resolve(directory, imageName), png);
    manifest.image = imageName;
    manifest.imageStatus = 'complete';
    } catch (error) {
      manifest.imageStatus = 'failed';
      manifest.imageError = safeError(error);
      await saveManifest();
      throw new Error(`Snapshot estructural conservado para ${nodeId}; la captura falló: ${safeError(error)}`);
    }
  }
  await saveManifest();
  console.log(`Snapshot local guardado: nodo ${nodeId}; ${previous ? (manifest.changed ? 'cambios detectados' : 'sin cambios') : 'primera captura'}.`);
  console.log(`Metadatos y estructura conservados en figma-refs/private (excluido de Git). ${manifest.image ? 'Captura PNG exportada.' : 'Usar --node <frame-id> --image para exportar también una captura.'}`);
} catch (error) {
  console.error(safeError(error));
  process.exitCode = 1;
}
