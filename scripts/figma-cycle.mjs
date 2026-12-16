import { parseArgs } from 'node:util';
import { root, figmaConfig, safeError } from './lib/project.mjs';
import { blockRemote, captureLocal, captureRemote, cycleStatus, nextTask, planCycle, recordTask, scopeTask, unblockRemote } from './lib/figma-cycle/core.mjs';

const usage = `Ciclo manual de Figma (sin invocar modelos ni editar la interfaz automáticamente).

node scripts/figma-cycle.mjs capture --from <manifiesto.json> [--image <frame.png>] [--cycle <id>]
node scripts/figma-cycle.mjs capture --remote --node <id-real> [--cycle <id>]
node scripts/figma-cycle.mjs plan --cycle <id> [--previous <id>] [--targets <mapa.json>]
node scripts/figma-cycle.mjs scope --cycle <id> --task AT-001 --files <ruta1,ruta2> --requirements RF-03 --acceptance "criterio observable"
node scripts/figma-cycle.mjs next --cycle <id> [--json]
node scripts/figma-cycle.mjs record --cycle <id> --task AT-001 --result passed --evidence "resultado observado" --check "comando real" --environment local --reviewer "Reviewer"
node scripts/figma-cycle.mjs record --cycle <id> --task AT-001 --result blocked --evidence "dependencia pendiente"
node scripts/figma-cycle.mjs record --cycle <id> --task AT-001 --result resume --evidence "resolución comprobada"
node scripts/figma-cycle.mjs status --cycle <id>
node scripts/figma-cycle.mjs block --status 429 --retry-after <segundos> --reason "respuesta observada"
node scripts/figma-cycle.mjs unblock --reason "revisión realizada"

Solo capture --remote consulta la red mediante el lanzador existente. Importar no ejecuta código de Figma.
passed registra evidencia manual, no ejecuta una prueba. No usar secretos en argumentos o evidencia.`;
try {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    from: { type: 'string' }, image: { type: 'string' }, cycle: { type: 'string' }, node: { type: 'string' },
    remote: { type: 'boolean' }, previous: { type: 'string' }, targets: { type: 'string' }, task: { type: 'string' },
    files: { type: 'string' }, requirements: { type: 'string' }, acceptance: { type: 'string', multiple: true }, title: { type: 'string' },
    result: { type: 'string' }, evidence: { type: 'string' }, check: { type: 'string' }, environment: { type: 'string' }, reviewer: { type: 'string' },
    status: { type: 'string' }, 'retry-after': { type: 'string' }, reason: { type: 'string' }, json: { type: 'boolean' }, help: { type: 'boolean' },
  } });
  const command = positionals[0];
  if (!command || values.help) { console.log(usage); process.exit(0); }
  if (positionals.length !== 1) throw new Error('Usar un solo comando; consultar --help.');
  const config = figmaConfig();
  let result;
  switch (command) {
    case 'capture':
      if (values.from && values.remote) throw new Error('Elegir --from o --remote, sin combinarlos.');
      result = values.remote
        ? await captureRemote(root, { node: values.node, cycle: values.cycle, expectedFileKey: config.fileKey })
        : await captureLocal(root, { from: values.from, image: values.image, cycle: values.cycle, expectedFileKey: config.fileKey, expectedNodeId: values.node });
      break;
    case 'plan': result = await planCycle(root, values); break;
    case 'scope': result = await scopeTask(root, { ...values, files: values.files?.split(','), requirements: values.requirements?.split(',') }); break;
    case 'next': result = await nextTask(root, values); break;
    case 'record': result = await recordTask(root, values); break;
    case 'status': result = await cycleStatus(root, values); break;
    case 'block': result = await blockRemote(root, { status: values.status, retryAfter: values['retry-after'], reason: values.reason }); break;
    case 'unblock': result = await unblockRemote(root, values); break;
    default: throw new Error('Comando desconocido; consultar --help.');
  }
  if (command === 'next' && !values.json && result.prompt) console.log(result.prompt);
  else console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(safeError(error));
  process.exitCode = 1;
}
