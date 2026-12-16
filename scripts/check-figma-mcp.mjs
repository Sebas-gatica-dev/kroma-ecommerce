import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { resolve } from 'node:path';
import { root, requireFigmaKey, figmaConfig, safeError } from './lib/project.mjs';

let client;
try {
  requireFigmaKey();
  const config = figmaConfig();
  const transport = new StdioClientTransport({
    command: process.execPath, args: [resolve(root, 'scripts/figma-mcp.mjs')], cwd: root,
    env: Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== undefined)),
    stderr: 'pipe',
  });
  // No volcar stderr: librerías externas pueden incluir datos de autenticación.
  transport.stderr?.on('data', () => {});
  client = new Client({ name: 'kroma-sdd-check', version: '0.1.0' });
  await client.connect(transport);
  const { tools } = await client.listTools();
  console.log(`MCP conectado. Herramientas: ${tools.map(tool => tool.name).join(', ')}`);
  const tool = tools.find(tool => tool.name === 'get_figma_data');
  if (!tool) throw new Error('El MCP no expone get_figma_data; revisar contrato antes de continuar.');
  const result = await client.callTool({ name: tool.name, arguments: { fileKey: config.fileKey, nodeId: config.nodeId, depth: 1 } }, undefined, { timeout: 90_000 });
  if (result.isError) {
    const details = result.content?.filter(item => item.type === 'text').map(item => item.text).join('\n');
    throw new Error(`MCP respondió error: ${details || 'sin detalle'}`);
  }
  console.log(`Lectura real verificada: archivo KROMA, nodo ${config.nodeId}. Datos privados omitidos de la consola.`);
} catch (error) {
  console.error(safeError(error));
  process.exitCode = 1;
} finally {
  await client?.close();
}
