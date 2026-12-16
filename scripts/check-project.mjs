import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parse } from 'smol-toml';
import { parseEnv } from 'node:util';
import Ajv2020 from 'ajv/dist/2020.js';
import { root, safeError } from './lib/project.mjs';

async function text(path) { return readFile(resolve(root, path), 'utf8'); }
async function walk(path) {
  const entries = await readdir(resolve(root, path), { withFileTypes: true });
  const nested = await Promise.all(entries.map(entry => entry.isDirectory() ? walk(`${path}/${entry.name}`) : [`${path}/${entry.name}`]));
  return nested.flat();
}
try {
  const opencode = JSON.parse(await text('opencode.json'));
  const codex = parse(await text('.codex/config.toml'));
  assert.equal(opencode.default_agent, 'sdd-coordinator');
  assert.deepEqual(opencode.mcp.servers.figma.command, ['node', 'scripts/figma-mcp.mjs']);
  assert.deepEqual(codex.mcp_servers.kroma_figma.args, ['scripts/figma-mcp.mjs']);
  assert.equal(codex.agents.enabled, true);
  assert.ok(!opencode.model && !codex.model, 'El proyecto debe heredar el modelo.');
  const config = JSON.parse(await text('config/figma.json'));
  assert.equal(config.fileKey, 'IaA4pNzxbyPdoO9Yz9c1IF');
  assert.equal(config.nodeId, '0:1');
  assert.equal(new URL(config.url).pathname.split('/')[2], config.fileKey);
  const ignores = await text('.gitignore');
  for (const ignored of ['.env', 'node_modules/', 'figma-refs/private/']) assert.ok(ignores.split(/\r?\n/).includes(ignored), `${ignored} debe estar excluido`);
  // Todos los módulos ejecutables deben ser sintácticamente válidos antes del arranque.
  for (const path of (await walk('scripts')).filter(path => path.endsWith('.mjs'))) {
    const check = spawnSync(process.execPath, ['--check', resolve(root, path)], { encoding: 'utf8', windowsHide: true });
    assert.equal(check.status, 0, `Sintaxis de ${path}: ${check.stderr}`);
  }
  const expectedRoles = ['sdd-coordinator', 'sdd-planner', 'sdd-implementer', 'sdd-reviewer'];
  for (const role of expectedRoles) {
    const codexRole = role.replaceAll('-', '_');
    const agent = parse(await text(`.codex/agents/${codexRole}.toml`));
    assert.equal(agent.name, codexRole);
    assert.ok(agent.description && agent.developer_instructions, `Contrato incompleto: ${role}`);
    assert.ok(!agent.model, `Modelo fijado en ${role}`);
    const opencodeAgent = await text(`.opencode/agents/${role}.md`);
    assert.ok(!/^model:/m.test(opencodeAgent), `Modelo fijado en OpenCode ${role}`);
  }
  const units = (await readdir(resolve(root, 'specs'), { withFileTypes: true })).filter(entry => entry.isDirectory() && /^\d{3}-/.test(entry.name));
  assert.ok(units.length >= 4, 'Faltan unidades SDD');
  for (const unit of units) {
    for (const file of ['spec.md', 'plan.md', 'tasks.md', 'testing.md', 'review.md']) {
      assert.ok((await text(`specs/${unit.name}/${file}`)).trim().length > 100, `Unidad incompleta: ${unit.name}/${file}`);
    }
    const spec = await text(`specs/${unit.name}/spec.md`);
    const requirements = new Set(spec.match(/RF-\d+/g));
    assert.ok(requirements.size > 0, `Sin requisitos ${unit.name}`);
    const tasks = await text(`specs/${unit.name}/tasks.md`);
    assert.match(tasks, /T-\d+/);
    for (const file of ['plan.md', 'tasks.md', 'testing.md', 'review.md']) {
      for (const requirement of (await text(`specs/${unit.name}/${file}`)).match(/RF-\d+/g) || []) {
        assert.ok(requirements.has(requirement), `Referencia desconocida ${unit.name}/${file}: ${requirement}`);
      }
    }
  }
  // Verificar que la clave local no aparezca en archivos distribuibles.
  let localKey;
  try { localKey = parseEnv(await text('.env')).FIGMA_API_KEY; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const trackedCandidates = [
    'opencode.json', '.codex/config.toml', 'package.json', 'package-lock.json', '.env.example', 'README.md', 'AGENTS.md', 'skills-lock.json',
    ...await walk('scripts'), ...await walk('specs'), ...await walk('docs'),
    ...await walk('.codex/agents'), ...await walk('.opencode'), ...await walk('.agents'), ...await walk('config'),
  ];
  if (localKey) for (const path of trackedCandidates) assert.ok(!(await text(path)).includes(localKey), `Credencial encontrada en ${path}`);
  // El backend añade secretos propios: comprobar también los archivos distribuibles
  // que Git reconoce, excluyendo uploads, plugins descargados y evidencia privada.
  const secretValues = localKey ? [localKey] : [];
  try {
    const localBackend = parseEnv(await text('wordpress/.env'));
    for (const [name, value] of Object.entries(localBackend)) {
      if (/(?:PASSWORD|TOKEN|SECRET|KEY)$/.test(name) && value?.length >= 12) secretValues.push(value);
    }
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  try {
    const credentials = JSON.parse(await text('wordpress/.local/credentials.json'));
    for (const user of Object.values(credentials.users || {})) {
      for (const [name, value] of Object.entries(user)) {
        if (/password|token|secret/i.test(name) && typeof value === 'string' && value.length >= 12) secretValues.push(value);
      }
    }
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const distributable = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
    cwd: root, encoding: 'utf8', windowsHide: true,
  });
  if (distributable.status === 0 && secretValues.length) {
    for (const path of new Set(distributable.stdout.split('\0').filter(Boolean))) {
      const content = await readFile(resolve(root, path));
      for (const secret of new Set(secretValues)) assert.ok(!content.includes(Buffer.from(secret)), `Credencial local encontrada en ${path}`);
    }
  }
  if (process.argv.includes('--online')) {
    const response = await fetch('https://opencode.ai/config.json', { signal: AbortSignal.timeout(30_000) });
    assert.ok(response.ok, `Esquema OpenCode HTTP ${response.status}`);
    const validator = new Ajv2020({
      strict: false, validateFormats: false, allErrors: true,
      loadSchema: async uri => {
        assert.equal(uri, 'https://models.dev/model-schema.json', 'Referencia externa de esquema inesperada; revisar antes de cargarla.');
        const linked = await fetch(uri, { signal: AbortSignal.timeout(30_000) });
        assert.ok(linked.ok, `Esquema de modelos HTTP ${linked.status}`);
        return linked.json();
      },
    });
    const validate = await validator.compileAsync(await response.json());
    assert.ok(validate(opencode), JSON.stringify(validate.errors));
    console.log('Configuración OpenCode válida contra el esquema oficial actual (JSON Schema 2020-12).');
  }
  console.log(`OK: sintaxis, configuración de ambos harnesses, cuatro roles, ${units.length} unidades SDD y ausencia de la clave local en entregables.`);
  console.log('Esto no prueba WordPress, Next.js ni pagos; consultar testing.md de cada unidad.');
} catch (error) {
  console.error(safeError(error));
  process.exitCode = 1;
}
