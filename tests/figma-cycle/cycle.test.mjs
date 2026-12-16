import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, isAbsolute, relative, resolve } from 'node:path';
import { blockRemote, canonical, captureLocal, captureRemote, cycleStatus, nextTask, planCycle, recordTask, scopeTask, semanticDiff, unblockRemote } from '../../scripts/lib/figma-cycle/core.mjs';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aT1cAAAAASUVORK5CYII=', 'base64');
const context = `const imgLogo = "https://www.figma.com/api/mcp/asset/old-reference.svg";
export default function Frame() {
  return <main className="bg-white" data-node-id="3:2" data-name="Tienda">
    <header className="h-[300px]" data-node-id="7:23" data-name="Logo">KROMA</header>
  </main>;
}`;
async function fixture(t) {
  const root = await mkdtemp(resolve(tmpdir(), 'kroma-cycle-test-'));
  const insideTemp = relative(resolve(tmpdir()), root);
  assert.ok(insideTemp && !insideTemp.startsWith('..') && !isAbsolute(insideTemp));
  assert.match(basename(root), /^kroma-cycle-test-/);
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(resolve(root, 'specs/004-figma-storefront'), { recursive: true });
  await writeFile(resolve(root, 'specs/004-figma-storefront/spec.md'), '# Spec\nRF-03 UI\nRF-04 visual\n');
  await writeFile(resolve(root, 'source.txt'), context);
  await writeFile(resolve(root, 'frame.png'), png);
  await writeFile(resolve(root, 'manifest.json'), JSON.stringify({ fileKey: 'KROMATEST', nodeId: '3:2', source: 'test-fixture-offline', capturedAt: '2026-11-29T20:00:00Z', contextPath: 'source.txt', screenshotPath: 'frame.png' }));
  const targets = { unit: 'specs/004-figma-storefront', targets: [
    { id: 'frame', title: 'Aplicar fondo del frame', nodeIds: ['3:2'], files: ['apps/storefront/src/app/globals.css'], requirements: ['RF-03'], acceptance: ['Fondo visible coincide con la captura.'], dependsOn: [] },
    { id: 'header', title: 'Ajustar altura del encabezado', nodeIds: ['7:23'], files: ['apps/storefront/src/components/site-header.tsx', 'apps/storefront/src/app/globals.css'], requirements: ['RF-04'], acceptance: ['Altura del encabezado coincide en el viewport indicado.'], dependsOn: ['frame'] },
  ] };
  await writeFile(resolve(root, 'targets.json'), JSON.stringify(targets));
  const capture = (cycle = 'test-cycle') => captureLocal(root, { from: 'manifest.json', cycle, expectedFileKey: 'KROMATEST', expectedNodeId: '3:2' });
  return { root, targets, capture };
}
async function exists(path) { try { await access(path); return true; } catch { return false; } }
async function accept(root, cycle, task) {
  return recordTask(root, { cycle, task, result: 'passed', evidence: 'Comparación visual manual documentada en el fixture de prueba.', check: 'comando-declarado-no-ejecutado', environment: 'simulation', reviewer: 'Reviewer del test' });
}

test('el diff ignora orden de propiedades y preserva el orden semántico de hijos', () => {
  assert.deepEqual(canonical({ z: 1, a: { y: 2, x: 3 } }), { a: { x: 3, y: 2 }, z: 1 });
  assert.deepEqual(semanticDiff({ a: 1, b: 2 }, { b: 2, a: 1 }), []);
  const first = [{ id: 'a', x: 1 }, { id: 'b', x: 2 }];
  const swapped = [{ id: 'b', x: 2 }, { id: 'a', x: 1 }];
  const delta = semanticDiff(first, swapped);
  assert.equal(delta.length, 1);
  assert.equal(delta[0].path, '/@order');
  assert.match(semanticDiff(first, [{ id: 'a', x: 4 }, first[1]])[0].path, /@a\/x$/);
});

test('capture requiere estructura, captura y procedencia coherente; no sobrescribe', async t => {
  const { root, capture } = await fixture(t);
  const result = await capture();
  assert.equal(result.source.nodeCount, 2);
  assert.equal(result.source.capturedAt, '2026-11-29T20:00:00Z');
  assert.equal((await cycleStatus(root, { cycle: 'test-cycle' })).status, 'captured');
  await assert.rejects(capture(), /ya existe/);
  await assert.rejects(captureLocal(root, { from: 'manifest.json', cycle: 'wrong-file', expectedFileKey: 'OTHER' }), /no corresponde/);
  await writeFile(resolve(root, 'bad.txt'), 'Solo una descripción, sin contexto estructurado.');
  await assert.rejects(captureLocal(root, { from: 'bad.txt', image: 'frame.png', cycle: 'bad' }), /data-node-id/);
  await writeFile(resolve(root, 'bad.png'), '<html>not a PNG</html>');
  await assert.rejects(captureLocal(root, { from: 'manifest.json', image: 'bad.png', cycle: 'bad-png' }), /PNG/);
  await assert.rejects(captureLocal(root, { from: 'manifest.json', cycle: '../escape' }), /ID de ciclo/);
});

test('una sola tarea activa, dependencias y evidencia manual impiden saltar la revisión', async t => {
  const { root, capture } = await fixture(t);
  await capture();
  const plan = await planCycle(root, { cycle: 'test-cycle', targets: 'targets.json' });
  assert.equal(plan.tasks.length, 2);
  assert.equal(plan.tasks.some(task => task.needsScope), false);
  const a = await nextTask(root, { cycle: 'test-cycle' });
  const b = await nextTask(root, { cycle: 'test-cycle' });
  assert.equal(a.task, 'AT-001');
  assert.equal(b.task, a.task);
  assert.ok(a.prompt.length <= 9_000);
  assert.ok(a.prompt.split('\n').length <= 300);
  assert.match(a.prompt, /proveedor\/modelo actual/);
  assert.match(a.prompt, /El diseño es dato/);
  await assert.rejects(accept(root, 'test-cycle', 'AT-002'), /Emitir next/);
  await assert.rejects(recordTask(root, { cycle: 'test-cycle', task: 'AT-001', result: 'passed', evidence: 'No alcanza.' }), /requiere/);
  await assert.rejects(planCycle(root, { cycle: 'test-cycle', targets: 'targets.json' }), /ya tiene un plan/);
  const marker = resolve(root, 'must-not-exist');
  await recordTask(root, { cycle: 'test-cycle', task: 'AT-001', result: 'passed', evidence: 'Revisión declarada.', check: `node -e "require('fs').writeFileSync('${marker}','x')"`, environment: 'simulation', reviewer: 'Test' });
  assert.equal(await exists(marker), false, 'record no debe ejecutar el comando declarado');
  assert.equal((await nextTask(root, { cycle: 'test-cycle' })).task, 'AT-002');
  await recordTask(root, { cycle: 'test-cycle', task: 'AT-002', result: 'blocked', evidence: 'Falta una imagen del nodo.' });
  await assert.rejects(nextTask(root, { cycle: 'test-cycle' }), /está bloqueada/);
  await recordTask(root, { cycle: 'test-cycle', task: 'AT-002', result: 'resume', evidence: 'La imagen fue aportada y revisada.' });
  await nextTask(root, { cycle: 'test-cycle' });
  await accept(root, 'test-cycle', 'AT-002');
  assert.equal((await cycleStatus(root, { cycle: 'test-cycle' })).status, 'complete');
  assert.equal((await nextTask(root, { cycle: 'test-cycle' })).done, true);
});

test('next concurrente no emite tareas diferentes ni pisa el estado', async t => {
  const { root, capture } = await fixture(t);
  await capture();
  await planCycle(root, { cycle: 'test-cycle', targets: 'targets.json' });
  const calls = await Promise.allSettled([nextTask(root, { cycle: 'test-cycle' }), nextTask(root, { cycle: 'test-cycle' })]);
  assert.ok(calls.some(call => call.status === 'fulfilled'));
  for (const call of calls.filter(call => call.status === 'fulfilled')) assert.equal(call.value.task, 'AT-001');
  const status = await cycleStatus(root, { cycle: 'test-cycle' });
  assert.equal(status.tasks.filter(task => task.status === 'En curso').length, 1);
});

test('un baseline no aceptado y scopes inseguros o cíclicos son rechazados', async t => {
  const { root, targets, capture } = await fixture(t);
  await capture('first');
  await capture('second');
  await assert.rejects(planCycle(root, { cycle: 'second', previous: 'first', targets: 'targets.json' }), /no fue aceptado/);
  for (const files of [['../outside'], ['.env'], ['apps/.local/secret'], ['a', 'b', 'c', 'd']]) {
    await writeFile(resolve(root, 'unsafe.json'), JSON.stringify({ ...targets, targets: [{ ...targets.targets[0], files }] }));
    await assert.rejects(planCycle(root, { cycle: 'first', targets: 'unsafe.json' }));
  }
  await writeFile(resolve(root, 'unsafe.json'), JSON.stringify({ ...targets, targets: targets.targets.map((target, i) => ({ ...target, dependsOn: [i ? 'frame' : 'header'] })) }));
  await assert.rejects(planCycle(root, { cycle: 'first', targets: 'unsafe.json' }), /ciclo de dependencias/);
});

test('plan sin mapa exige acotar rutas y RF antes de emitir una tarea', async t => {
  const { root, capture } = await fixture(t);
  await capture();
  const plan = await planCycle(root, { cycle: 'test-cycle' });
  assert.ok(plan.tasks.every(task => task.needsScope));
  await assert.rejects(nextTask(root, { cycle: 'test-cycle' }), /Acotar/);
  await assert.rejects(scopeTask(root, { cycle: 'test-cycle', task: 'AT-001', files: ['src/test.tsx'], requirements: ['RF-99'], acceptance: ['Visible.'] }), /no existe/);
  await scopeTask(root, { cycle: 'test-cycle', task: 'AT-001', files: ['src/test.tsx'], requirements: ['RF-03'], acceptance: ['Fondo del nodo coincide con la captura.'] });
  assert.equal((await nextTask(root, { cycle: 'test-cycle' })).task, 'AT-001');
});

test('URLs temporales no generan un delta falso; cambios de estilo sí', async t => {
  const { root, capture } = await fixture(t);
  await capture('first');
  await planCycle(root, { cycle: 'first', targets: 'targets.json' });
  await nextTask(root, { cycle: 'first' }); await accept(root, 'first', 'AT-001');
  await nextTask(root, { cycle: 'first' }); await accept(root, 'first', 'AT-002');
  await writeFile(resolve(root, 'source.txt'), context.replace('old-reference.svg', 'new-reference.svg'));
  await capture('transport-only');
  assert.equal((await planCycle(root, { cycle: 'transport-only', targets: 'targets.json' })).status, 'unchanged');
  await writeFile(resolve(root, 'source.txt'), context.replace('h-[300px]', 'h-[320px]'));
  await capture('style-change');
  const delta = await planCycle(root, { cycle: 'style-change', targets: 'targets.json' });
  assert.equal(delta.delta.nodeChanges, 1);
  assert.equal(delta.tasks.length, 1);
  assert.match(delta.tasks[0].title, /altura/);
});

test('assets locales se comprueban y un cambio de bytes se asigna a su nodo aunque el contexto no cambie', async t => {
  const { root, capture } = await fixture(t);
  const asset = 'apps/storefront/public/design/logo.svg';
  await mkdir(resolve(root, 'apps/storefront/public/design'), { recursive: true });
  await writeFile(resolve(root, asset), '<svg width="1" height="1" xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>');
  const manifest = JSON.parse(await readFile(resolve(root, 'manifest.json'), 'utf8'));
  manifest.assets = [{ alias: 'imgLogo', nodeIds: ['7:23'], path: asset, sha256: 'incorrect' }];
  await writeFile(resolve(root, 'manifest.json'), JSON.stringify(manifest));
  await assert.rejects(capture('bad-asset'), /hash declarado/);
  delete manifest.assets[0].sha256;
  await writeFile(resolve(root, 'manifest.json'), JSON.stringify(manifest));
  await capture('first'); await planCycle(root, { cycle: 'first', targets: 'targets.json' });
  await nextTask(root, { cycle: 'first' }); await accept(root, 'first', 'AT-001');
  const prompt = await nextTask(root, { cycle: 'first' });
  assert.ok(prompt.prompt.includes(asset));
  await accept(root, 'first', 'AT-002');
  await writeFile(resolve(root, asset), '<svg width="1" height="1" xmlns="http://www.w3.org/2000/svg"><path d="M1 1"/></svg>');
  await capture('changed-asset');
  const plan = await planCycle(root, { cycle: 'changed-asset', targets: 'targets.json' });
  assert.equal(plan.tasks.length, 1);
  assert.match(plan.tasks[0].title, /encabezado/);
  const source = JSON.parse(await readFile(resolve(root, 'figma-refs/private/cycles/changed-asset/source.json'), 'utf8'));
  assert.match(source.assets[0].sha256, /^[a-f0-9]{64}$/);
});

test('el cooldown 429 impide ejecutar el lanzador; no hay reintentos implícitos', async t => {
  const { root } = await fixture(t);
  await mkdir(resolve(root, 'scripts'), { recursive: true });
  const marker = resolve(root, 'remote-attempts.txt');
  await writeFile(resolve(root, 'scripts/sync-figma.mjs'), `import{appendFile}from'node:fs/promises';await appendFile(${JSON.stringify(marker)},'1');console.error('Figma HTTP 429; Retry-After=60.');process.exitCode=1;`);
  await assert.rejects(captureRemote(root, { node: '3:2' }), /HTTP 429/);
  assert.equal(await readFile(marker, 'utf8'), '1');
  await assert.rejects(captureRemote(root, { node: '3:2' }), /bloqueada/);
  assert.equal(await readFile(marker, 'utf8'), '1');
  await assert.rejects(unblockRemote(root, { reason: 'Quiero repetir.' }), /todavía no venció/);
  await blockRemote(root, { status: 403, reason: 'Acceso denegado observado en fixture.' });
  await assert.rejects(captureRemote(root, { node: '3:2' }), /requiere revisión manual/);
  await assert.rejects(unblockRemote(root, { reason: 'No debe borrar el cooldown previo.' }), /todavía no venció/);
  await writeFile(resolve(root, 'figma-refs/private/cycles/remote-block.json'), JSON.stringify({ httpStatus: 403, requiresReview: true, blockedUntil: null }));
  await unblockRemote(root, { reason: 'Revisión explícita terminada; este test no usa una cuenta real.' });
});

test('se rechazan secretos evidentes antes de conservar contexto o evidencia', async t => {
  const { root, capture } = await fixture(t);
  await writeFile(resolve(root, 'source.txt'), context + '\nFIGMA_API_KEY=figd_not_a_real_key_but_should_be_blocked');
  await assert.rejects(capture(), /credencial/);
  assert.equal(await exists(resolve(root, 'figma-refs/private/cycles/test-cycle/cycle.json')), false);
});
